const express = require('express');
const categoryController = require('../controllers/categoryController');
const { authenticate } = require('../middlewares/authMiddleware');
const { authorizeRoles } = require('../middlewares/roleMiddleware');

const router = express.Router();

// Public routes
router.get('/', categoryController.getAll);
router.get('/:id', categoryController.getById);

// Admin-only routes
router.post(
    '/',
    authenticate,
    authorizeRoles('admin'),
    categoryController.create
);

router.put(
    '/:id',
    authenticate,
    authorizeRoles('admin'),
    categoryController.update
);

router.delete(
    '/:id',
    authenticate,
    authorizeRoles('admin'),
    categoryController.remove
);

module.exports = router;