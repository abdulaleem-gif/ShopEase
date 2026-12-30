
const { test } = require('node:test');
const assert = require('node:assert/strict');

const reviewService = require('../services/reviewService');
const reviewRepository = require('../repositories/reviewRepository');

// Test 1: Get product reviews and rating summary
test('Get product reviews and rating summary', async (t) => {
    t.mock.method(
        reviewRepository,
        'findProductById',
        async () => ({
            product_id: 1,
            product_name: 'Laptop',
            is_active: true
        })
    );

    t.mock.method(
        reviewRepository,
        'findAllByProductId',
        async () => [
            {
                review_id: 1,
                rating: 5,
                comment: 'Excellent product',
                review_date: new Date('2026-12-20'),
                users: {
                    full_name: 'John'
                }
            }
        ]
    );

    t.mock.method(
        reviewRepository,
        'getRatingSummary',
        async () => ({
            _avg: { rating: 5 },
            _count: { _all: 1 }
        })
    );

    const result = await reviewService.getProductReviews(1);

    assert.equal(result.product_id, 1);
    assert.equal(result.product_name, 'Laptop');
    assert.equal(result.average_rating, 5);
    assert.equal(result.total_reviews, 1);
    assert.equal(result.reviews[0].customer_name, 'John');
    assert.equal(result.reviews[0].rating, 5);
});

// Test 2: Return zero rating for a product without reviews
test('Return zero rating when product has no reviews', async (t) => {
    t.mock.method(
        reviewRepository,
        'findProductById',
        async () => ({
            product_id: 1,
            product_name: 'Laptop',
            is_active: true
        })
    );

    t.mock.method(
        reviewRepository,
        'findAllByProductId',
        async () => []
    );

    t.mock.method(
        reviewRepository,
        'getRatingSummary',
        async () => ({
            _avg: { rating: null },
            _count: { _all: 0 }
        })
    );

    const result = await reviewService.getProductReviews(1);

    assert.equal(result.average_rating, 0);
    assert.equal(result.total_reviews, 0);
    assert.deepEqual(result.reviews, []);
});

// Test 3: Reject invalid product ID
test('Reject invalid product ID', async (t) => {
    const findProductById = t.mock.method(
        reviewRepository,
        'findProductById',
        async () => null
    );

    await assert.rejects(
        reviewService.getProductReviews('abc'),
        { message: 'Invalid product ID', status: 400 }
    );

    assert.equal(findProductById.mock.callCount(), 0);
});

// Test 4: Reject missing product
test('Reject missing product', async (t) => {
    t.mock.method(
        reviewRepository,
        'findProductById',
        async () => null
    );

    await assert.rejects(
        reviewService.getProductReviews(99),
        { message: 'Product not found', status: 404 }
    );
});

// Test 5: Reject inactive product
test('Reject inactive product', async (t) => {
    t.mock.method(
        reviewRepository,
        'findProductById',
        async () => ({
            product_id: 1,
            product_name: 'Laptop',
            is_active: false
        })
    );

    await assert.rejects(
        reviewService.getProductReviews(1),
        { message: 'Product not found', status: 404 }
    );
});

// Test 6: Submit a review for a purchased product
test('Submit review for a product in a delivered order', async (t) => {
    t.mock.method(
        reviewRepository,
        'findProductById',
        async () => ({
            product_id: 1,
            product_name: 'Laptop',
            is_active: true
        })
    );

    t.mock.method(
        reviewRepository,
        'findCustomerPurchase',
        async () => ({
            order_item_id: 1,
            orders: {
                order_id: 10,
                order_status: 'delivered'
            }
        })
    );

    const createReview = t.mock.method(
        reviewRepository,
        'createReview',
        async (data) => ({
            review_id: 1,
            ...data
        })
    );

    const result = await reviewService.createProductReview(
        7,
        1,
        { rating: 5, comment: 'Excellent product' }
    );

    assert.equal(result.review_id, 1);
    assert.equal(result.customer_id, 7);
    assert.equal(result.product_id, 1);
    assert.equal(result.rating, 5);

    assert.equal(createReview.mock.callCount(), 1);
});

// Test 7: Reject review when customer has no delivered purchase
test('Reject review without a delivered purchase', async (t) => {
    t.mock.method(
        reviewRepository,
        'findProductById',
        async () => ({
            product_id: 1,
            product_name: 'Laptop',
            is_active: true
        })
    );

    t.mock.method(
        reviewRepository,
        'findCustomerPurchase',
        async () => null
    );

    const createReview = t.mock.method(
        reviewRepository,
        'createReview',
        async () => ({})
    );

    await assert.rejects(
        reviewService.createProductReview(
            7,
            1,
            { rating: 5, comment: 'Excellent' }
        ),
        {
            message: 'You can only review products from delivered orders',
            status: 403
        }
    );

    assert.equal(createReview.mock.callCount(), 0);
});

// Test 8: Reject rating outside 1-5
test('Reject invalid review rating', async () => {
    await assert.rejects(
        reviewService.createProductReview(
            7,
            1,
            { rating: 6, comment: 'Excellent' }
        ),
        {
            message: 'Rating must be an integer between 1 and 5',
            status: 400
        }
    );
});

// Test 9: Reject review for missing product
test('Reject review for missing product', async (t) => {
    t.mock.method(
        reviewRepository,
        'findProductById',
        async () => null
    );

    await assert.rejects(
        reviewService.createProductReview(
            7,
            99,
            { rating: 5 }
        ),
        {
            message: 'Product not found',
            status: 404
        }
    );
});

