
const { test } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { randomBytes } = require('node:crypto');

const authService = require('../services/authService');
const userRepository = require('../repositories/userRepository');

const password = 'DemoPassword123!';

const testUser = {
    user_id: 1,
    full_name: 'Test Customer',
    email: 'test@example.com',
    password_hash: bcrypt.hashSync(password, 12),
    role: 'customer'
};

// Test 1: Successful login
test('Login with valid credentials', async (t) => {

    const originalSecret = process.env.JWT_SECRET;
    const testSecret = randomBytes(32).toString('hex');

    process.env.JWT_SECRET = testSecret;

    t.after(() => {
        if (originalSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalSecret;
        }
    });

    t.mock.method(
        userRepository,
        'findByEmail',
        async () => testUser
    );

    const result = await authService.login({
        email: testUser.email,
        password
    });

    assert.ok(result.token);
    assert.equal(result.user.email, testUser.email);
    assert.equal(result.user.password_hash, undefined);

    const decoded = jwt.verify(result.token, testSecret, {
        algorithms: ['HS256'],
        issuer: 'shopease',
        audience: 'shopease-api'
    });

    assert.equal(decoded.sub, '1');
    assert.equal(decoded.role, 'customer');
    assert.equal(decoded.exp - decoded.iat, 3600);
});

// Test 2: Incorrect password
test('Reject incorrect password', async (t) => {

    t.mock.method(
        userRepository,
        'findByEmail',
        async () => testUser
    );

    await assert.rejects(
        authService.login({
            email: testUser.email,
            password: 'WrongPassword123!'
        }),
        {
            message: 'Invalid email or password',
            status: 401
        }
    );
});

// Test 3: Unknown email
test('Reject unregistered email', async (t) => {

    t.mock.method(
        userRepository,
        'findByEmail',
        async () => null
    );

    await assert.rejects(
        authService.login({
            email: 'unknown@example.com',
            password
        }),
        {
            message: 'Invalid email or password',
            status: 401
        }
    );
});

// Test 4: Invalid login data
test('Reject invalid login input', async (t) => {

    const findByEmail = t.mock.method(
        userRepository,
        'findByEmail',
        async () => {
            assert.fail('Database should not be called');
        }
    );

    await assert.rejects(
        authService.login({
            email: 'invalid-email',
            password
        }),
        {
            message: 'Invalid login data',
            status: 400
        }
    );

    assert.equal(findByEmail.mock.callCount(), 0);
});
