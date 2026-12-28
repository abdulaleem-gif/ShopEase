const jwt = require('jsonwebtoken');
const userRepository = require('../repositories/userRepository');

async function authenticate(req, res, next) {

    const authorization = req.get('Authorization') || '';

    const match = authorization.match(/^Bearer\s+(\S+)$/i);

    // Check if token exists
    if (!match) {
        return res.status(401).json({
            error: 'Authentication required'
        });
    }

    const token = match[1];
    const secret = process.env.JWT_SECRET;

    // Validate server configuration
    if (!secret || !/^[0-9a-f]{64}$/i.test(secret)) {
        return next(new Error('Invalid JWT configuration'));
    }

    let payload;

    // Verify JWT
    try {
        payload = jwt.verify(token, secret, {
            algorithms: ['HS256'],
            issuer: 'shopease',
            audience: 'shopease-api'
        });
    } catch (error) {
        return res.status(401).json({
            error: 'Invalid or expired token'
        });
    }

    // Validate token payload
    const user_id = Number(payload.sub);

    if (
        typeof payload.sub !== 'string' ||
        !/^[1-9]\d*$/.test(payload.sub) ||
        !Number.isInteger(user_id) ||
        user_id > 2147483647 ||
        !Number.isInteger(payload.exp)
    ) {
        return res.status(401).json({
            error: 'Invalid token'
        });
    }

    // Retrieve current user from database
    try {
        const user = await userRepository.findById(user_id);

        if (!user || !['customer', 'admin'].includes(user.role)) {
            return res.status(401).json({
                error: 'Invalid user'
            });
        }

        req.user = user;

        next();

    } catch (error) {
        next(error);
    }
}

module.exports = { authenticate };