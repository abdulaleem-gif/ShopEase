const prisma = require('./prismaClient');

// Find a product
function findProductById(product_id) {
    return prisma.products.findUnique({
        where: { product_id }
    });
}

// Get all public reviews for a product
function findAllByProductId(product_id) {
    return prisma.reviews.findMany({
        where: { product_id },
        select: {
            review_id: true,
            rating: true,
            comment: true,
            review_date: true,
            users: {
                select: {
                    full_name: true
                }
            }
        },
        orderBy: {
            review_date: 'desc'
        }
    });
}

// Calculate average rating and total review count
function getRatingSummary(product_id) {
    return prisma.reviews.aggregate({
        where: { product_id },
        _avg: {
            rating: true
        },
        _count: {
            _all: true
        }
    });
}

// Check whether the customer purchased this product
// Only delivered orders qualify
function findCustomerPurchase(customer_id, product_id) {
    return prisma.order_items.findFirst({
        where: {
            product_id,
            orders: {
                is: {
                    customer_id,
                    order_status: 'delivered'
                }
            }
        },
        select: {
            order_item_id: true,
            orders: {
                select: {
                    order_id: true,
                    order_status: true
                }
            }
        }
    });
}

// Create a review
function createReview(data) {
    return prisma.reviews.create({
        data
    });
}

module.exports = {
    findProductById,
    findAllByProductId,
    getRatingSummary,
    findCustomerPurchase,
    createReview
};