const express = require('express');

const { authenticate } = require('../middlewares/authMiddleware');

const { authorizeRoles } = require('../middlewares/roleMiddleware');

const router = express.Router();

router.get(
    '/access',
    authenticate,
    authorizeRoles('admin'),
    (req, res) => {
        return res.status(200).json({
            message: 'Admin access granted'
        });
    }
);

module.exports = router;