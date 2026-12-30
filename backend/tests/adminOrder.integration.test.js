const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

if (
    !process.env.DATABASE_URL ||
    new URL(process.env.DATABASE_URL).pathname !== '/shopease_test'
) {
    throw new Error('Only the test database is allowed');
}

const prisma = require('../repositories/prismaClient');
const { createServer } = require('../server');

let server;
let baseURL;
let fixtures;

before(async () => {

    await prisma.$connect();

    const password_hash = await bcrypt.hash(
        randomUUID(),
        12
    );

    fixtures = await prisma.$transaction(async (tx) => {

        async function createUser(name, role) {
            return tx.users.create({
                data: {
                    full_name: name,
                    email: `${randomUUID()}@example.com`,
                    password_hash,
                    role
                }
            });
        }

        const adminA = await createUser('Admin A', 'admin');
        const adminB = await createUser('Admin B', 'admin');
        const adminC = await createUser('Admin C', 'admin');

        const customer = await createUser(
            'Test Customer',
            'customer'
        );

        const category = await tx.categories.create({
            data: {
                category_name: `Admin-Order-${randomUUID()}`
            }
        });

        const productA = await tx.products.create({
            data: {
                category_id: category.category_id,
                product_name: 'Product A',
                price: '40.00',
                stock_quantity: 10,
                owner_admin_id: adminA.user_id
            }
        });

        const productB = await tx.products.create({
            data: {
                category_id: category.category_id,
                product_name: 'Product B',
                price: '50.00',
                stock_quantity: 10,
                owner_admin_id: adminB.user_id
            }
        });

        async function createOrder(items, total) {

            return tx.orders.create({
                data: {
                    customer_id: customer.user_id,
                    total_amount: total,
                    order_status: 'pending',

                    order_items: {
                        create: items
                    }
                }
            });
        }

        const itemA = {
            product_id: productA.product_id,
            quantity: 2,
            unit_price: '40.00'
        };

        const itemB = {
            product_id: productB.product_id,
            quantity: 1,
            unit_price: '50.00'
        };

        const orderA = await createOrder(
            [itemA],
            '80.00'
        );

        const orderB = await createOrder(
            [itemB],
            '50.00'
        );

        const mixedOrder = await createOrder(
            [itemA, itemB],
            '130.00'
        );

        return {
            adminA,
            adminB,
            adminC,
            customer,
            category,
            productA,
            productB,
            orderA,
            orderB,
            mixedOrder
        };
    });

    server = createServer();

    await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
    });

    baseURL = `http://127.0.0.1:${server.address().port}`;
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

async function getRequest(path, user) {

    const response = await fetch(`${baseURL}${path}`, {
        headers: user
            ? { Authorization: `Bearer ${createToken(user)}` }
            : {}
    });

    return {
        status: response.status,
        body: await response.json()
    };
}

async function patchOrderStatus(orderId, status, user) {

    const headers = {
        'Content-Type': 'application/json'
    };

    if (user) {
        const token = jwt.sign(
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

        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(
        `${baseURL}/api/admin/orders/${orderId}/status`,
        {
            method: 'PATCH',
            headers,
            body: JSON.stringify({
                order_status: status
            })
        }
    );

    return {
        status: response.status,
        body: await response.json()
    };
}

test('Reject admin orders access without authentication', async () => {

    const result = await getRequest('/api/admin/orders');

    assert.equal(result.status, 401);
});

test('Reject customer access to admin orders', async () => {

    const result = await getRequest(
        '/api/admin/orders',
        fixtures.customer
    );

    assert.equal(result.status, 403);
});

test('Admin can view only related orders', async () => {

    const result = await getRequest(
        '/api/admin/orders',
        fixtures.adminA
    );

    assert.equal(result.status, 200);

    const orderIds = result.body.orders.map(
        order => order.order_id
    );

    assert.equal(orderIds.length, 2);

    assert.ok(
        orderIds.includes(fixtures.orderA.order_id)
    );

    assert.ok(
        orderIds.includes(fixtures.mixedOrder.order_id)
    );

    assert.ok(
        !orderIds.includes(fixtures.orderB.order_id)
    );
});

test('Admins see only their items in a mixed order', async () => {

    const orderId = fixtures.mixedOrder.order_id;

    const resultA = await getRequest(
        `/api/admin/orders/${orderId}`,
        fixtures.adminA
    );

    const resultB = await getRequest(
        `/api/admin/orders/${orderId}`,
        fixtures.adminB
    );

    assert.equal(resultA.status, 200);
    assert.equal(resultB.status, 200);

    const orderA = resultA.body.order;
    const orderB = resultB.body.order;

    assert.equal(orderA.order_items.length, 1);
    assert.equal(orderB.order_items.length, 1);

    assert.equal(
        orderA.order_items[0].product_id,
        fixtures.productA.product_id
    );

    assert.equal(
        orderB.order_items[0].product_id,
        fixtures.productB.product_id
    );

    assert.equal(orderA.owner_subtotal, '80.00');
    assert.equal(orderB.owner_subtotal, '50.00');

    assert.equal(orderA.owns_entire_order, false);
    assert.equal(orderB.owns_entire_order, false);

    assert.equal(Object.hasOwn(orderA, '_count'), false);
    assert.equal(Object.hasOwn(orderA, 'total_amount'), false);
});

test('Reject access to an unrelated order', async () => {

    const result = await getRequest(
        `/api/admin/orders/${fixtures.orderB.order_id}`,
        fixtures.adminA
    );

    assert.equal(result.status, 404);
});

test('Return empty orders for an unrelated admin', async () => {

    const result = await getRequest(
        '/api/admin/orders',
        fixtures.adminC
    );

    assert.equal(result.status, 200);
    assert.deepEqual(result.body.orders, []);
});

after(async () => {

    try {

        if (server?.listening) {
            await new Promise(resolve => server.close(resolve));
        }

        if (fixtures) {

            const orderIds = [
                fixtures.orderA.order_id,
                fixtures.orderB.order_id,
                fixtures.mixedOrder.order_id
            ];

            await prisma.$transaction([

                prisma.payments.deleteMany({
                    where: {
                        order_id: { in: orderIds }
                    }
                }),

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

                prisma.products.deleteMany({
                    where: {
                        product_id: {
                            in: [
                                fixtures.productA.product_id,
                                fixtures.productB.product_id
                            ]
                        }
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
                                fixtures.adminA.user_id,
                                fixtures.adminB.user_id,
                                fixtures.adminC.user_id,
                                fixtures.customer.user_id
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

test('Reject order status update without token', async () => {

    const result = await patchOrderStatus(
        fixtures.orderA.order_id,
        'confirmed'
    );

    assert.equal(result.status, 401);
});

test('Reject customer order status update', async () => {

    const result = await patchOrderStatus(
        fixtures.orderA.order_id,
        'confirmed',
        fixtures.customer
    );

    assert.equal(result.status, 403);
});

test('Reject updating another admin order', async () => {

    const result = await patchOrderStatus(
        fixtures.orderB.order_id,
        'confirmed',
        fixtures.adminA
    );

    assert.equal(result.status, 404);
});

test('Reject updating shared order', async () => {

    const result = await patchOrderStatus(
        fixtures.mixedOrder.order_id,
        'confirmed',
        fixtures.adminA
    );

    assert.equal(result.status, 403);

    const order = await prisma.orders.findUnique({
        where: {
            order_id: fixtures.mixedOrder.order_id
        }
    });

    assert.equal(order.order_status, 'pending');
});

test('Reject invalid order status through API', async () => {

    const result = await patchOrderStatus(
        fixtures.orderA.order_id,
        'invalid',
        fixtures.adminA
    );

    assert.equal(result.status, 400);
});

test('Reject invalid status transition through API', async () => {

    const result = await patchOrderStatus(
        fixtures.orderA.order_id,
        'delivered',
        fixtures.adminA
    );

    assert.equal(result.status, 409);
});

test('Admin can update owned order status', async () => {

    const result = await patchOrderStatus(
        fixtures.orderA.order_id,
        'confirmed',
        fixtures.adminA
    );

    assert.equal(result.status, 200);

    assert.equal(
        result.body.order.order_status,
        'confirmed'
    );

    const order = await prisma.orders.findUnique({
        where: {
            order_id: fixtures.orderA.order_id
        }
    });

    assert.equal(order.order_status, 'confirmed');
});

test('Admin can complete order lifecycle', async () => {

    const orderId = fixtures.orderB.order_id;

    await prisma.orders.update({
        where: { order_id: orderId },
        data: { order_status: 'pending' }
    });

    for (const status of [
        'confirmed',
        'shipped',
        'delivered'
    ]) {

        const result = await patchOrderStatus(
            orderId,
            status,
            fixtures.adminB
        );

        assert.equal(result.status, 200);
        assert.equal(
            result.body.order.order_status,
            status
        );
    }

    const order = await prisma.orders.findUnique({
        where: { order_id: orderId }
    });

    assert.equal(order.order_status, 'delivered');
});

test('Reject updating delivered order', async () => {

    const orderId = fixtures.orderB.order_id;

    await prisma.orders.update({
        where: { order_id: orderId },
        data: { order_status: 'delivered' }
    });

    const result = await patchOrderStatus(
        orderId,
        'confirmed',
        fixtures.adminB
    );

    assert.equal(result.status, 409);

    const order = await prisma.orders.findUnique({
        where: { order_id: orderId }
    });

    assert.equal(order.order_status, 'delivered');
});

test('Prevent duplicate concurrent status updates', async () => {

    const orderId = fixtures.orderA.order_id;

    await prisma.orders.update({
        where: { order_id: orderId },
        data: { order_status: 'pending' }
    });

    const results = await Promise.all([
        patchOrderStatus(
            orderId,
            'confirmed',
            fixtures.adminA
        ),

        patchOrderStatus(
            orderId,
            'confirmed',
            fixtures.adminA
        )
    ]);

    const statuses = results
        .map(result => result.status)
        .sort((a, b) => a - b);

    assert.deepEqual(statuses, [200, 409]);

    const order = await prisma.orders.findUnique({
        where: { order_id: orderId }
    });

    assert.equal(order.order_status, 'confirmed');
});

test('Order delivery does not automatically update payment status', async () => {

    const orderId = fixtures.orderB.order_id;

    await prisma.orders.update({
        where: { order_id: orderId },
        data: { order_status: 'shipped' }
    });

    const payment = await prisma.payments.create({
        data: {
            order_id: orderId,
            payment_method: 'cash_on_delivery',
            payment_status: 'pending',
            amount: '50.00',
            payment_date: null
        }
    });

    const result = await patchOrderStatus(
        orderId,
        'delivered',
        fixtures.adminB
    );

    assert.equal(result.status, 200);

    assert.equal(
        result.body.order.order_status,
        'delivered'
    );

    const savedPayment = await prisma.payments.findUnique({
        where: {
            payment_id: payment.payment_id
        }
    });

    assert.equal(savedPayment.payment_status, 'pending');
    assert.equal(savedPayment.payment_date, null);
});

