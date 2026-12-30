const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const paymentRepository = require('../repositories/paymentRepository');

// Protect the main database
if (
    !process.env.DATABASE_URL ||
    new URL(process.env.DATABASE_URL).pathname !== '/shopease_test'
) {
    throw new Error('Only the test database is allowed');
}

const { createServer } = require('../server');
const prisma = require('../repositories/prismaClient');

let server;
let baseURL;
let fixtures;

let customerToken;
let adminToken;

const uniqueId = randomUUID();

before(async () => {

    await prisma.$connect();

    server = createServer();

    await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
    });

    baseURL = `http://127.0.0.1:${server.address().port}`;

    const password_hash = await bcrypt.hash(randomUUID(), 12);

    fixtures = await prisma.$transaction(async (tx) => {

        async function createUser(name, role) {
            return tx.users.create({
                data: {
                    full_name: name,
                    email: `${name}-${uniqueId}@example.com`,
                    password_hash,
                    role
                }
            });
        }

        const customer = await createUser('Customer1', 'customer');
        const otherCustomer = await createUser('Customer2', 'customer');
        const admin = await createUser('Admin', 'admin');

        const category = await tx.categories.create({
            data: {
                category_name: `Test-${uniqueId}`
            }
        });

        const product = await tx.products.create({
            data: {
                category_id: category.category_id,
                product_name: 'Order Test Product',
                price: '50.00',
                stock_quantity: 10
            }
        });

        async function createOrder(customer_id) {
            return tx.orders.create({
                data: {
                    customer_id,
                    total_amount: '100.00',
                    order_status: 'pending',
                    order_items: {
                        create: {
                            product_id: product.product_id,
                            quantity: 2,
                            unit_price: '50.00'
                        }
                    }
                }
            });
        }

        const order = await createOrder(customer.user_id);

        const otherOrder = await createOrder(
            otherCustomer.user_id
        );

        return {
            customer,
            otherCustomer,
            admin,
            category,
            product,
            order,
            otherOrder
        };
    });

    customerToken = createToken(fixtures.customer);
    adminToken = createToken(fixtures.admin);
});

function createToken(user) {
    return jwt.sign(
        { role: user.role },
        process.env.JWT_SECRET,
        {
            algorithm: 'HS256',
            subject: String(user.user_id),
            issuer: 'shopease',
            audience: 'shopease-api',
            expiresIn: '1h'
        }
    );
}

async function getRequest(path, token) {

    const response = await fetch(`${baseURL}${path}`, {
        headers: token
            ? { Authorization: `Bearer ${token}` }
            : {}
    });

    return {
        status: response.status,
        body: await response.json()
    };
}

// Test 1
test('Reject orders access without token', async () => {

    const result = await getRequest('/api/orders');

    assert.equal(result.status, 401);
});

// Test 2
test('Customer can view only own orders', async () => {

    const result = await getRequest(
        '/api/orders',
        customerToken
    );

    assert.equal(result.status, 200);
    assert.equal(result.body.orders.length, 1);

    assert.equal(
        result.body.orders[0].order_id,
        fixtures.order.order_id
    );
});

// Test 3
test('Customer can view own order details', async () => {

    const result = await getRequest(
        `/api/orders/${fixtures.order.order_id}`,
        customerToken
    );

    assert.equal(result.status, 200);

    assert.equal(
        result.body.order.order_id,
        fixtures.order.order_id
    );

    assert.equal(
        result.body.order.order_items[0].quantity,
        2
    );
});

// Test 4
test('Reject access to another customer order', async () => {

    const result = await getRequest(
        `/api/orders/${fixtures.otherOrder.order_id}`,
        customerToken
    );

    assert.equal(result.status, 404);
});

// Test 5
test('Reject invalid order ID through API', async () => {

    const result = await getRequest(
        '/api/orders/abc',
        customerToken
    );

    assert.equal(result.status, 400);
});

// Test 6
test('Reject admin access to customer order route', async () => {

    const result = await getRequest(
        '/api/orders',
        adminToken
    );

    assert.equal(result.status, 403);
});

async function postOrder(token, paymentInput) {

    const response = await fetch(`${baseURL}/api/orders`, {
        method: 'POST',

        headers: {
            'Content-Type': 'application/json',

            ...(token
                ? { Authorization: `Bearer ${token}` }
                : {})
        },

        body: JSON.stringify(paymentInput)
    });

    return {
        status: response.status,
        body: await response.json()
    };
}

test('Reject checkout with empty cart', async () => {

    const result = await postOrder(customerToken);

    assert.equal(result.status, 400);
    assert.equal(result.body.error, 'Cart is empty');
});

test('Create order with discount and clear cart', async (t) => {

    const customerId = fixtures.customer.user_id;
    const productId = fixtures.product.product_id;

    // Clean up checkout test data
    cleanupCheckout(t);

    // Create a 20% discount
    await prisma.discounts.create({
        data: {
            product_id: productId,
            discount_type: 'percentage',
            discount_value: '20.00',
            start_date: new Date(Date.now() - 60000),
            end_date: new Date(Date.now() + 3600000),
            is_active: true
        }
    });

    // Create a cart with two units
    await prisma.carts.create({
        data: {
            customer_id: customerId,
            cart_items: {
                create: {
                    product_id: productId,
                    quantity: 2
                }
            }
        }
    });

    const beforeCheckout = await prisma.products.findUnique({
        where: { product_id: productId }
    });

    // Verify ineligible discounts are ignored
    const now = Date.now();

    const ignoredDiscounts = [
        {
            start_date: new Date(now - 7200000),
            end_date: new Date(now - 3600000),
            is_active: true
        },
        {
            start_date: new Date(now + 3600000),
            end_date: new Date(now + 7200000),
            is_active: true
        },
        {
            start_date: new Date(now - 3600000),
            end_date: new Date(now + 3600000),
            is_active: false
        }
    ];

    for (const dates of ignoredDiscounts) {
        await prisma.discounts.create({
            data: {
                product_id: productId,
                discount_type: 'percentage',
                discount_value: '50.00',
                ...dates
            }
        });
    }

    // Verify the actual cart API before checkout
    const cartResult = await getRequest(
        '/api/cart',
        customerToken
    );

    assert.equal(cartResult.status, 200);

    const pricedCart = cartResult.body.cart;

    assert.equal(pricedCart.items.length, 1);
    assert.equal(pricedCart.items[0].quantity, 2);
    assert.equal(pricedCart.items[0].unit_price, 40);
    assert.equal(pricedCart.items[0].line_total, 80);
    assert.equal(pricedCart.subtotal, 80);

    // Submit the order
    const result = await postOrder(customerToken);

    assert.equal(result.status, 201);

    const order = result.body.order;

    assert.equal(
    order.payments.payment_method,
    'cash_on_delivery'
    );

    assert.equal(order.payments.payment_status, 'pending');

    assert.equal(Number(order.payments.amount), 80);

    assert.equal(order.customer_id, customerId);
    assert.equal(order.order_status, 'pending');
    assert.equal(Number(order.total_amount), 80);

    assert.equal(
        pricedCart.subtotal,
        Number(order.total_amount)
    );

    assert.equal(
        pricedCart.subtotal,
        Number(order.payments.amount)
    );
    assert.equal(order.order_items.length, 1);
    assert.equal(order.order_items[0].quantity, 2);
    assert.equal(Number(order.order_items[0].unit_price), 40);

    // Verify persistence
    const savedOrder = await prisma.orders.findUnique({
        where: { order_id: order.order_id }
    });

    assert.ok(savedOrder);
    assert.equal(Number(savedOrder.total_amount), 80);

    // Verify cart is empty
    const cart = await prisma.carts.findUnique({
        where: { customer_id: customerId },
        include: { cart_items: true }
    });

    assert.equal(cart.cart_items.length, 0);

    // Verify inventory was not deducted twice
    const afterCheckout = await prisma.products.findUnique({
        where: { product_id: productId }
    });

    // Verify stock was deducted exactly once
    assert.equal(
        afterCheckout.stock_quantity,
        beforeCheckout.stock_quantity - 2
    );
});

test('Cart subtotal matches checkout total with active discount', async (t) => {

    cleanupCheckout(t);

    const productId = fixtures.product.product_id;
    const now = Date.now();

    // Create active, expired and future discounts
    await prisma.discounts.createMany({
        data: [
            {
                product_id: productId,
                discount_type: 'percentage',
                discount_value: '20.00',
                start_date: new Date(now - 60000),
                end_date: new Date(now + 3600000),
                is_active: true
            },
            {
                product_id: productId,
                discount_type: 'percentage',
                discount_value: '90.00',
                start_date: new Date(now - 7200000),
                end_date: new Date(now - 60000),
                is_active: true
            },
            {
                product_id: productId,
                discount_type: 'percentage',
                discount_value: '80.00',
                start_date: new Date(now + 3600000),
                end_date: new Date(now + 7200000),
                is_active: true
            }
        ]
    });

    // Add a product using the Shopping Cart API
    const addResponse = await fetch(
        `${baseURL}/api/cart/items`,
        {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${customerToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                product_id: productId,
                quantity: 2
            })
        }
    );

    assert.equal(addResponse.status, 200);

    // Retrieve the cart
    const cartResult = await getRequest(
        '/api/cart',
        customerToken
    );

    assert.equal(cartResult.status, 200);

    const cartSubtotal = cartResult.body.cart.subtotal;

    // Only the active 20% discount should apply
    assert.equal(cartSubtotal, 80);

    // Create the order
    const orderResult = await postOrder(customerToken);

    assert.equal(orderResult.status, 201);

    const order = orderResult.body.order;

    // Verify pricing consistency
    assert.equal(
        Number(order.total_amount),
        cartSubtotal
    );

    assert.equal(
        Number(order.payments.amount),
        cartSubtotal
    );

    // Verify the cart is cleared
    const emptyCart = await getRequest(
        '/api/cart',
        customerToken
    );

    assert.equal(emptyCart.body.cart.items.length, 0);
});

function cleanupCheckout(
    t,
    customers = [fixtures.customer],
    extraProductIds = []
) {
    const customerIds = customers.map(
        customer => customer.user_id
    );

    const protectedOrderIds = [
        fixtures.order.order_id,
        fixtures.otherOrder.order_id
    ];

    const productId = fixtures.product.product_id;

    t.after(async () => {

        await prisma.$transaction(async (tx) => {

            const orders = await tx.orders.findMany({
                where: {
                    customer_id: { in: customerIds },
                    order_id: {
                        not: fixtures.order.order_id
                    }
                },
                select: { order_id: true }
            });

            const orderIds = orders.map(order => order.order_id);

            await tx.payments.deleteMany({
                where: {
                 order_id: { in: orderIds }
                }
            });

            await tx.order_items.deleteMany({
                where: {
                    order_id: { in: orderIds }
                }
            });

            await tx.orders.deleteMany({
                where: {
                    order_id: { in: orderIds }
                }
            });

            await tx.carts.deleteMany({
                 where: {
                   customer_id: { in: customerIds }
             }
            });

            if (extraProductIds.length > 0) {
                 await tx.products.deleteMany({
                   where: {
                      product_id: {
                        in: extraProductIds
                      }
                   }
              });
            }

            await tx.discounts.deleteMany({
                where: { product_id: productId }
            });

            await tx.products.update({
                where: { product_id: productId },
                data: {
                     is_active: true,
                     stock_quantity: fixtures.product.stock_quantity
                }
            });
        });
    });
    }

test('Reject unavailable product during checkout', async (t) => {

    cleanupCheckout(t);

    const customerId = fixtures.customer.user_id;
    const productId = fixtures.product.product_id;

    await prisma.products.update({
        where: { product_id: productId },
        data: { is_active: false }
    });

    await prisma.carts.create({
        data: {
            customer_id: customerId,
            cart_items: {
                create: {
                    product_id: productId,
                    quantity: 2
                }
            }
        }
    });

    const result = await postOrder(customerToken);

    assert.equal(result.status, 409);
    assert.equal(result.body.error, 'Product is unavailable');

    const cart = await prisma.carts.findUnique({
        where: { customer_id: customerId },
        include: { cart_items: true }
    });

    assert.equal(cart.cart_items.length, 1);
    assert.equal(cart.cart_items[0].quantity, 2);

    const orderCount = await prisma.orders.count({
        where: { customer_id: customerId }
    });

    assert.equal(orderCount, 1);
    });

test('Reject checkout with insufficient stock', async (t) => {

    cleanupCheckout(t);

    const customerId = fixtures.customer.user_id;
    const productId = fixtures.product.product_id;

    await prisma.products.update({
        where: { product_id: productId },
        data: { stock_quantity: 1 }
    });

    await prisma.carts.create({
        data: {
            customer_id: customerId,
            cart_items: {
                create: {
                    product_id: productId,
                    quantity: 2
                }
            }
        }
    });

    const result = await postOrder(customerToken);

    assert.equal(result.status, 409);
    assert.equal(result.body.error, 'Insufficient stock');

    const product = await prisma.products.findUnique({
        where: { product_id: productId }
    });

    assert.equal(product.stock_quantity, 1);

    const orderCount = await prisma.orders.count({
        where: { customer_id: customerId }
    });

    assert.equal(orderCount, 1);

    const cart = await prisma.carts.findUnique({
        where: { customer_id: customerId },
        include: { cart_items: true }
    });

    assert.equal(cart.cart_items.length, 1);
    assert.equal(cart.cart_items[0].quantity, 2);
});


test('Prevent duplicate concurrent checkout', async (t) => {

    cleanupCheckout(t);

    const customerId = fixtures.customer.user_id;
    const productId = fixtures.product.product_id;

    await prisma.carts.create({
        data: {
            customer_id: customerId,
            cart_items: {
                create: {
                    product_id: productId,
                    quantity: 2
                }
            }
        }
    });

    const results = await Promise.all([
        postOrder(customerToken),
        postOrder(customerToken)
    ]);

    const successful = results.filter(
        result => result.status === 201
    );

    const rejected = results.filter(
        result => [400, 409].includes(result.status)
    );

    assert.equal(successful.length, 1);
    assert.equal(rejected.length, 1);

    const orderCount = await prisma.orders.count({
        where: { customer_id: customerId }
    });

    assert.equal(orderCount, 2);
    });

test('Prevent overselling with concurrent customers', async (t) => {

    const customers = [
        fixtures.customer,
        fixtures.otherCustomer
    ];

    cleanupCheckout(t, customers);

    const productId = fixtures.product.product_id;

    // Only one unit is available
    await prisma.products.update({
        where: { product_id: productId },
        data: { stock_quantity: 1 }
    });

    // Both customers add the same product
    for (const customer of customers) {

        await prisma.carts.create({
            data: {
                customer_id: customer.user_id,
                cart_items: {
                    create: {
                        product_id: productId,
                        quantity: 1
                    }
                }
            }
        });
    }

    // Both customers submit orders concurrently
    const results = await Promise.all(
        customers.map(customer =>
            postOrder(createToken(customer))
        )
    );

    const successful = results.filter(
        result => result.status === 201
    );

    const rejected = results.filter(
        result => result.status === 409
    );

    assert.equal(successful.length, 1);
    assert.equal(rejected.length, 1);

    // Verify that stock never becomes negative
    const product = await prisma.products.findUnique({
        where: { product_id: productId }
    });

    assert.equal(product.stock_quantity, 0);

    // Verify that only one new order was created
    const orderCount = await prisma.orders.count({
        where: {
            customer_id: {
                in: customers.map(customer => customer.user_id)
            }
        }
    });

    assert.equal(orderCount, 3);
});

test('Rollback all stock changes when one product fails', async (t) => {

    const customerId = fixtures.customer.user_id;
    const firstProductId = fixtures.product.product_id;

    // Create a second product with insufficient stock
    const secondProduct = await prisma.products.create({
        data: {
            category_id: fixtures.category.category_id,
            product_name: 'Rollback Test Product',
            price: '30.00',
            stock_quantity: 1
        }
    });

    cleanupCheckout(
        t,
        [fixtures.customer],
        [secondProduct.product_id]
    );

    // Add both products to the cart
    await prisma.carts.create({
        data: {
            customer_id: customerId,
            cart_items: {
                create: [
                    {
                        product_id: firstProductId,
                        quantity: 2
                    },
                    {
                        product_id: secondProduct.product_id,
                        quantity: 2
                    }
                ]
            }
        }
    });

    // Submit the order
    const result = await postOrder(customerToken);

    assert.equal(result.status, 409);
    assert.equal(result.body.error, 'Insufficient stock');

    // Verify first product stock was restored
    const firstProduct = await prisma.products.findUnique({
        where: { product_id: firstProductId }
    });

    assert.equal(
        firstProduct.stock_quantity,
        fixtures.product.stock_quantity
    );

    // Verify second product stock remains unchanged
    const savedSecondProduct = await prisma.products.findUnique({
        where: { product_id: secondProduct.product_id }
    });

    assert.equal(savedSecondProduct.stock_quantity, 1);

    // Verify no new order was created
    const orderCount = await prisma.orders.count({
        where: { customer_id: customerId }
    });

    assert.equal(orderCount, 1);

    // Verify both products remain in the cart
    const cart = await prisma.carts.findUnique({
        where: { customer_id: customerId },
        include: { cart_items: true }
    });

    assert.equal(cart.cart_items.length, 2);

    for (const item of cart.cart_items) {
        assert.equal(item.quantity, 2);
    }
});

test('Create order with simulated card payment', async (t) => {

    cleanupCheckout(t);

    const customerId = fixtures.customer.user_id;
    const productId = fixtures.product.product_id;

    await prisma.carts.create({
        data: {
            customer_id: customerId,
            cart_items: {
                create: {
                    product_id: productId,
                    quantity: 2
                }
            }
        }
    });

    const result = await postOrder(customerToken, {
        payment_method: 'credit_card',
        simulation_result: 'success'
    });

    assert.equal(result.status, 201);

    const order = result.body.order;

    assert.equal(order.payments.payment_method, 'credit_card');
    assert.equal(order.payments.payment_status, 'paid');
    assert.equal(Number(order.payments.amount), 100);

    const savedPayment = await prisma.payments.findUnique({
        where: {
            order_id: order.order_id
        }
    });

    assert.ok(savedPayment);
    assert.equal(savedPayment.payment_status, 'paid');
    assert.ok(savedPayment.payment_date);

    assert.match(
        savedPayment.provider_transaction_reference,
        /^SIM-/
    );

    // Verify payment information through the order API
    const details = await getRequest(
        `/api/orders/${order.order_id}`,
        customerToken
    );

    assert.equal(details.status, 200);

    assert.equal(
        details.body.order.payments.payment_status,
        'paid'
    );

    assert.equal(
      Number(details.body.order.payments.amount),
        100
    );

    // Verify another customer cannot access payment details
    const unauthorized = await getRequest(
      `/api/orders/${order.order_id}`,
      createToken(fixtures.otherCustomer)
    );

    assert.equal(unauthorized.status, 404);

    });

test('Reject simulated card payment failure', async (t) => {

    cleanupCheckout(t);

    const customerId = fixtures.customer.user_id;
    const productId = fixtures.product.product_id;

    const stockBeforeFailure = await prisma.products.findUnique({
        where: { product_id: productId }
    });

    await prisma.carts.create({
        data: {
            customer_id: customerId,
            cart_items: {
                create: {
                    product_id: productId,
                    quantity: 2
                }
            }
        }
    });

    const result = await postOrder(customerToken, {
        payment_method: 'credit_card',
        simulation_result: 'failure'
    });

    assert.equal(result.status, 402);

    assert.equal(
        result.body.error,
        'Simulated payment declined'
    );

    const orders = await prisma.orders.count({
        where: { customer_id: customerId }
    });

    assert.equal(orders, 1);

    const cart = await prisma.carts.findUnique({
        where: { customer_id: customerId },
        include: { cart_items: true }
    });

    assert.equal(cart.cart_items.length, 1);
    assert.equal(cart.cart_items[0].quantity, 2);

    const stockAfterFailure = await prisma.products.findUnique({
        where: { product_id: productId }
    });

    assert.equal(
        stockAfterFailure.stock_quantity,
        stockBeforeFailure.stock_quantity,
        'Failed checkout must not reduce stock'
    );
});

test('Reject invalid payment data without changing checkout state', async (t) => {

    cleanupCheckout(t);

    const customerId = fixtures.customer.user_id;
    const productId = fixtures.product.product_id;

    await prisma.carts.create({
        data: {
            customer_id: customerId,
            cart_items: {
                create: {
                    product_id: productId,
                    quantity: 2
                }
            }
        }
    });

    const invalidInputs = [

        {
            payment_method: 'invalid_method'
        },

        {
            payment_method: 'credit_card',
            simulation_result: 'invalid_result'
        },

        {
            payment_method: 'cash_on_delivery',
            simulation_result: 'success'
        }
    ];

    for (const input of invalidInputs) {

        const result = await postOrder(
            customerToken,
            input
        );

        assert.equal(result.status, 400);
    }

    // Verify stock remains unchanged
    const product = await prisma.products.findUnique({
        where: { product_id: productId }
    });

    assert.equal(
        product.stock_quantity,
        fixtures.product.stock_quantity
    );

    // Verify no new order was created
    const orderCount = await prisma.orders.count({
        where: { customer_id: customerId }
    });

    assert.equal(orderCount, 1);

    // Verify no payment was created
    const paymentCount = await prisma.payments.count({
        where: {
            orders: {
                customer_id: customerId
            }
        }
    });

    assert.equal(paymentCount, 0);

    // Verify cart remains unchanged
    const cart = await prisma.carts.findUnique({
        where: { customer_id: customerId },
        include: { cart_items: true }
    });

    assert.equal(cart.cart_items.length, 1);
    assert.equal(cart.cart_items[0].quantity, 2);
    });

test('Rollback checkout when payment persistence fails', async (t) => {

    cleanupCheckout(t);

    const customerId = fixtures.customer.user_id;
    const productId = fixtures.product.product_id;

    const stockBeforeFailure = await prisma.products.findUnique({
        where: { product_id: productId }
    });

    await prisma.carts.create({
        data: {
            customer_id: customerId,
            cart_items: {
                create: {
                    product_id: productId,
                    quantity: 2
                }
            }
        }
    });

    const originalCreatePayment =
        paymentRepository.createForOrder;

    // Simulate a failure after inserting payment
    const mock = t.mock.method(
        paymentRepository,
        'createForOrder',
        async (tx, order, paymentData) => {

            await originalCreatePayment(
                tx,
                order,
                paymentData
            );

            throw new Error('Simulated persistence failure');
        }
    );

    const result = await postOrder(customerToken, {
        payment_method: 'cash_on_delivery'
    });

    assert.equal(result.status, 500);
    assert.equal(mock.mock.callCount(), 1);

    // Verify inventory rollback
const product = await prisma.products.findUnique({
    where: { product_id: productId }
});

assert.equal(
    product.stock_quantity,
    fixtures.product.stock_quantity
);

    // Verify no new order was saved
    const orderCount = await prisma.orders.count({
        where: { customer_id: customerId }
    });

    assert.equal(orderCount, 1);

    // Verify no payment was saved
    const paymentCount = await prisma.payments.count({
        where: {
            orders: {
                customer_id: customerId
            }
        }
    });

    assert.equal(paymentCount, 0);

    // Verify cart remains unchanged
    const cart = await prisma.carts.findUnique({
        where: { customer_id: customerId },
        include: { cart_items: true }
    });

    assert.equal(cart.cart_items.length, 1);
    assert.equal(cart.cart_items[0].quantity, 2);

    const stockAfterFailure = await prisma.products.findUnique({
        where: { product_id: productId }
    });

    assert.equal(
        stockAfterFailure.stock_quantity,
        stockBeforeFailure.stock_quantity,
        'Failed checkout must not reduce stock'
    );
});

test('Prevent overselling between two concurrent customers', async (t) => {
    const productId = fixtures.product.product_id;
    const customerIds = [
        fixtures.customer.user_id,
        fixtures.otherCustomer.user_id
    ];

    const originalOrders = [
        fixtures.order.order_id,
        fixtures.otherOrder.order_id
    ];

    const originalProduct = await prisma.products.findUnique({
        where: { product_id: productId }
    });

    t.after(async () => {
        await prisma.$transaction(async (tx) => {
            const orders = await tx.orders.findMany({
                where: {
                    customer_id: { in: customerIds },
                    order_id: { notIn: originalOrders }
                },
                select: { order_id: true }
            });

            const orderIds = orders.map(order => order.order_id);

            await tx.payments.deleteMany({
                where: { order_id: { in: orderIds } }
            });

            await tx.order_items.deleteMany({
                where: { order_id: { in: orderIds } }
            });

            await tx.orders.deleteMany({
                where: { order_id: { in: orderIds } }
            });

            const carts = await tx.carts.findMany({
                where: { customer_id: { in: customerIds } },
                select: { cart_id: true }
            });

            await tx.cart_items.deleteMany({
                where: {
                    cart_id: {
                        in: carts.map(cart => cart.cart_id)
                    }
                }
            });

            await tx.carts.deleteMany({
                where: { customer_id: { in: customerIds } }
            });

            await tx.products.update({
                where: { product_id: productId },
                data: {
                    stock_quantity: originalProduct.stock_quantity,
                    is_active: originalProduct.is_active
                }
            });
        });
    });

    await prisma.products.update({
        where: { product_id: productId },
        data: { stock_quantity: 1, is_active: true }
    });

    for (const customerId of customerIds) {
        await prisma.carts.create({
            data: {
                customer_id: customerId,
                cart_items: {
                    create: {
                        product_id: productId,
                        quantity: 1
                    }
                }
            }
        });
    }

    const results = await Promise.all([
        postOrder(customerToken),
        postOrder(createToken(fixtures.otherCustomer))
    ]);

    assert.deepEqual(
        results.map(result => result.status).sort((a, b) => a - b),
        [201, 409]
    );

    const product = await prisma.products.findUnique({
        where: { product_id: productId }
    });

    assert.equal(product.stock_quantity, 0);

    const orders = await prisma.orders.findMany({
        where: {
            customer_id: { in: customerIds },
            order_id: { notIn: originalOrders }
        }
    });

    assert.equal(orders.length, 1);

    const paymentCount = await prisma.payments.count({
        where: { order_id: orders[0].order_id }
    });

    assert.equal(paymentCount, 1);

    const winnerId = orders[0].customer_id;
    const loserId = customerIds.find(id => id !== winnerId);

    const winnerCart = await prisma.carts.findUnique({
        where: { customer_id: winnerId },
        include: { cart_items: true }
    });

    const loserCart = await prisma.carts.findUnique({
        where: { customer_id: loserId },
        include: { cart_items: true }
    });

    assert.equal(winnerCart.cart_items.length, 0);
    assert.equal(loserCart.cart_items.length, 1);
    assert.equal(loserCart.cart_items[0].quantity, 1);
});


test('Ignore client supplied amount and payment status', async (t) => {

    cleanupCheckout(t);

    const customerId = fixtures.customer.user_id;
    const productId = fixtures.product.product_id;

    await prisma.carts.create({
        data: {
            customer_id: customerId,
            cart_items: {
                create: {
                    product_id: productId,
                    quantity: 2
                }
            }
        }
    });

    const result = await postOrder(customerToken, {
        payment_method: 'cash_on_delivery',
        amount: 1,
        payment_status: 'paid'
    });

    assert.equal(result.status, 201);

    const order = result.body.order;

    // Backend calculates the correct amount
    assert.equal(Number(order.total_amount), 100);
    assert.equal(Number(order.payments.amount), 100);

    // Cash on delivery must remain pending
    assert.equal(order.payments.payment_status, 'pending');

    // Verify persisted payment
    const savedPayment = await prisma.payments.findUnique({
        where: {
            order_id: order.order_id
        }
    });

    assert.equal(Number(savedPayment.amount), 100);
    assert.equal(savedPayment.payment_status, 'pending');
    });

after(async () => {

    try {
        if (server?.listening) {
            await new Promise(resolve => server.close(resolve));
        }

        if (fixtures) {

            const orderIds = [
                fixtures.order.order_id,
                fixtures.otherOrder.order_id
            ];

            await prisma.$transaction([

                prisma.order_items.deleteMany({
                    where: {
                        order_id: { in: orderIds }
                    }
                }),

                prisma.orders.deleteMany({
                    where: {
                        order_id: { in: orderIds }
                    }
                }),

                prisma.products.delete({
                    where: {
                        product_id: fixtures.product.product_id
                    }
                }),

                prisma.categories.delete({
                    where: {
                        category_id: fixtures.category.category_id
                    }
                }),

                prisma.users.deleteMany({
                    where: {
                        user_id: {
                            in: [
                                fixtures.customer.user_id,
                                fixtures.otherCustomer.user_id,
                                fixtures.admin.user_id
                            ]
                        }
                    }
                })
            ]);
        }

    } finally {
        await prisma.$disconnect();
    }
    });
