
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

const password = 'DemoPassword123!';

// Start test server
before(async () => {
    await prisma.$connect();

    server = createServer();

    await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
    });

    baseURL = `http://127.0.0.1:${server.address().port}`;
});

// Stop test server
after(async () => {
    if (server?.listening) {
        await new Promise(resolve => server.close(resolve));
    }

    await prisma.$disconnect();
});

// Create temporary user
async function createTestUser(t, role = 'customer') {
    const email = `${randomUUID()}@example.com`;

    t.after(async () => {
        await prisma.users.deleteMany({
            where: { email }
        });
    });

    return prisma.users.create({
        data: {
            full_name: 'Login Test User',
            email,
            password_hash: await bcrypt.hash(password, 12),
            role
        }
    });
}

// Send login request
async function login(data) {
    return fetch(`${baseURL}/api/auth/login`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
    });
}

// Test 1: Customer login
test('Customer login through API', async (t) => {
    const user = await createTestUser(t);

    const response = await login({
        email: user.email,
        password
    });

    assert.equal(response.status, 200);

    const body = await response.json();

    assert.ok(body.token);
    assert.equal(body.user.email, user.email);
    assert.equal(body.user.role, 'customer');
    assert.equal(body.user.password_hash, undefined);

    const decoded = jwt.verify(
        body.token,
        process.env.JWT_SECRET,
        {
            algorithms: ['HS256'],
            issuer: 'shopease',
            audience: 'shopease-api'
        }
    );

    assert.equal(decoded.sub, String(user.user_id));
    assert.equal(decoded.role, 'customer');
});

// Test 2: Admin login
test('Admin login through API', async (t) => {
    const admin = await createTestUser(t, 'admin');

    const response = await login({
        email: admin.email,
        password
    });

    assert.equal(response.status, 200);

    const body = await response.json();

    assert.equal(body.user.role, 'admin');

    const decoded = jwt.verify(
        body.token,
        process.env.JWT_SECRET,
        {
            algorithms: ['HS256'],
            issuer: 'shopease',
            audience: 'shopease-api'
        }
    );

    assert.equal(decoded.sub, String(admin.user_id));
    assert.equal(decoded.role, 'admin');
});

// Test 3: Incorrect password
test('Reject incorrect password through API', async (t) => {
    const user = await createTestUser(t);

    const response = await login({
        email: user.email,
        password: 'WrongPassword123!'
    });

    assert.equal(response.status, 401);

    const body = await response.json();

    assert.equal(body.error, 'Invalid email or password');
    assert.equal(body.token, undefined);
});

// Test 4: Unknown email
test('Reject unregistered email through API', async () => {
    const response = await login({
        email: `${randomUUID()}@example.com`,
        password
    });

    assert.equal(response.status, 401);

    const body = await response.json();

    assert.equal(body.error, 'Invalid email or password');
    assert.equal(body.token, undefined);
});

// Test 5: Invalid input
test('Reject invalid login input through API', async () => {
    const response = await login({
        email: 'invalid-email',
        password: ''
    });

    assert.equal(response.status, 400);
});
