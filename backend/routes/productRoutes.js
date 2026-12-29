const express = require('express');

const { authenticate } = require('../middlewares/authMiddleware');
const { authorizeRoles } = require('../middlewares/roleMiddleware');
const productController = require('../controllers/productController');

const router = express.Router();

// Public routes
router.get('/', productController.getAllProducts);
router.get('/:id', productController.getProductById);

// Admin-only routes
router.post(
    '/',
    authenticate,
    authorizeRoles('admin'),
    productController.createProduct
);

router.put(
    '/:id',
    authenticate,
    authorizeRoles('admin'),
    productController.updateProduct
);

router.delete(
    '/:id',
    authenticate,
    authorizeRoles('admin'),
    productController.deleteProduct
);

module.exports = router;