
const { test } = require('node:test');
const assert = require('node:assert/strict');

// Mock Prisma Client before loading the repository
const prismaPath = require.resolve(
    '../repositories/prismaClient'
);

const prisma = {
    users: {
        create: async () => {
            throw new Error('Unexpected create call');
        },
        findUnique: async () => {
            throw new Error('Unexpected findUnique call');
        }
    }
};

const originalModule = require.cache[prismaPath];

require.cache[prismaPath] = {
    id: prismaPath,
    filename: prismaPath,
    loaded: true,
    exports: prisma
};

const userRepository = require(
    '../repositories/userRepository'
);

// Restore original module cache
if (originalModule) {
    require.cache[prismaPath] = originalModule;
} else {
    delete require.cache[prismaPath];
}

const userData = {
    full_name: 'Test Customer',
    email: 'test@example.com',
    password_hash: 'mock-password-hash',
    role: 'customer'
};

const createdUser = {
    user_id: 1,
    full_name: userData.full_name,
    email: userData.email,
    role: userData.role,
    created_at: new Date('2026-01-01')
};

// Test 1: Create user successfully
test('Repository creates a user successfully', async (t) => {
    const create = t.mock.method(
        prisma.users,
        'create',
        async () => createdUser
    );

    const result = await userRepository.createUser(userData);

    assert.deepEqual(result, createdUser);
    assert.equal(create.mock.callCount(), 1);

    assert.deepEqual(
        create.mock.calls[0].arguments[0],
        {
            data: userData,
            select: {
                user_id: true,
                full_name: true,
                email: true,
                role: true,
                created_at: true
            }
        }
    );
});

// Test 2: Password hash protection
test('Repository excludes password hash from create user selection', async (t) => {
    const create = t.mock.method(
        prisma.users,
        'create',
        async () => createdUser
    );

    const result = await userRepository.createUser(userData);

    const query = create.mock.calls[0].arguments[0];

    assert.equal(query.select.password_hash, undefined);
    assert.equal(result.password_hash, undefined);
});

// Test 3: Find user by email
test('Repository finds a user by email', async (t) => {
    const storedUser = {
        user_id: 1,
        full_name: userData.full_name,
        email: userData.email,
        password_hash: userData.password_hash,
        role: userData.role
    };

    const findUnique = t.mock.method(
        prisma.users,
        'findUnique',
        async () => storedUser
    );

    const result = await userRepository.findByEmail(
        userData.email
    );

    assert.deepEqual(result, storedUser);
    assert.equal(findUnique.mock.callCount(), 1);

    assert.deepEqual(
        findUnique.mock.calls[0].arguments[0],
        {
            where: {
                email: userData.email
            },
            select: {
                user_id: true,
                full_name: true,
                email: true,
                password_hash: true,
                role: true
            }
        }
    );
});

// Test 4: User not found
test('Repository returns null when user does not exist', async (t) => {
    const findUnique = t.mock.method(
        prisma.users,
        'findUnique',
        async () => null
    );

    const result = await userRepository.findByEmail(
        'missing@example.com'
    );

    assert.equal(result, null);
    assert.equal(findUnique.mock.callCount(), 1);
});

// Test 5: Create user database error
test('Repository propagates create user database errors', async (t) => {
    const databaseError = new Error('Database unavailable');

    const create = t.mock.method(
        prisma.users,
        'create',
        async () => {
            throw databaseError;
        }
    );

    await assert.rejects(
        userRepository.createUser(userData),
        (error) => error === databaseError
    );

    assert.equal(create.mock.callCount(), 1);
});

// Test 6: Find user database error
test('Repository propagates find user database errors', async (t) => {
    const databaseError = new Error('Database unavailable');

    const findUnique = t.mock.method(
        prisma.users,
        'findUnique',
        async () => {
            throw databaseError;
        }
    );

    await assert.rejects(
        userRepository.findByEmail(userData.email),
        (error) => error === databaseError
    );

    assert.equal(findUnique.mock.callCount(), 1);
});
