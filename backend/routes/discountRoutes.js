const express = require('express');
const discountController = require('../controllers/discountController');

const router = express.Router();

// Public: Get active discounts
router.get('/', discountController.getActiveDiscounts);

module.exports = router;
