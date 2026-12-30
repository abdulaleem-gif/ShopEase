const express = require('express');
const { authenticate } = require('../middlewares/authMiddleware');
const { authorizeRoles } = require('../middlewares/roleMiddleware');
const adminOrderController = require('../controllers/adminOrderController');

const router = express.Router();

router.use(authenticate, authorizeRoles('admin'));

router.get('/', adminOrderController.getAllOrders);
router.get('/:id', adminOrderController.getOrderById);

module.exports = router;