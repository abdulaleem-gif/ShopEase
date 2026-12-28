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

// Create temporary test user
async function createTestUser(t, role = 'customer') {

    const email = `${randomUUID()}@example.com`;

    t.after(async () => {
        await prisma.users.deleteMany({
            where: { email }
        });
    });

    return prisma.users.create({
        data: {
            full_name: 'Authorization Test User',
            email,
            password_hash: await bcrypt.hash(password, 12),
            role
        }
    });
}

// Login and retrieve token
async function login(user) {

    const response = await fetch(`${baseURL}/api/auth/login`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            email: user.email,
            password
        })
    });

    assert.equal(response.status, 200);

    const body = await response.json();

    assert.ok(body.token);

    return body.token;
}

// Send authenticated request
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

// Test 1: Missing token
test('Reject missing token through API', async () => {

    const result = await getRequest('/api/auth/me');

    assert.equal(result.status, 401);
});

// Test 2: Invalid token
test('Reject invalid token through API', async () => {

    const result = await getRequest(
        '/api/auth/me',
        'invalid-token'
    );

    assert.equal(result.status, 401);
});

// Test 3: Customer profile
test('Customer can access own profile', async (t) => {

    const user = await createTestUser(t);
    const token = await login(user);

    const result = await getRequest('/api/auth/me', token);

    assert.equal(result.status, 200);
    assert.equal(result.body.user.user_id, user.user_id);
    assert.equal(result.body.user.role, 'customer');
    assert.equal(result.body.user.password_hash, undefined);
});

// Test 4: Customer cannot access admin route
test('Reject customer access to admin API', async (t) => {

    const user = await createTestUser(t);
    const token = await login(user);

    const result = await getRequest('/api/admin/access', token);

    assert.equal(result.status, 403);
});

// Test 5: Admin access
test('Allow admin access through API', async (t) => {

    const admin = await createTestUser(t, 'admin');
    const token = await login(admin);

    const result = await getRequest('/api/admin/access', token);

    assert.equal(result.status, 200);
});

// Test 6: Expired token
test('Reject expired token through API', async (t) => {

    const user = await createTestUser(t);

    const token = jwt.sign(
        { role: user.role },
        process.env.JWT_SECRET,
        {
            algorithm: 'HS256',
            subject: String(user.user_id),
            issuer: 'shopease',
            audience: 'shopease-api',
            expiresIn: -1
        }
    );

    const result = await getRequest('/api/auth/me', token);

    assert.equal(result.status, 401);
});

// Test 7: Role changed in database
test('Use current database role instead of old token role', async (t) => {

    const admin = await createTestUser(t, 'admin');
    const token = await login(admin);

    await prisma.users.update({
        where: { user_id: admin.user_id },
        data: { role: 'customer' }
    });

    const result = await getRequest('/api/admin/access', token);

    assert.equal(result.status, 403);
});

// Test 8: Deleted user
test('Reject token belonging to deleted user', async (t) => {

    const user = await createTestUser(t);
    const token = await login(user);

    await prisma.users.delete({
        where: { user_id: user.user_id }
    });

    const result = await getRequest('/api/auth/me', token);

    assert.equal(result.status, 401);
});