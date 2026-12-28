
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const dummyHash = bcrypt.hashSync(
    'NotAnActualAccountPassword', 12
);
const userRepository = require('../repositories/userRepository');

function createError(message, status) {
    const error = new Error(message);
    error.status = status;
    return error;
}

async function createAccount(input, role , saveUser = userRepository.createUser) {
    const full_name =
        typeof input?.full_name === 'string'
            ? input.full_name.trim()
            : '';

    const email =
        typeof input?.email === 'string'
            ? input.email.trim().toLowerCase()
            : '';

    const password = input?.password;

    if (!full_name || full_name.length > 150) {
        throw createError('Invalid full name', 400);
    }

    if (
        email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
        throw createError('Invalid email address', 400);
    }

    if (
        typeof password !== 'string' ||
        [...password].length < 15 ||
        Buffer.byteLength(password, 'utf8') > 72
    ) {
        throw createError(
            'Password must have at least 15 characters and at most 72 bytes',
            400
        );
    }

    const password_hash = await bcrypt.hash(password, 12);
    

    try {
        return await saveUser({
            full_name,
            email,
            password_hash,
            role
});
    } catch (error) {
        if (error.code === 'P2002') {
            throw createError('Email already registered', 409);
        }

        throw error;
    }
}

// Register a regular customer
async function register(input) {
    return createAccount(input, 'customer');
}

// Create an administrator account
async function createAdmin(input) {
    return createAccount(input, 'admin');
}

// Bootstrap the first administrator
async function bootstrapAdmin(input) {
    return createAccount(
        input,
        'admin',
        userRepository.createFirstAdmin
    );
}

async function login(input) {

    const email =
        typeof input?.email === 'string'
            ? input.email.trim().toLowerCase()
            : '';

    const password = input?.password;

    // Validate login data
    if (
        email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        typeof password !== 'string' ||
        !password ||
        Buffer.byteLength(password, 'utf8') > 72
    ) {
        throw createError('Invalid login data', 400);
    }

    // Find the user
    const user = await userRepository.findByEmail(email);

    // Verify the password
    const isPasswordValid = await bcrypt.compare(
        password,
        user?.password_hash || dummyHash
    );

    if (!user || !isPasswordValid) {
        throw createError('Invalid email or password', 401);
    }

    // Read JWT secret
    const secret = process.env.JWT_SECRET;

    if (!secret || !/^[0-9a-f]{64}$/i.test(secret)) {
        throw new Error('JWT_SECRET is not configured correctly');
    }

    // Generate JWT token
    const token = jwt.sign(
        {
            role: user.role
        },
        secret,
        {
            algorithm: 'HS256',
            subject: String(user.user_id),
            issuer: 'shopease',
            audience: 'shopease-api',
            expiresIn: '1h'
        }
    );

    // Return token and safe user data
    return {
        token,
        user: {
            user_id: user.user_id,
            full_name: user.full_name,
            email: user.email,
            role: user.role
        }
    };
}


module.exports = { register, createAdmin, bootstrapAdmin, login };
