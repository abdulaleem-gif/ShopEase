const discountService = require('../services/discountService');

// Public: Get active discounts
async function getActiveDiscounts(req, res, next) {
    try {
        const discounts = await discountService.getActiveDiscounts();

        res.status(200).json(discounts);
    } catch (error) {
        next(error);
    }
}

// Admin: Create discount
async function createDiscount(req, res, next) {
    try {
        const discount = await discountService.createDiscount(req.body);

        res.status(201).json(discount);
    } catch (error) {
        next(error);
    }
}

// Admin: Update discount
async function updateDiscount(req, res, next) {
    try {
        const discount = await discountService.updateDiscount(
            req.params.id,
            req.body
        );

        res.status(200).json(discount);
    } catch (error) {
        next(error);
    }
}

// Admin: Delete discount
async function deleteDiscount(req, res, next) {
    try {
        await discountService.deleteDiscount(req.params.id);

        res.status(200).json({
            message: 'Discount deleted successfully'
        });
    } catch (error) {
        next(error);
    }
}

async function getAllDiscounts(req, res, next) {
    try {
        const discounts = await discountService.getAllDiscounts();
        res.status(200).json(discounts);
    } catch (error) {
        next(error);
    }
}
module.exports = {
    getAllDiscounts,
    getActiveDiscounts,
    createDiscount,
    updateDiscount,
    deleteDiscount
};
