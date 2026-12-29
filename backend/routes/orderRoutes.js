const express = require('express');

const orderController = require('../controllers/orderController');

const { authenticate } = require('../middlewares/authMiddleware');

const { authorizeRoles } = require('../middlewares/roleMiddleware');

const router = express.Router();

router.use(authenticate);
router.use(authorizeRoles('customer'));

// Get customer orders
router.get('/', orderController.getOrders);

// Get specific order
router.get('/:id', orderController.getOrderById);

// Create order from customer cart
router.post('/', orderController.createOrder);

module.exports = router;
