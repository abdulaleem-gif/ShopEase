
const { test } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');

const authService = require('../services/authService');
const userRepository = require('../repositories/userRepository');

const validUser = {
    full_name: 'Test Customer',
    email: 'test@example.com',
    password: 'DemoPassword123!'
};

// Test 1: Successful registration
test('Register a valid user', async (t) => {

    const createUser = t.mock.method(
        userRepository,
        'createUser',
        async (data) => {
            assert.equal(data.full_name, validUser.full_name);
            assert.equal(data.email, validUser.email);
            assert.equal(data.role, 'customer');

            assert.notEqual(
                data.password_hash,
                validUser.password
            );

            assert.equal(
                await bcrypt.compare(
                    validUser.password,
                    data.password_hash
                ),
                true
            );

            return {
                user_id: 1,
                full_name: data.full_name,
                email: data.email,
                role: data.role
            };
        }
    );

    const user = await authService.register({
        ...validUser,
        role: 'admin'
    });

    assert.equal(user.email, validUser.email);
    assert.equal(user.role, 'customer');
    assert.equal(user.password_hash, undefined);
    assert.equal(createUser.mock.callCount(), 1);
});

// Test 2: Invalid full name
test('Reject empty full name', async (t) => {

    const createUser = t.mock.method(
        userRepository,
        'createUser',
        async () => {
            assert.fail('Database should not be called');
        }
    );

    await assert.rejects(
        authService.register({
            ...validUser,
            full_name: ''
        }),
        { message: 'Invalid full name', status: 400 }
    );

    assert.equal(createUser.mock.callCount(), 0);
});

// Test 3: Invalid email
test('Reject invalid email', async (t) => {

    const createUser = t.mock.method(
        userRepository,
        'createUser',
        async () => {
            assert.fail('Database should not be called');
        }
    );

    await assert.rejects(
        authService.register({
            ...validUser,
            email: 'invalid-email'
        }),
        { message: 'Invalid email address', status: 400 }
    );

    assert.equal(createUser.mock.callCount(), 0);
});

// Test 4: Short password
test('Reject short password', async (t) => {

    const createUser = t.mock.method(
        userRepository,
        'createUser',
        async () => {
            assert.fail('Database should not be called');
        }
    );

    await assert.rejects(
        authService.register({
            ...validUser,
            password: '123'
        }),
        { status: 400 }
    );

    assert.equal(createUser.mock.callCount(), 0);
});

// Test 5: Duplicate email
test('Reject duplicate email', async (t) => {

    t.mock.method(
        userRepository,
        'createUser',
        async () => {
            const error = new Error('Duplicate email');
            error.code = 'P2002';
            throw error;
        }
    );

    await assert.rejects(
        authService.register(validUser),
        { message: 'Email already registered', status: 409 }
    );
});
