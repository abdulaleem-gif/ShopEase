const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const jwt = require('jsonwebtoken');

if (new URL(process.env.DATABASE_URL).pathname !== '/shopease_test') {
    throw new Error('Integration tests require shopease_test');
}

const prisma = require('../repositories/prismaClient');
const { createServer } = require('../server');

let server;
let baseUrl;
let admin;
let customer;
let otherCustomer;
let order;
let otherOrder;
let category;
let product;

const runId = randomUUID();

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

async function createUser(role, name) {
    return prisma.users.create({
        data: {
            full_name: name,
            email: `${name.replace(/\s/g, '')}-${runId}@example.com`,
            password_hash: 'integration-test-placeholder',
            role
        }
    });
}

async function get(path = '', token) {
    return fetch(`${baseUrl}/api/admin/orders${path}`, {
        headers: token
            ? { Authorization: `Bearer ${token}` }
            : {}
    });
}

before(async () => {
    admin = await createUser('admin', 'Order Admin');
    customer = await createUser('customer', 'Order Customer');
    otherCustomer = await createUser('customer', 'Other Customer');

    category = await prisma.categories.create({
        data: { category_name: `Admin Orders ${runId}` }
    });

    product = await prisma.products.create({
        data: {
            category_id: category.category_id,
            product_name: 'Admin Test Product',
            price: '25.00',
            stock_quantity: 10,
            owner_admin_id: admin.user_id
        }
    });

    order = await prisma.orders.create({
        data: {
            customer_id: customer.user_id,
            order_status: 'pending',
            total_amount: '50.00',
            order_items: {
                create: {
                    product_id: product.product_id,
                    quantity: 2,
                    unit_price: '25.00'
                }
            },
            payments: {
                create: {
                    payment_method: 'cash_on_delivery',
                    payment_status: 'pending',
                    amount: '50.00'
                }
            }
        }
    });

    otherOrder = await prisma.orders.create({
        data: {
            customer_id: otherCustomer.user_id,
            order_status: 'pending',
            total_amount: '25.00'
        }
    });

    server = createServer();

    await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
    });

    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test('Admin can view all discount statuses', async (t) => {
    const now = Date.now();
    const hour = 3600000;
    const ids = [];

    t.after(async () => {
        await prisma.discounts.deleteMany({
            where: { discount_id: { in: ids } }
        });
    });

    const scenarios = [
        { start: -1, end: 1, active: true },
        { start: -3, end: -2, active: true },
        { start: 2, end: 3, active: true },
        { start: -1, end: 1, active: false }
    ];

    for (const scenario of scenarios) {
        const discount = await prisma.discounts.create({
            data: {
                product_id: product.product_id,
                discount_type: 'percentage',
                discount_value: '20.00',
                start_date: new Date(now + scenario.start * hour),
                end_date: new Date(now + scenario.end * hour),
                is_active: scenario.active
            }
        });

        ids.push(discount.discount_id);
    }

    const response = await fetch(`${baseUrl}/api/admin/discounts`, {
        headers: {
            Authorization: `Bearer ${createToken(admin)}`
        }
    });

    assert.equal(response.status, 200);

    const records = await response.json();

    for (const id of ids) {
        assert.ok(records.some(item => item.discount_id === id));
    }

    const publicResponse = await fetch(`${baseUrl}/api/discounts`);

    assert.equal(publicResponse.status, 200);

    const publicRecords = await publicResponse.json();

    assert.ok(publicRecords.some(item => item.discount_id === ids[0]));

    for (const id of ids.slice(1)) {
        assert.ok(!publicRecords.some(item => item.discount_id === id));
    }
});

test('Reject admin discount list without token', async () => {
    const response = await fetch(`${baseUrl}/api/admin/discounts`);
    assert.equal(response.status, 401);
});

test('Reject customer access to admin discount list', async () => {
    const response = await fetch(`${baseUrl}/api/admin/discounts`, {
        headers: {
            Authorization: `Bearer ${createToken(customer)}`
        }
    });

    assert.equal(response.status, 403);
});

test('Reject invalid token on admin discount list', async () => {
    const response = await fetch(`${baseUrl}/api/admin/discounts`, {
        headers: {
            Authorization: 'Bearer invalid-token'
        }
    });

    assert.equal(response.status, 401);
});

after(async () => {
    try {
        if (server && server.listening) {
            await new Promise(resolve => server.close(resolve));
        }

        const ids = [order?.order_id, otherOrder?.order_id]
            .filter(Number.isInteger);

        await prisma.payments.deleteMany({
            where: { order_id: { in: ids } }
        });

        await prisma.order_items.deleteMany({
            where: { order_id: { in: ids } }
        });

        await prisma.orders.deleteMany({
            where: { order_id: { in: ids } }
        });

        if (product) {
            await prisma.products.delete({
                where: { product_id: product.product_id }
            });
        }

        if (category) {
            await prisma.categories.delete({
                where: { category_id: category.category_id }
            });
        }

        await prisma.users.deleteMany({
            where: {
                user_id: {
                    in: [admin, customer, otherCustomer]
                        .filter(Boolean)
                        .map(user => user.user_id)
                }
            }
        });
    } finally {
        await prisma.$disconnect();
    }
});

test('Admin can only view discounts for owned products', async (t) => {

    const otherAdmin = await createUser(
        'admin',
        'Other Discount Admin'
    );

    let otherProduct;

    const discountIds = [];

    // Clean up test data
    t.after(async () => {

        await prisma.discounts.deleteMany({
            where: {
                discount_id: {
                    in: discountIds
                }
            }
        });

        if (otherProduct) {
            await prisma.products.delete({
                where: {
                    product_id: otherProduct.product_id
                }
            });
        }

        await prisma.users.delete({
            where: {
                user_id: otherAdmin.user_id
            }
        });
    });

    otherProduct = await prisma.products.create({
        data: {
            category_id: category.category_id,
            product_name: 'Other Admin Product',
            price: '100.00',
            stock_quantity: 10,
            owner_admin_id: otherAdmin.user_id
        }
    });

    async function createTestDiscount(productId) {

        const discount = await prisma.discounts.create({
            data: {
                product_id: productId,
                discount_type: 'percentage',
                discount_value: '20.00',
                start_date: new Date(Date.now() - 3600000),
                end_date: new Date(Date.now() + 3600000),
                is_active: true
            }
        });

        discountIds.push(discount.discount_id);

        return discount;
    }

    const ownDiscount = await createTestDiscount(
        product.product_id
    );

    const otherDiscount = await createTestDiscount(
        otherProduct.product_id
    );

    const response = await fetch(
        `${baseUrl}/api/admin/discounts`,
        {
            headers: {
                Authorization: `Bearer ${createToken(admin)}`
            }
        }
    );

    assert.equal(response.status, 200);

    const discounts = await response.json();

    assert.ok(
        discounts.some(
            item => item.discount_id === ownDiscount.discount_id
        )
    );

    assert.ok(
        !discounts.some(
            item => item.discount_id === otherDiscount.discount_id
        )
    );
});


