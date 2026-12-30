const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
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

    fixtures = await prisma.$transaction(async (tx) => {

        async function createUser(role) {
            return tx.users.create({
                data: {
                    full_name: `Review Test ${role}`,
                    email: `${randomUUID()}@example.com`,
                    password_hash: 'test-placeholder',
                    role
                }
            });
        }

        const adminA = await createUser('admin');
        const adminB = await createUser('admin');
        const customer = await createUser('customer');

        const category = await tx.categories.create({
            data: {
                category_name: `Review-Test-${randomUUID()}`
            }
        });

        async function createProduct(adminId) {
            return tx.products.create({
                data: {
                    product_name: 'Review Test Product',
                    category_id: category.category_id,
                    price: '50.00',
                    stock_quantity: 10,
                    owner_admin_id: adminId
                }
            });
        }

        const productA = await createProduct(adminA.user_id);
        const productB = await createProduct(adminB.user_id);

        async function createReview(productId) {
            return tx.reviews.create({
                data: {
                    customer_id: customer.user_id,
                    product_id: productId,
                    rating: 5,
                    comment: 'Test review'
                }
            });
        }

        const reviewA = await createReview(productA.product_id);
        const reviewB = await createReview(productB.product_id);

        return {
            adminA,
            adminB,
            customer,
            category,
            productA,
            productB,
            reviewA,
            reviewB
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

async function getReviews(user) {

    const response = await fetch(
        `${baseURL}/api/admin/reviews`,
        {
            headers: user
                ? {
                    Authorization: `Bearer ${createToken(user)}`
                }
                : {}
        }
    );

    return {
        status: response.status,
        body: await response.json()
    };
}

test('Reject admin reviews access without token', async () => {

    const result = await getReviews();

    assert.equal(result.status, 401);
});

test('Reject customer access to admin reviews', async () => {

    const result = await getReviews(fixtures.customer);

    assert.equal(result.status, 403);
});

test('Admin A can only view reviews of owned products', async () => {

    const result = await getReviews(fixtures.adminA);

    assert.equal(result.status, 200);

    assert.deepEqual(
        result.body.reviews.map(review => review.review_id),
        [fixtures.reviewA.review_id]
    );
});

test('Admin B cannot view reviews of Admin A products', async () => {

    const result = await getReviews(fixtures.adminB);

    assert.equal(result.status, 200);

    assert.deepEqual(
        result.body.reviews.map(review => review.review_id),
        [fixtures.reviewB.review_id]
    );
});

after(async () => {

    try {
        if (server?.listening) {
            await new Promise(resolve => server.close(resolve));
        }

        if (fixtures) {

            await prisma.$transaction([

                prisma.reviews.deleteMany({
                    where: {
                        review_id: {
                            in: [
                                fixtures.reviewA.review_id,
                                fixtures.reviewB.review_id
                            ]
                        }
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