
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const bcrypt = require('bcryptjs');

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

// Start the test server
before(async () => {
    await prisma.$connect();

    server = createServer();

    await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
    });

    baseURL = `http://127.0.0.1:${server.address().port}`;
});

// Stop the server and disconnect
after(async () => {
    if (server?.listening) {
        await new Promise(resolve => server.close(resolve));
    }

    await prisma.$disconnect();
});

// Send registration request
async function register(data) {
    return fetch(`${baseURL}/api/auth/register`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
    });
}

// Create unique test data
function createTestUser(t) {
    const email = `${randomUUID()}@example.com`;

    // Delete only this test user after the test
    t.after(async () => {
        await prisma.users.deleteMany({
            where: { email }
        });
    });

    return {
        full_name: 'Integration Test Customer',
        email,
        password: 'DemoPassword123!'
    };
}

// Test 1: Register and verify database persistence
test('Register user and save to database', async (t) => {
    const user = createTestUser(t);

    const response = await register({
        ...user,
        role: 'admin'
    });

    assert.equal(response.status, 201);

    const body = await response.json();

    assert.equal(body.user.email, user.email);
    assert.equal(body.user.role, 'customer');
    assert.equal(body.user.password_hash, undefined);

    const savedUser = await prisma.users.findUnique({
        where: { email: user.email }
    });

    assert.ok(savedUser);
    assert.equal(savedUser.full_name, user.full_name);
    assert.equal(savedUser.role, 'customer');

    assert.equal(
        await bcrypt.compare(
            user.password,
            savedUser.password_hash
        ),
        true
    );
});

// Test 2: Reject duplicate email
test('Reject duplicate email through API', async (t) => {
    const user = createTestUser(t);

    const firstResponse = await register(user);
    assert.equal(firstResponse.status, 201);

    const secondResponse = await register(user);
    assert.equal(secondResponse.status, 409);

    const count = await prisma.users.count({
        where: { email: user.email }
    });

    assert.equal(count, 1);
});

// Test 3: Reject invalid email
test('Reject invalid email through API', async () => {
    const response = await register({
        full_name: 'Test Customer',
        email: 'invalid-email',
        password: 'DemoPassword123!'
    });

    assert.equal(response.status, 400);
});

// Test 4: Reject short password
test('Reject short password through API', async (t) => {
    const user = createTestUser(t);

    const response = await register({
        ...user,
        password: '123'
    });

    assert.equal(response.status, 400);

    const savedUser = await prisma.users.findUnique({
        where: { email: user.email }
    });

    assert.equal(savedUser, null);
});
