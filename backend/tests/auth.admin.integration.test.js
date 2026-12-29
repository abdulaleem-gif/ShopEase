const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const bcrypt = require('bcryptjs');

// Protect the development database
if (
    !process.env.DATABASE_URL ||
    new URL(process.env.DATABASE_URL).pathname !== '/shopease_test'
) {
    throw new Error('Only the test database is allowed');
}

const { createServer } = require('../server');
const prisma = require('../repositories/prismaClient');
const authService = require('../services/authService');

let server;
let baseURL;
let adminToken;
let customerToken;

const password = 'AdminIntegrationTest123!';
const createdEmails = [];

// Generate unique test data
function createTestData() {
    const email = `${randomUUID()}@example.com`;

    createdEmails.push(email);

    return {
        full_name: 'Integration Test User',
        email,
        password
    };
}

// Send POST requests
async function sendPost(path, data, token) {
    const headers = {
        'Content-Type': 'application/json'
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    return fetch(`${baseURL}${path}`, {
        method: 'POST',
        headers,
        body: JSON.stringify(data)
    });
}

// Create temporary users and login
async function createUserAndLogin(role) {
    const data = createTestData();

    await prisma.users.create({
        data: {
            full_name: data.full_name,
            email: data.email,
            password_hash: await bcrypt.hash(password, 12),
            role
        }
    });

    const response = await sendPost('/api/auth/login', {
        email: data.email,
        password
    });

    assert.equal(response.status, 200);

    const result = await response.json();

    assert.ok(result.token);

    return result.token;
}

// Start test server
before(async () => {
    await prisma.$connect();

    server = createServer();

    await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
    });

    baseURL = `http://127.0.0.1:${server.address().port}`;

    adminToken = await createUserAndLogin('admin');
    customerToken = await createUserAndLogin('customer');
});

// Clean up temporary data
after(async () => {
    try {
        if (server?.listening) {
            await new Promise(resolve => server.close(resolve));
        }

        await prisma.users.deleteMany({
            where: {
                email: { in: createdEmails }
            }
        });
    } finally {
        await prisma.$disconnect();
    }
});

// Test 1: Successful admin creation
test('Admin can create another admin through API', async () => {
    const data = createTestData();

    const response = await sendPost(
        '/api/admin/accounts',
        data,
        adminToken
    );

    assert.equal(response.status, 201);

    const body = await response.json();

    assert.equal(body.user.role, 'admin');
    assert.equal(body.user.email, data.email);
    assert.equal('password_hash' in body.user, false);
    assert.equal('password' in body.user, false);

    const savedUser = await prisma.users.findUnique({
        where: { email: data.email }
    });

    assert.ok(savedUser);
    assert.equal(savedUser.role, 'admin');

    const validPassword = await bcrypt.compare(
        data.password,
        savedUser.password_hash
    );

    assert.equal(validPassword, true);
});

// Test 2: Missing authentication
test('Reject admin creation without token', async () => {
    const data = createTestData();

    const response = await sendPost(
        '/api/admin/accounts',
        data
    );

    assert.equal(response.status, 401);

    const savedUser = await prisma.users.findUnique({
        where: { email: data.email }
    });

    assert.equal(savedUser, null);
});

// Test 3: Customer access denied
test('Customer cannot create an admin account', async () => {
    const data = createTestData();

    const response = await sendPost(
        '/api/admin/accounts',
        data,
        customerToken
    );

    assert.equal(response.status, 403);

    const savedUser = await prisma.users.findUnique({
        where: { email: data.email }
    });

    assert.equal(savedUser, null);
});

// Test 4: Duplicate email
test('Reject duplicate admin email through API', async () => {
    const data = createTestData();

    const first = await sendPost(
        '/api/admin/accounts',
        data,
        adminToken
    );

    assert.equal(first.status, 201);

    const second = await sendPost(
        '/api/admin/accounts',
        data,
        adminToken
    );

    assert.equal(second.status, 409);

    const count = await prisma.users.count({
        where: { email: data.email }
    });

    assert.equal(count, 1);
});

// Test 5: Invalid email
test('Reject invalid admin email through API', async () => {
    const data = createTestData();

    data.email = `invalid-${randomUUID()}`;
    createdEmails.push(data.email);

    const response = await sendPost(
        '/api/admin/accounts',
        data,
        adminToken
    );

    assert.equal(response.status, 400);
});

// Test 6: Short password
test('Reject short admin password through API', async () => {
    const data = createTestData();

    data.password = '123';

    const response = await sendPost(
        '/api/admin/accounts',
        data,
        adminToken
    );

    assert.equal(response.status, 400);
});

// Test 7: Prevent privilege escalation
test('Public registration cannot create admin', async () => {
    const data = createTestData();

    data.role = 'admin';

    const response = await sendPost(
        '/api/auth/register',
        data
    );

    assert.equal(response.status, 201);

    const body = await response.json();

    assert.equal(body.user.role, 'customer');

    const savedUser = await prisma.users.findUnique({
        where: { email: data.email }
    });

    assert.equal(savedUser.role, 'customer');
});

// Test 8: Prevent repeated bootstrap
test('Reject bootstrap when admin already exists', async () => {
    const data = createTestData();

    await assert.rejects(
        authService.bootstrapAdmin(data),
        {
            status: 409,
            message: 'An admin already exists'
        }
    );

    const savedUser = await prisma.users.findUnique({
        where: { email: data.email }
    });

    assert.equal(savedUser, null);
});