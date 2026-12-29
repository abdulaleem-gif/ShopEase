
const { test } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { randomBytes } = require('node:crypto');

const authService = require('../services/authService');
const userRepository = require('../repositories/userRepository');

const password = 'DemoPassword123!';

const validUser = {
    full_name: 'Test Customer',
    email: 'test@example.com',
    password
};

const storedUser = {
    user_id: 1,
    full_name: 'Test Customer',
    email: 'test@example.com',
    password_hash: bcrypt.hashSync(password, 12),
    role: 'customer'
};

function setSecret(t, secret) {
    const original = process.env.JWT_SECRET;

    if (secret === undefined) {
        delete process.env.JWT_SECRET;
    } else {
        process.env.JWT_SECRET = secret;
    }

    t.after(() => {
        if (original === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = original;
        }
    });
}

// Test 1: Full name length limit
test('Reject full name longer than 150 characters', async (t) => {
    const createUser = t.mock.method(
        userRepository,
        'createUser',
        async () => assert.fail('Database should not be called')
    );

    await assert.rejects(
        authService.register({
            ...validUser,
            full_name: 'A'.repeat(151)
        }),
        { message: 'Invalid full name', status: 400 }
    );

    assert.equal(createUser.mock.callCount(), 0);
});

// Test 2: Whitespace-only name
test('Reject whitespace-only full name', async (t) => {
    const createUser = t.mock.method(
        userRepository,
        'createUser',
        async () => assert.fail('Database should not be called')
    );

    await assert.rejects(
        authService.register({
            ...validUser,
            full_name: '   '
        }),
        { message: 'Invalid full name', status: 400 }
    );

    assert.equal(createUser.mock.callCount(), 0);
});

// Test 3: Email length limit
test('Reject registration email longer than 254 characters', async (t) => {
    const createUser = t.mock.method(
        userRepository,
        'createUser',
        async () => assert.fail('Database should not be called')
    );

    await assert.rejects(
        authService.register({
            ...validUser,
            email: 'a'.repeat(255) + '@example.com'
        }),
        { message: 'Invalid email address', status: 400 }
    );

    assert.equal(createUser.mock.callCount(), 0);
});

// Test 4: Password byte limit
test('Reject registration password longer than 72 bytes', async (t) => {
    const createUser = t.mock.method(
        userRepository,
        'createUser',
        async () => assert.fail('Database should not be called')
    );

    await assert.rejects(
        authService.register({
            ...validUser,
            password: 'A'.repeat(73)
        }),
        { status: 400 }
    );

    assert.equal(createUser.mock.callCount(), 0);
});

// Test 5: Unicode password byte limit
test('Reject Unicode password exceeding 72 UTF-8 bytes', async (t) => {
    const createUser = t.mock.method(
        userRepository,
        'createUser',
        async () => assert.fail('Database should not be called')
    );

    await assert.rejects(
        authService.register({
            ...validUser,
            password: '\u{1F600}'.repeat(19)
        }),
        { status: 400 }
    );

    assert.equal(createUser.mock.callCount(), 0);
});

// Test 6: Registration normalization
test('Normalize full name and email during registration', async (t) => {
    const createUser = t.mock.method(
        userRepository,
        'createUser',
        async (data) => {
            assert.equal(data.full_name, 'Test Customer');
            assert.equal(data.email, 'test@example.com');

            return {
                user_id: 1,
                full_name: data.full_name,
                email: data.email,
                role: data.role
            };
        }
    );

    const result = await authService.register({
        ...validUser,
        full_name: '  Test Customer  ',
        email: '  TEST@EXAMPLE.COM  '
    });

    assert.equal(result.email, 'test@example.com');
    assert.equal(result.full_name, 'Test Customer');
    assert.equal(createUser.mock.callCount(), 1);
});

// Test 7: Unexpected registration repository error
test('Propagate unexpected registration repository error', async (t) => {
    const repositoryError = new Error('Repository unavailable');

    t.mock.method(
        userRepository,
        'createUser',
        async () => {
            throw repositoryError;
        }
    );

    await assert.rejects(
        authService.register(validUser),
        (error) => error === repositoryError
    );
});

// Test 8: Login email normalization
test('Normalize email during login', async (t) => {
    setSecret(t, randomBytes(32).toString('hex'));

    const findByEmail = t.mock.method(
        userRepository,
        'findByEmail',
        async (email) => {
            assert.equal(email, 'test@example.com');
            return storedUser;
        }
    );

    const result = await authService.login({
        email: '  TEST@EXAMPLE.COM  ',
        password
    });

    assert.ok(result.token);
    assert.equal(result.user.email, 'test@example.com');
    assert.equal(findByEmail.mock.callCount(), 1);
});

// Test 9: Empty login password
test('Reject empty login password', async (t) => {
    const findByEmail = t.mock.method(
        userRepository,
        'findByEmail',
        async () => assert.fail('Database should not be called')
    );

    await assert.rejects(
        authService.login({
            email: validUser.email,
            password: ''
        }),
        { message: 'Invalid login data', status: 400 }
    );

    assert.equal(findByEmail.mock.callCount(), 0);
});

// Test 10: Login password byte limit
test('Reject login password longer than 72 bytes', async (t) => {
    const findByEmail = t.mock.method(
        userRepository,
        'findByEmail',
        async () => assert.fail('Database should not be called')
    );

    await assert.rejects(
        authService.login({
            email: validUser.email,
            password: 'A'.repeat(73)
        }),
        { message: 'Invalid login data', status: 400 }
    );

    assert.equal(findByEmail.mock.callCount(), 0);
});

// Test 11: Missing JWT secret
test('Reject login when JWT secret is missing', async (t) => {
    setSecret(t, undefined);

    t.mock.method(
        userRepository,
        'findByEmail',
        async () => storedUser
    );

    await assert.rejects(
        authService.login({
            email: validUser.email,
            password
        }),
        { message: 'JWT_SECRET is not configured correctly' }
    );
});

// Test 12: Invalid JWT secret
test('Reject login when JWT secret is invalid', async (t) => {
    setSecret(t, 'invalid-secret');

    t.mock.method(
        userRepository,
        'findByEmail',
        async () => storedUser
    );

    await assert.rejects(
        authService.login({
            email: validUser.email,
            password
        }),
        { message: 'JWT_SECRET is not configured correctly' }
    );
});

// Test 13: Admin role in JWT
test('Preserve admin role in login response and JWT', async (t) => {
    const secret = randomBytes(32).toString('hex');

    setSecret(t, secret);

    const adminUser = {
        ...storedUser,
        user_id: 2,
        role: 'admin'
    };

    t.mock.method(
        userRepository,
        'findByEmail',
        async () => adminUser
    );

    const result = await authService.login({
        email: adminUser.email,
        password
    });

    const decoded = jwt.verify(result.token, secret, {
        algorithms: ['HS256'],
        issuer: 'shopease',
        audience: 'shopease-api'
    });

    assert.equal(result.user.role, 'admin');
    assert.equal(decoded.role, 'admin');
    assert.equal(decoded.sub, '2');
    assert.equal(result.user.password_hash, undefined);
});

// Test 14: Unexpected login repository error
test('Propagate unexpected login repository error', async (t) => {
    const repositoryError = new Error('Repository unavailable');

    t.mock.method(
        userRepository,
        'findByEmail',
        async () => {
            throw repositoryError;
        }
    );

    await assert.rejects(
        authService.login({
            email: validUser.email,
            password
        }),
        (error) => error === repositoryError
    );
});
