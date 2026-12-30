const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const jwt = require('jsonwebtoken');

if (new URL(process.env.DATABASE_URL).pathname !== '/shopease_test') {
    throw new Error('Integration tests require shopease_test');
}

const prisma = require('../repositories/prismaClient');
const { createServer } = require('../server');

const runId = randomUUID();

let server, baseUrl, adminA, adminB, category, product;

function token(user) {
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

async function request(method, path, user, body) {
    return fetch(`${baseUrl}/api${path}`, {
        method,
        headers: {
            Authorization: `Bearer ${token(user)}`,
            'Content-Type': 'application/json'
        },
        body: body === undefined ? undefined : JSON.stringify(body)
    });
}

function discountData(productId) {
    return {
        product_id: productId,
        discount_type: 'percentage',
        discount_value: 20,
        start_date: new Date(Date.now() - 3600000).toISOString(),
        end_date: new Date(Date.now() + 3600000).toISOString()
    };
}

before(async () => {
    adminA = await prisma.users.create({
        data: {
            full_name: 'Ownership Admin A',
            email: `owner-a-${runId}@example.com`,
            password_hash: 'test-placeholder',
            role: 'admin'
        }
    });

    adminB = await prisma.users.create({
        data: {
            full_name: 'Ownership Admin B',
            email: `owner-b-${runId}@example.com`,
            password_hash: 'test-placeholder',
            role: 'admin'
        }
    });

    category = await prisma.categories.create({
        data: { category_name: `Ownership ${runId}` }
    });

    product = await prisma.products.create({
        data: {
            category_id: category.category_id,
            product_name: 'Ownership Product',
            price: '50.00',
            stock_quantity: 10,
            owner_admin_id: adminA.user_id
        }
    });

    server = createServer();

    await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
    });

    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test('Product owner is assigned by authenticated admin', async () => {
    const response = await request('POST', '/products', adminA, {
        product_name: 'New Ownership Product',
        category_id: category.category_id,
        price: 25,
        stock_quantity: 5,
        owner_admin_id: adminB.user_id
    });

    assert.equal(response.status, 201);

    const body = await response.json();

    const saved = await prisma.products.findUnique({
        where: { product_id: body.product_id }
    });

    assert.equal(saved.owner_admin_id, adminA.user_id);
});

test('Admin can update own product', async () => {
    const response = await request(
        'PUT', `/products/${product.product_id}`,
        adminA, { price: 60 }
    );

    assert.equal(response.status, 200);
});

test('Admin cannot update another admin product', async () => {
    const response = await request(
        'PUT', `/products/${product.product_id}`,
        adminB, { price: 1 }
    );

    assert.equal(response.status, 404);

    const saved = await prisma.products.findUnique({
        where: { product_id: product.product_id }
    });

    assert.equal(Number(saved.price), 60);
});

test('Admin cannot delete another admin product', async () => {
    const response = await request(
        'DELETE', `/products/${product.product_id}`, adminB
    );

    assert.equal(response.status, 404);

    const saved = await prisma.products.findUnique({
        where: { product_id: product.product_id }
    });

    assert.equal(saved.is_active, true);
});

test('Admin cannot create discount for another admin product', async () => {
    const response = await request(
        'POST', '/admin/discounts', adminB,
        discountData(product.product_id)
    );

    assert.equal(response.status, 404);
});

test('Discount ownership protects update and delete', async () => {
    const created = await request(
        'POST', '/admin/discounts', adminA,
        discountData(product.product_id)
    );

    assert.equal(created.status, 201);

    const discount = await created.json();
    const path = `/admin/discounts/${discount.discount_id}`;

    const forbiddenUpdate = await request(
        'PUT', path, adminB, { discount_value: 90 }
    );

    assert.equal(forbiddenUpdate.status, 404);

    const forbiddenDelete = await request(
        'DELETE', path, adminB
    );

    assert.equal(forbiddenDelete.status, 404);

    const saved = await prisma.discounts.findUnique({
        where: { discount_id: discount.discount_id }
    });

    assert.equal(Number(saved.discount_value), 20);

    const allowedUpdate = await request(
        'PUT', path, adminA, { discount_value: 30 }
    );

    assert.equal(allowedUpdate.status, 200);

    const allowedDelete = await request(
        'DELETE', path, adminA
    );

    assert.equal(allowedDelete.status, 200);
});

test('Admin can deactivate own product', async () => {
    const response = await request(
        'DELETE', `/products/${product.product_id}`, adminA
    );

    assert.equal(response.status, 200);

    const saved = await prisma.products.findUnique({
        where: { product_id: product.product_id }
    });

    assert.equal(saved.is_active, false);
});

after(async () => {
    try {
        if (server?.listening) {
            await new Promise(resolve => server.close(resolve));
        }

        if (category) {
            const products = await prisma.products.findMany({
                where: { category_id: category.category_id },
                select: { product_id: true }
            });

            await prisma.discounts.deleteMany({
                where: {
                    product_id: {
                        in: products.map(p => p.product_id)
                    }
                }
            });

            await prisma.products.deleteMany({
                where: { category_id: category.category_id }
            });

            await prisma.categories.delete({
                where: { category_id: category.category_id }
            });
        }

        const userIds = [adminA, adminB]
            .filter(Boolean)
            .map(user => user.user_id);

        await prisma.users.deleteMany({
            where: { user_id: { in: userIds } }
        });
    } finally {
        await prisma.$disconnect();
    }
});
