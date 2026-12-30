const express = require('express');

const { authenticate } = require('../middlewares/authMiddleware');
const { authorizeRoles } = require('../middlewares/roleMiddleware');
const discountController = require('../controllers/discountController');

const router = express.Router();

// Admin-only discount management
router.use(authenticate, authorizeRoles('admin'));

router.get('/', discountController.getAllDiscounts);
router.post('/', discountController.createDiscount);
router.put('/:id', discountController.updateDiscount);
router.delete('/:id', discountController.deleteDiscount);

module.exports = router;
