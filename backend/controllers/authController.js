const authService = require('../services/authService');

async function register(req, res, next) {
    try {
        const user = await authService.register(req.body);

        return res.status(201).json({
            message: 'User registered successfully',
            user
        });
    } catch (error) {
        if (error.status === 400 || error.status === 409) {
            return res.status(error.status).json({
                error: error.message
            });
        }

        next(error);
    }
}

module.exports = { register };