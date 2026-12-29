const authService = require('../services/authService');

// Create a new administrator account
async function createAdmin(req, res, next) {
    try {
        const user = await authService.createAdmin(req.body);

        return res.status(201).json({
            message: 'Admin account created successfully',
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

module.exports = { createAdmin };