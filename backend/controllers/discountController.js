
const discountService = require('../services/discountService');

async function getActiveDiscounts(req, res, next) {
    try {
        const discounts = await discountService.getActiveDiscounts();
        res.status(200).json(discounts);
    } catch (error) {
        next(error);
    }
}

async function createDiscount(req, res, next) {
    try {
        const discount = await discountService.createDiscount(
            req.body,
            req.user.user_id
        );

        res.status(201).json(discount);
    } catch (error) {
        next(error);
    }
}

async function updateDiscount(req, res, next) {
    try {
        const discount = await discountService.updateDiscount(
            req.params.id,
            req.body,
            req.user.user_id
        );

        res.status(200).json(discount);
    } catch (error) {
        next(error);
    }
}

async function deleteDiscount(req, res, next) {
    try {
        await discountService.deleteDiscount(
            req.params.id,
            req.user.user_id
        );

        res.status(200).json({
            message: 'Discount deleted successfully'
        });
    } catch (error) {
        next(error);
    }
}

async function getAllDiscounts(req, res, next) {
    try {
        const discounts =
            await discountService.getAllDiscounts(
                req.user.user_id
            );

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
