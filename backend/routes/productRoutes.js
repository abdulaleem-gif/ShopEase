const express = require('express');

const { authenticate } = require('../middlewares/authMiddleware');
const { authorizeRoles } = require('../middlewares/roleMiddleware');

const productController = require('../controllers/productController');
const reviewController = require('../controllers/reviewController');

const router = express.Router();

// Public product routes
router.get('/', productController.getAllProducts);
router.get('/:id', productController.getProductById);

// Public product reviews and ratings
router.get('/:productId/reviews', reviewController.getProductReviews);

// Customer-only review submission
router.post(
    '/:productId/reviews',
    authenticate,
    authorizeRoles('customer'),
    reviewController.createProductReview
);

// Admin-only product routes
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