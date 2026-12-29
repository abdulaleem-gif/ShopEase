
const express = require('express');

const { authenticate } = require('../middlewares/authMiddleware');
const { authorizeRoles } = require('../middlewares/roleMiddleware');
const cartController = require('../controllers/cartController');

const router = express.Router();

// All cart routes require customer authentication
router.use(authenticate, authorizeRoles('customer'));

// View cart
router.get('/', cartController.getCart);

// Add product to cart
router.post('/items', cartController.addItem);

// Update product quantity
router.patch('/items/:productId', cartController.updateItemQuantity);

// Remove product from cart
router.delete('/items/:productId', cartController.removeItem);

// Clear entire cart
router.delete('/', cartController.clearCart);

module.exports = router;
