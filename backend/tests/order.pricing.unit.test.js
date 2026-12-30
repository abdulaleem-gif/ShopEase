const { test } = require('node:test');
const assert = require('node:assert/strict');

const {
    calculateUnitPrice,
    calculateOrder
} = require('../services/orderPricing');

test('Calculate price without discount', () => {

    const product = {
        price: '50.00',
        discounts: []
    };

    assert.equal(
        calculateUnitPrice(product),
        5000n
    );
});

test('Apply percentage discount', () => {

    const product = {
        price: '50.00',
        discounts: [
            {
                discount_type: 'percentage',
                discount_value: '20.00'
            }
        ]
    };

    assert.equal(
        calculateUnitPrice(product),
        4000n
    );
});

test('Apply the best available discount', () => {

    const product = {
        price: '100.00',
        discounts: [
            {
                discount_type: 'percentage',
                discount_value: '10.00'
            },
            {
                discount_type: 'fixed',
                discount_value: '20.00'
            }
        ]
    };

    assert.equal(
        calculateUnitPrice(product),
        8000n
    );
});

test('Prevent negative product price', () => {

    const product = {
        price: '10.00',
        discounts: [
            {
                discount_type: 'fixed',
                discount_value: '15.00'
            }
        ]
    };

    assert.equal(
        calculateUnitPrice(product),
        0n
    );
});

test('Reject invalid percentage discount', () => {

    const product = {
        price: '50.00',
        discounts: [
            {
                discount_type: 'percentage',
                discount_value: '110.00'
            }
        ]
    };

    assert.throws(
        () => calculateUnitPrice(product),
        { status: 409 }
    );
});

test('Calculate order total accurately', () => {

    const cartItems = [
        {
            product_id: 1,
            quantity: 3,
            products: {
                price: '0.10',
                is_active: true,
                discounts: []
            }
        },
        {
            product_id: 2,
            quantity: 1,
            products: {
                price: '0.20',
                is_active: true,
                discounts: []
            }
        }
    ];

    const result = calculateOrder(cartItems);

    assert.equal(result.total_amount, '0.50');
    assert.equal(result.items.length, 2);
});