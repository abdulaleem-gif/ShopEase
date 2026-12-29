const express = require('express');

const { authenticate } = require('../middlewares/authMiddleware');

const { authorizeRoles } = require('../middlewares/roleMiddleware');

const adminController = require('../controllers/adminController');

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

// Create admin account - Admin only
router.post(
    '/accounts',
    authenticate,
    authorizeRoles('admin'),
    adminController.createAdmin
);

module.exports = router;