const reviewService = require('../services/reviewService');

// Get public product reviews and ratings
async function getProductReviews(req, res, next) {
    try {
        const result = await reviewService.getProductReviews(
            req.params.productId
        );

        return res.status(200).json(result);
    } catch (error) {
        if ([400, 404].includes(error.status)) {
            return res.status(error.status).json({
                error: error.message
            });
        }

        next(error);
    }
}

// Submit a customer review
async function createProductReview(req, res, next) {
    try {
        const result = await reviewService.createProductReview(
            req.user.user_id,
            req.params.productId,
            req.body
        );

        return res.status(201).json(result);
    } catch (error) {
        if ([400, 403, 404].includes(error.status)) {
            return res.status(error.status).json({
                error: error.message
            });
        }

        next(error);
    }
}

async function getAdminReviews(req, res, next) {
    try {
        const reviews =
            await reviewService.getAdminReviews(
                req.user.user_id
            );

        return res.status(200).json({
            reviews
        });

    } catch (error) {

        if (error.status === 400) {
            return res.status(400).json({
                error: error.message
            });
        }

        next(error);
    }
}

module.exports = {
    getProductReviews,
    createProductReview,
    getAdminReviews
};