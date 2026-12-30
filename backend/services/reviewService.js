const reviewRepository = require('../repositories/reviewRepository');

function createError(message, status) {
    const error = new Error(message);
    error.status = status;
    return error;
}

// Validate IDs
function validateId(value, message) {
    if (
        (typeof value !== 'number' &&
         typeof value !== 'string') ||
        !/^[1-9]\d*$/.test(String(value))
    ) {
        throw createError(message, 400);
    }

    const id = Number(value);

    if (!Number.isSafeInteger(id) || id > 2147483647) {
        throw createError(message, 400);
    }

    return id;
}

// Get public product reviews and rating summary
async function getProductReviews(id) {
    const product_id = validateId(id, 'Invalid product ID');

    const product = await reviewRepository.findProductById(product_id);

    if (!product || !product.is_active) {
        throw createError('Product not found', 404);
    }

    const [reviews, summary] = await Promise.all([
        reviewRepository.findAllByProductId(product_id),
        reviewRepository.getRatingSummary(product_id)
    ]);

    return {
        product_id,
        product_name: product.product_name,
        average_rating: Number(
            (summary._avg.rating || 0).toFixed(1)
        ),
        total_reviews: summary._count._all,
        reviews: reviews.map((review) => ({
            review_id: review.review_id,
            customer_name: review.users.full_name,
            rating: review.rating,
            comment: review.comment,
            review_date: review.review_date
        }))
    };
}

// Submit a review
async function createProductReview(customerId, productId, reviewData) {
    const customer_id = validateId(customerId, 'Invalid customer ID');
    const product_id = validateId(productId, 'Invalid product ID');

    if (!reviewData || typeof reviewData !== 'object') {
        throw createError('Invalid review data', 400);
    }

    const { rating, comment } = reviewData;

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        throw createError('Rating must be an integer between 1 and 5', 400);
    }

    if (comment !== undefined && comment !== null &&
        typeof comment !== 'string') {
        throw createError('Comment must be a string', 400);
    }

    const product = await reviewRepository.findProductById(product_id);

    if (!product || !product.is_active) {
        throw createError('Product not found', 404);
    }

    const purchase = await reviewRepository.findCustomerPurchase(
        customer_id,
        product_id
    );

    if (!purchase) {
        throw createError(
            'You can only review products from delivered orders',
            403
        );
    }

    return reviewRepository.createReview({
        customer_id,
        product_id,
        rating,
        comment: comment == null ? null : comment.trim() || null
    });
}

async function getAdminReviews(adminId) {

    const admin_id = validateId(
        adminId,
        'Invalid admin ID'
    );

    return reviewRepository.findByAdminId(admin_id);
}

module.exports = {
    getProductReviews,
    createProductReview,
    getAdminReviews
};