const { test } = require('node:test');
const assert = require('node:assert/strict');

const {
    calculateUnitPrice,
    formatCents
} = require('../services/pricingService');

const cartService = require('../services/cartService');
const cartRepository = require('../repositories/cartRepository');
const orderService = require('../services/orderService');
const orderRepository = require('../repositories/orderRepository');

function price(discounts = [], base = '100.00') {
    return formatCents(calculateUnitPrice({
        price: base,
        discounts
    }));
}

test('Pricing without discount', () => {
    assert.equal(price(), '100.00');
});

test('Apply percentage discount', () => {
    assert.equal(price([
        {
            discount_type: 'percentage',
            discount_value: '20.00'
        }
    ]), '80.00');
});

test('Apply fixed discount', () => {
    assert.equal(price([
        {
            discount_type: 'fixed',
            discount_value: '15.00'
        }
    ]), '85.00');
});

test('Choose best discount without stacking', () => {
    assert.equal(price([
        {
            discount_type: 'percentage',
            discount_value: '20.00'
        },
        {
            discount_type: 'fixed',
            discount_value: '30.00'
        }
    ]), '70.00');
});

test('Prevent negative discounted price', () => {
    assert.equal(price([
        {
            discount_type: 'fixed',
            discount_value: '150.00'
        }
    ]), '0.00');
});

test('Round percentage discount to cents', () => {
    assert.equal(price([
        {
            discount_type: 'percentage',
            discount_value: '50.00'
        }
    ], '0.05'), '0.03');
});

test('Reject invalid percentage discount', () => {
    assert.throws(() => price([
        {
            discount_type: 'percentage',
            discount_value: '101.00'
        }
    ]), { status: 409 });
});

test('Cart and order use identical discounted totals', async (t) => {
    const items = [
        {
            cart_item_id: 1,
            product_id: 1,
            quantity: 2,
            products: {
                product_name: 'Mouse',
                price: '25.00',
                stock_quantity: 50,
                is_active: true,
                discounts: [
                    {
                        discount_type: 'percentage',
                        discount_value: '20.00'
                    }
                ]
            }
        }
    ];

    t.mock.method(
        cartRepository,
        'findOrCreateCart',
        async () => ({
            cart_id: 1,
            customer_id: 5,
            cart_items: items
        })
    );

    t.mock.method(
        orderRepository,
        'createFromCart',
        async (customerId, calculateOrder) => {
            return calculateOrder(items);
        }
    );

    const cart = await cartService.getCart(5);
    const order = await orderService.createOrder(5);

    assert.equal(cart.items[0].unit_price, 20);
    assert.equal(cart.items[0].line_total, 40);
    assert.equal(cart.subtotal, 40);
    assert.equal(order.total_amount, '40.00');
    assert.equal(cart.subtotal, Number(order.total_amount));
});
