const express = require('express');

const adminOrderController =
    require('../controllers/adminOrderController');

const { authenticate } =
    require('../middlewares/authMiddleware');

const { authorizeRoles } =
    require('../middlewares/roleMiddleware');

const router = express.Router();

router.use(authenticate);
router.use(authorizeRoles('admin'));

router.get('/', adminOrderController.getOrders);

router.get('/:id', adminOrderController.getOrderById);

router.patch('/:id/status', adminOrderController.updateOrderStatus);

module.exports = router;

