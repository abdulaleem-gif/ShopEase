const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { randomBytes } = require('node:crypto');

const { authenticate } = require('../middlewares/authMiddleware');
const { authorizeRoles } = require('../middlewares/roleMiddleware');
const userRepository = require('../repositories/userRepository');

const originalSecret = process.env.JWT_SECRET;
const testSecret = randomBytes(32).toString('hex');

before(() => {
    process.env.JWT_SECRET = testSecret;
});

after(() => {
    if (originalSecret === undefined) {
        delete process.env.JWT_SECRET;
    } else {
        process.env.JWT_SECRET = originalSecret;
    }
});

// Create a test token
function createToken(expiresIn = '1h') {
    return jwt.sign(
        { role: 'admin' },
        testSecret,
        {
            algorithm: 'HS256',
            subject: '1',
            issuer: 'shopease',
            audience: 'shopease-api',
            expiresIn
        }
    );
}

// Mock Request
function createRequest(token) {
    return {
        get() {
            return token ? `Bearer ${token}` : undefined;
        }
    };
}

// Mock Response
function createResponse() {
    return {
        statusCode: null,
        body: null,

        status(code) {
            this.statusCode = code;
            return this;
        },

        json(data) {
            this.body = data;
            return this;
        }
    };
}

// Test 1
test('Authenticate valid token using current database role', async (t) => {

    const user = {
        user_id: 1,
        email: 'test@example.com',
        role: 'customer'
    };

    t.mock.method(userRepository, 'findById', async () => user);

    const req = createRequest(createToken());
    const res = createResponse();

    let nextCalled = false;

    await authenticate(req, res, () => {
        nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.equal(req.user.role, 'customer');
});

// Test 2
test('Reject missing token', async () => {

    const req = createRequest();
    const res = createResponse();

    await authenticate(req, res, () => {
        assert.fail('Access should be denied');
    });

    assert.equal(res.statusCode, 401);
});

// Test 3
test('Reject invalid token', async () => {

    const req = createRequest('invalid-token');
    const res = createResponse();

    await authenticate(req, res, () => {
        assert.fail('Access should be denied');
    });

    assert.equal(res.statusCode, 401);
});

// Test 4
test('Reject expired token', async () => {

    const req = createRequest(createToken(-1));
    const res = createResponse();

    await authenticate(req, res, () => {
        assert.fail('Access should be denied');
    });

    assert.equal(res.statusCode, 401);
});

// Test 5
test('Reject deleted user', async (t) => {

    t.mock.method(userRepository, 'findById', async () => null);

    const req = createRequest(createToken());
    const res = createResponse();

    await authenticate(req, res, () => {
        assert.fail('Access should be denied');
    });

    assert.equal(res.statusCode, 401);
});

// Test 6
test('Allow admin access', () => {

    const req = { user: { role: 'admin' } };
    const res = createResponse();

    let nextCalled = false;

    authorizeRoles('admin')(req, res, () => {
        nextCalled = true;
    });

    assert.equal(nextCalled, true);
});

// Test 7
test('Reject customer access to admin route', () => {

    const req = { user: { role: 'customer' } };
    const res = createResponse();

    authorizeRoles('admin')(req, res, () => {
        assert.fail('Access should be denied');
    });

    assert.equal(res.statusCode, 403);
});

// Test 8
test('Allow customer access to customer route', () => {

    const req = { user: { role: 'customer' } };
    const res = createResponse();

    let nextCalled = false;

    authorizeRoles('customer')(req, res, () => {
        nextCalled = true;
    });

    assert.equal(nextCalled, true);
});

// Test 9
test('Reject unauthenticated user', () => {

    const req = {};
    const res = createResponse();

    authorizeRoles('admin')(req, res, () => {
        assert.fail('Access should be denied');
    });

    assert.equal(res.statusCode, 401);
});