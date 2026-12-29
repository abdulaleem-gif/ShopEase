const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');

const authService = require('../services/authService');
const userRepository = require('../repositories/userRepository');

// Shared test data
function createTestInput() {
    return {
        full_name: 'Test Admin',
        email: 'admin@example.com',
        password: 'AdminTestPassword123!'
    };
}

// Mock repository methods
function mockRepository(t) {
    const mockCreate = async (data) => ({
        user_id: 1,
        full_name: data.full_name,
        email: data.email,
        role: data.role
    });

    const createUser = t.mock.method(
        userRepository,
        'createUser',
        mockCreate
    );

    const createFirstAdmin = t.mock.method(
        userRepository,
        'createFirstAdmin',
        mockCreate
    );

    return { createUser, createFirstAdmin };
}

// Test 1
test('Create a valid admin account', async (t) => {
    const { createUser } = mockRepository(t);

    const input = createTestInput();
    const result = await authService.createAdmin(input);

    assert.equal(result.role, 'admin');
    assert.equal(result.email, input.email);
    assert.equal(createUser.mock.callCount(), 1);
});

// Test 2
test('Hash admin password before saving', async (t) => {
    const { createUser } = mockRepository(t);

    const input = createTestInput();

    await authService.createAdmin(input);

    const savedData = createUser.mock.calls[0].arguments[0];

    assert.notEqual(savedData.password_hash, input.password);
    assert.equal('password' in savedData, false);

    const valid = await bcrypt.compare(
        input.password,
        savedData.password_hash
    );

    assert.equal(valid, true);
});

// Test 3
test('Reject empty admin name', async (t) => {
    const { createUser } = mockRepository(t);

    const input = createTestInput();
    input.full_name = '   ';

    await assert.rejects(
        authService.createAdmin(input),
        { status: 400 }
    );

    assert.equal(createUser.mock.callCount(), 0);
});

// Test 4
test('Reject invalid admin email', async (t) => {
    const { createUser } = mockRepository(t);

    const input = createTestInput();
    input.email = 'invalid-email';

    await assert.rejects(
        authService.createAdmin(input),
        { status: 400 }
    );

    assert.equal(createUser.mock.callCount(), 0);
});

// Test 5
test('Reject short admin password', async (t) => {
    const { createUser } = mockRepository(t);

    const input = createTestInput();
    input.password = '123';

    await assert.rejects(
        authService.createAdmin(input),
        { status: 400 }
    );

    assert.equal(createUser.mock.callCount(), 0);
});

// Test 6
test('Reject duplicate admin email', async (t) => {
    const { createUser } = mockRepository(t);

    createUser.mock.mockImplementation(async () => {
        const error = new Error('Duplicate email');
        error.code = 'P2002';
        throw error;
    });

    await assert.rejects(
        authService.createAdmin(createTestInput()),
        {
            status: 409,
            message: 'Email already registered'
        }
    );
});

// Test 7
test('Prevent role escalation through registration', async (t) => {
    const { createUser } = mockRepository(t);

    const input = createTestInput();
    input.role = 'admin';

    const result = await authService.register(input);

    assert.equal(result.role, 'customer');

    const savedData = createUser.mock.calls[0].arguments[0];

    assert.equal(savedData.role, 'customer');
});

// Test 8
test('Bootstrap first admin using correct repository', async (t) => {
    const { createUser, createFirstAdmin } = mockRepository(t);

    const result = await authService.bootstrapAdmin(
        createTestInput()
    );

    assert.equal(result.role, 'admin');
    assert.equal(createFirstAdmin.mock.callCount(), 1);
    assert.equal(createUser.mock.callCount(), 0);
});

// Test 9
test('Propagate existing admin bootstrap error', async (t) => {
    const { createFirstAdmin } = mockRepository(t);

    createFirstAdmin.mock.mockImplementation(async () => {
        const error = new Error('An admin already exists');
        error.status = 409;
        throw error;
    });

    await assert.rejects(
        authService.bootstrapAdmin(createTestInput()),
        {
            status: 409,
            message: 'An admin already exists'
        }
    );
});