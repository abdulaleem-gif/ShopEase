const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { spawnSync } = require('node:child_process');
const path = require('node:path');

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
let adminA;
let adminB;
let category;

before(async () => {

    await prisma.$connect();

    const password_hash = await bcrypt.hash(
        randomUUID(),
        12
    );

    adminA = await prisma.users.create({
        data: {
            full_name: 'Ownership Test Admin A',
            email: `${randomUUID()}@example.com`,
            password_hash,
            role: 'admin'
        }
    });

    adminB = await prisma.users.create({
        data: {
            full_name: 'Ownership Test Admin B',
            email: `${randomUUID()}@example.com`,
            password_hash,
            role: 'admin'
        }
    });

    category = await prisma.categories.create({
        data: {
            category_name: `Ownership-Test-${randomUUID()}`
        }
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

async function request(path, method, user, body) {

    const response = await fetch(`${baseURL}${path}`, {
        method,
        headers: {
            Authorization: `Bearer ${createToken(user)}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
    });

    return {
        status: response.status,
        body: await response.json()
    };
}

after(async () => {

    try {
        if (server?.listening) {
            await new Promise(resolve => server.close(resolve));
        }

        if (category) {

            await prisma.discounts.deleteMany({
                where: {
                    products: {
                        category_id: category.category_id
                    }
                }
            });

            await prisma.products.deleteMany({
                where: {
                    category_id: category.category_id
                }
            });

            await prisma.categories.delete({
                where: {
                    category_id: category.category_id
                }
            });
        }

        const adminIds = [adminA, adminB]
            .filter(Boolean)
            .map(admin => admin.user_id);

        await prisma.users.deleteMany({
            where: {
                user_id: { in: adminIds }
            }
        });

    } finally {
        await prisma.$disconnect();
    }
});


async function createOwnedProduct(admin) {

    const result = await request(
        '/api/products',
        'POST',
        admin,
        {
            product_name: `Ownership Product ${randomUUID()}`,
            category_id: category.category_id,
            price: 50,
            stock_quantity: 10
        }
    );

    assert.equal(result.status, 201);

    return result.body;
}


test('Admin can only manage products they own', async () => {

    const product = await createOwnedProduct(adminA);

    assert.equal(
        product.owner_admin_id,
        adminA.user_id
    );

    // Another admin cannot update the product
    const unauthorizedUpdate = await request(
        `/api/products/${product.product_id}`,
        'PUT',
        adminB,
        { price: 1 }
    );

    assert.equal(unauthorizedUpdate.status, 404);

    // Another admin cannot delete the product
    const unauthorizedDelete = await request(
        `/api/products/${product.product_id}`,
        'DELETE',
        adminB
    );

    assert.equal(unauthorizedDelete.status, 404);

    // The owner can update the product
    const authorizedUpdate = await request(
        `/api/products/${product.product_id}`,
        'PUT',
        adminA,
        { price: 60 }
    );

    assert.equal(authorizedUpdate.status, 200);
    assert.equal(Number(authorizedUpdate.body.price), 60);

    // The owner can delete the product
    const authorizedDelete = await request(
        `/api/products/${product.product_id}`,
        'DELETE',
        adminA
    );

    assert.equal(authorizedDelete.status, 200);
});


test('Admin can only manage discounts for owned products', async () => {

    const product = await createOwnedProduct(adminA);

    const discountData = {
        product_id: product.product_id,
        discount_type: 'percentage',
        discount_value: 20,
        start_date: new Date().toISOString(),
        end_date: new Date(
            Date.now() + 86400000
        ).toISOString()
    };

    // Another admin cannot create a discount
    const unauthorizedCreate = await request(
        '/api/admin/discounts',
        'POST',
        adminB,
        discountData
    );

    assert.equal(unauthorizedCreate.status, 404);

    // The owner can create a discount
    const authorizedCreate = await request(
        '/api/admin/discounts',
        'POST',
        adminA,
        discountData
    );

    assert.equal(authorizedCreate.status, 201);

    const discountId = authorizedCreate.body.discount_id;

    // Another admin cannot update the discount
    const unauthorizedUpdate = await request(
        `/api/admin/discounts/${discountId}`,
        'PUT',
        adminB,
        { discount_value: 90 }
    );

    assert.equal(unauthorizedUpdate.status, 404);

    // Another admin cannot delete the discount
    const unauthorizedDelete = await request(
        `/api/admin/discounts/${discountId}`,
        'DELETE',
        adminB
    );

    assert.equal(unauthorizedDelete.status, 404);

    // The owner can update the discount
    const authorizedUpdate = await request(
        `/api/admin/discounts/${discountId}`,
        'PUT',
        adminA,
        { discount_value: 30 }
    );

    assert.equal(authorizedUpdate.status, 200);

    // The owner can delete the discount
    const authorizedDelete = await request(
        `/api/admin/discounts/${discountId}`,
        'DELETE',
        adminA
    );

    assert.equal(authorizedDelete.status, 200);
});


test('Reject updating a legacy product without an owner', async () => {

    const product = await prisma.products.create({
        data: {
            product_name: 'Legacy Test Product',
            category_id: category.category_id,
            price: 50,
            stock_quantity: 10,
            owner_admin_id: null
        }
    });

    const resultA = await request(
        `/api/products/${product.product_id}`,
        'PUT',
        adminA,
        { price: 60 }
    );

    const resultB = await request(
        `/api/products/${product.product_id}`,
        'PUT',
        adminB,
        { price: 70 }
    );

    assert.equal(resultA.status, 404);
    assert.equal(resultB.status, 404);

    const savedProduct = await prisma.products.findUnique({
        where: {
            product_id: product.product_id
        }
    });

    assert.equal(Number(savedProduct.price), 50);
});

test('Search and filter public products through API', async () => {

    const product = await createOwnedProduct(adminA);

    const params = new URLSearchParams({
        search: product.product_name,
        category_id: String(category.category_id),
        min_price: '40',
        max_price: '60'
    });

    const start = performance.now();

    // Public request without authentication
    const response = await fetch(
        `${baseURL}/api/products?${params}`
    );

    const products = await response.json();

    const duration = performance.now() - start;

    assert.equal(response.status, 200);
    assert.ok(Array.isArray(products));
    assert.equal(products.length, 1);

    assert.equal(
        products[0].product_id,
        product.product_id
    );

    console.log(
        `Product search response time: ${duration.toFixed(2)} ms`
    );

    // Reject invalid price range
    const invalidResponse = await fetch(
        `${baseURL}/api/products?min_price=100&max_price=50`
    );

    assert.equal(invalidResponse.status, 400);
});

function runBackfill(productId, adminId, apply = false) {

    const args = [
        path.join(
            __dirname,
            '../scripts/backfill-product-owner.js'
        ),
        String(productId),
        String(adminId)
    ];

    if (apply) {
        args.push('--apply');
    }

    return spawnSync(process.execPath, args, {
        encoding: 'utf8',
        env: process.env
    });
}



test('Safely backfill ownership for a legacy product', async () => {

    const product = await prisma.products.create({
        data: {
            product_name: 'Backfill Test Product',
            category_id: category.category_id,
            price: 50,
            stock_quantity: 10,
            owner_admin_id: null
        }
    });

    // Preview should not modify the database
    const preview = runBackfill(
        product.product_id,
        adminA.user_id
    );

    assert.equal(preview.status, 0, preview.stderr);

    let savedProduct = await prisma.products.findUnique({
        where: { product_id: product.product_id }
    });

    assert.equal(savedProduct.owner_admin_id, null);

    // Apply the ownership assignment
    const applied = runBackfill(
        product.product_id,
        adminA.user_id,
        true
    );

    assert.equal(applied.status, 0, applied.stderr);

    savedProduct = await prisma.products.findUnique({
        where: { product_id: product.product_id }
    });

    assert.equal(
        savedProduct.owner_admin_id,
        adminA.user_id
    );

    // Prevent reassignment to another admin
    const rejected = runBackfill(
        product.product_id,
        adminB.user_id,
        true
    );

    assert.equal(rejected.status, 1);

    savedProduct = await prisma.products.findUnique({
        where: { product_id: product.product_id }
    });

    assert.equal(
        savedProduct.owner_admin_id,
        adminA.user_id
    );
});


test('Reject assigning product ownership to a customer', async (t) => {

    const customer = await prisma.users.create({
        data: {
            full_name: 'Ownership Test Customer',
            email: `${randomUUID()}@example.com`,
            password_hash: await bcrypt.hash(
                randomUUID(),
                12
            ),
            role: 'customer'
        }
    });

    t.after(async () => {
        await prisma.users.delete({
            where: {
                user_id: customer.user_id
            }
        });
    });

    const product = await prisma.products.create({
        data: {
            product_name: 'Invalid Owner Test Product',
            category_id: category.category_id,
            price: 50,
            stock_quantity: 10,
            owner_admin_id: null
        }
    });

    const result = runBackfill(
        product.product_id,
        customer.user_id,
        true
    );

    assert.equal(result.status, 1);

    assert.match(
        result.stderr,
        /Valid admin account required/
    );

    const savedProduct = await prisma.products.findUnique({
        where: {
            product_id: product.product_id
        }
    });

    assert.equal(savedProduct.owner_admin_id, null);
});


