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
            stock_quantity: 10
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

test('Admin can view orders from multiple customers', async () => {
    const response = await get('', createToken(admin));

    assert.equal(response.status, 200);

    const body = await response.json();

    assert.ok(Array.isArray(body.orders));

    const first = body.orders.find(
        item => item.order_id === order.order_id
    );

    assert.ok(first);
    assert.equal(first.users.full_name, customer.full_name);
    assert.equal(Number(first.total_amount), 50);

    assert.ok(body.orders.some(
        item => item.order_id === otherOrder.order_id
    ));
});

test('Admin can view order items and payment details', async () => {
    const response = await get(
        `/${order.order_id}`, createToken(admin)
    );

    assert.equal(response.status, 200);

    const body = await response.json();
    const result = body.order;

    assert.equal(result.order_id, order.order_id);
    assert.equal(result.order_items.length, 1);
    assert.equal(result.order_items[0].quantity, 2);
    assert.equal(result.order_items[0].products.product_name, product.product_name);
    assert.equal(Number(result.order_items[0].unit_price), 25);
    assert.equal(result.payments.payment_method, 'cash_on_delivery');
    assert.equal(result.payments.payment_status, 'pending');
    assert.equal(Number(result.payments.amount), 50);
});

test('Reject admin orders access without token', async () => {
    assert.equal((await get()).status, 401);
    assert.equal((await get(`/${order.order_id}`)).status, 401);
});

test('Reject customer access to admin order list', async () => {
    const response = await get('', createToken(customer));
    assert.equal(response.status, 403);
});

test('Reject customer access to admin order details', async () => {
    const response = await get(
        `/${order.order_id}`, createToken(customer)
    );

    assert.equal(response.status, 403);
});

test('Reject invalid admin order IDs', async () => {
    for (const id of ['abc', '0', '-1', '1.5', '2147483648']) {
        const response = await get(`/${id}`, createToken(admin));
        assert.equal(response.status, 400);
    }
});

test('Return 404 for missing admin order', async () => {
    let missingId = 2147483647;

    while (await prisma.orders.findUnique({
        where: { order_id: missingId }
    })) {
        missingId--;
    }

    const response = await get(
        `/${missingId}`, createToken(admin)
    );

    assert.equal(response.status, 404);
});

test('Admin order responses exclude sensitive user data', async () => {
    for (const path of ['', `/${order.order_id}`]) {
        const response = await get(path, createToken(admin));

        assert.equal(response.status, 200);

        const body = await response.json();
        const records = body.orders || [body.order];

        for (const record of records) {
            assert.deepEqual(
                Object.keys(record.users),
                ['full_name']
            );

            assert.equal(
                'provider_transaction_reference' in (record.payments || {}),
                false
            );
        }
    }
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
