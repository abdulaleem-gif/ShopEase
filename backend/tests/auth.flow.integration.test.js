
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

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

// Start the integration test server
before(async () => {
    await prisma.$connect();

    server = createServer();

    await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
    });

    baseURL = `http://127.0.0.1:${server.address().port}`;
});

// Stop server and disconnect database
after(async () => {
    try {
        if (server?.listening) {
            await new Promise(resolve => server.close(resolve));
        }
    } finally {
        await prisma.$disconnect();
    }
});

// Generate unique test data
function createTestUser(t) {
    const email = `${randomUUID()}@example.com`;

    // Delete only the user created by this test
    t.after(async () => {
        await prisma.users.deleteMany({
            where: { email }
        });

        const remaining = await prisma.users.count({
            where: { email }
        });

        assert.equal(remaining, 0);
    });

    return {
        full_name: 'Integration Flow Customer',
        email,
        password: 'DemoPassword123!'
    };
}

// Send JSON requests
async function post(endpoint, data) {
    return fetch(`${baseURL}${endpoint}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
    });
}

// Test 1: Complete registration and login flow
test('Register and login with the same account', async (t) => {
    const user = createTestUser(t);

    const registerResponse = await post(
        '/api/auth/register',
        user
    );

    assert.equal(registerResponse.status, 201);

    const registerBody = await registerResponse.json();

    assert.equal(registerBody.user.email, user.email);
    assert.equal(registerBody.user.role, 'customer');
    assert.equal(registerBody.user.password_hash, undefined);

    const savedUser = await prisma.users.findUnique({
        where: { email: user.email }
    });

    assert.ok(savedUser);

    assert.equal(
        await bcrypt.compare(
            user.password,
            savedUser.password_hash
        ),
        true
    );

    const loginResponse = await post(
        '/api/auth/login',
        {
            email: user.email,
            password: user.password
        }
    );

    assert.equal(loginResponse.status, 200);

    const loginBody = await loginResponse.json();

    assert.ok(loginBody.token);
    assert.equal(loginBody.user.email, user.email);
    assert.equal(loginBody.user.user_id, savedUser.user_id);
    assert.equal(loginBody.user.password_hash, undefined);

    const decoded = jwt.verify(
        loginBody.token,
        process.env.JWT_SECRET,
        {
            algorithms: ['HS256'],
            issuer: 'shopease',
            audience: 'shopease-api'
        }
    );

    assert.equal(decoded.sub, String(savedUser.user_id));
    assert.equal(decoded.role, 'customer');
    assert.equal(decoded.exp - decoded.iat, 3600);
});

// Test 2: Normalize registration and login data
test('Normalize email and full name through API', async (t) => {
    const user = createTestUser(t);

    const response = await post(
        '/api/auth/register',
        {
            ...user,
            full_name: `  ${user.full_name}  `,
            email: `  ${user.email.toUpperCase()}  `
        }
    );

    assert.equal(response.status, 201);

    const body = await response.json();

    assert.equal(body.user.full_name, user.full_name);
    assert.equal(body.user.email, user.email);

    const savedUser = await prisma.users.findUnique({
        where: { email: user.email }
    });

    assert.ok(savedUser);
    assert.equal(savedUser.full_name, user.full_name);
    assert.equal(savedUser.email, user.email);

    const loginResponse = await post(
        '/api/auth/login',
        {
            email: `  ${user.email.toUpperCase()}  `,
            password: user.password
        }
    );

    assert.equal(loginResponse.status, 200);
});

// Test 3: Duplicate email with different capitalization
test('Reject duplicate email with different capitalization', async (t) => {
    const user = createTestUser(t);

    const firstResponse = await post(
        '/api/auth/register',
        user
    );

    assert.equal(firstResponse.status, 201);

    const secondResponse = await post(
        '/api/auth/register',
        {
            ...user,
            email: user.email.toUpperCase()
        }
    );

    assert.equal(secondResponse.status, 409);

    const count = await prisma.users.count({
        where: {
            email: {
                equals: user.email,
                mode: 'insensitive'
            }
        }
    });

    assert.equal(count, 1);
});

// Test 4: Missing full name
test('Reject missing full name through API', async (t) => {
    const user = createTestUser(t);

    const response = await post(
        '/api/auth/register',
        {
            email: user.email,
            password: user.password
        }
    );

    assert.equal(response.status, 400);

    const savedUser = await prisma.users.findUnique({
        where: { email: user.email }
    });

    assert.equal(savedUser, null);
});

// Test 5: Oversized password
test('Reject oversized password through API', async (t) => {
    const user = createTestUser(t);

    const response = await post(
        '/api/auth/register',
        {
            ...user,
            password: 'A'.repeat(73)
        }
    );

    assert.equal(response.status, 400);

    const savedUser = await prisma.users.findUnique({
        where: { email: user.email }
    });

    assert.equal(savedUser, null);
});

// Test 6: Malformed JSON
test('Reject malformed JSON request', async (t) => {
    const user = createTestUser(t);

    const response = await fetch(
        `${baseURL}/api/auth/register`,
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(user).slice(0, -1)
        }
    );

    assert.equal(response.status, 400);

    const savedUser = await prisma.users.findUnique({
        where: { email: user.email }
    });

    assert.equal(savedUser, null);
});
