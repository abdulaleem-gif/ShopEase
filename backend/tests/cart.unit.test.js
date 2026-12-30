
const { test } = require('node:test');
const assert = require('node:assert/strict');

const cartService = require('../services/cartService');
const cartRepository = require('../repositories/cartRepository');

function makeCart(items = []) {
    return {
        cart_id: 1,
        customer_id: 7,
        created_at: new Date(),
        updated_at: new Date(),

        cart_items: items.map(item => ({
            ...item,
            products: {
                discounts: [],
                ...item.products
            }
        }))
    };
}

// Test 1: Get customer cart
test('Get customer cart', async (t) => {
    const cart = makeCart();

    const findOrCreateCart = t.mock.method(
        cartRepository,
        'findOrCreateCart',
        async () => cart
    );

    const result = await cartService.getCart(7);

    assert.equal(result.cart_id, 1);
    assert.equal(result.customer_id, 7);
    assert.equal(result.total_items, 0);
    assert.equal(result.subtotal, 0);
    assert.equal(findOrCreateCart.mock.callCount(), 1);
});

// Test 2: Calculate cart subtotal
test('Calculate cart subtotal', async (t) => {
    const cart = makeCart([
        {
            cart_item_id: 1,
            product_id: 10,
            quantity: 2,
            products: {
                product_name: 'Laptop',
                description: 'Computer',
                price: '1000',
                stock_quantity: 5,
                is_active: true
            }
        },
        {
            cart_item_id: 2,
            product_id: 20,
            quantity: 1,
            products: {
                product_name: 'Mouse',
                description: 'Wireless mouse',
                price: '50',
                stock_quantity: 10,
                is_active: true
            }
        }
    ]);

    t.mock.method(
        cartRepository,
        'findOrCreateCart',
        async () => cart
    );

    const result = await cartService.getCart(7);

    assert.equal(result.total_items, 2);
    assert.equal(result.total_quantity, 3);
    assert.equal(result.subtotal, 2050);
    assert.equal(result.items[0].line_total, 2000);
    assert.equal(result.items[1].line_total, 50);
});

test('Apply best available discount to cart subtotal', async (t) => {

    const cart = makeCart([
        {
            cart_item_id: 1,
            product_id: 10,
            quantity: 2,

            products: {
                product_name: 'Test Product',
                description: 'Discounted product',
                price: '100.00',
                stock_quantity: 10,
                is_active: true,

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
            }
        }
    ]);

    t.mock.method(
        cartRepository,
        'findOrCreateCart',
        async () => cart
    );

    const result = await cartService.getCart(7);

    assert.equal(result.items[0].unit_price, 80);
    assert.equal(result.items[0].line_total, 160);
    assert.equal(result.subtotal, 160);
    assert.equal(result.total_quantity, 2);
});

// Test 3: Reject invalid customer ID
test('Reject invalid customer ID', async (t) => {
    const findOrCreateCart = t.mock.method(
        cartRepository,
        'findOrCreateCart',
        async () => makeCart()
    );

    await assert.rejects(
        cartService.getCart('abc'),
        { message: 'Invalid customer ID', status: 400 }
    );

    assert.equal(findOrCreateCart.mock.callCount(), 0);
});

// Test 4: Add product to cart
test('Add product to cart', async (t) => {
    const cart = makeCart();

    const findProductById = t.mock.method(
        cartRepository,
        'findProductById',
        async () => ({
            product_id: 10,
            is_active: true,
            stock_quantity: 10
        })
    );

    t.mock.method(
        cartRepository,
        'findOrCreateCart',
        async () => cart
    );

    t.mock.method(
        cartRepository,
        'findCartItem',
        async () => null
    );

    const addItem = t.mock.method(
        cartRepository,
        'addItem',
        async () => ({ cart_id: 1, product_id: 10, quantity: 2 })
    );

    const updateTimestamp = t.mock.method(
        cartRepository,
        'updateCartTimestamp',
        async () => ({ cart_id: 1 })
    );

    await cartService.addItem(7, 10, { quantity: 2 });

    assert.equal(findProductById.mock.callCount(), 1);
    assert.equal(addItem.mock.callCount(), 1);
    assert.equal(updateTimestamp.mock.callCount(), 1);
});

// Test 5: Reject invalid product ID
test('Reject invalid product ID when adding to cart', async (t) => {
    const findProductById = t.mock.method(
        cartRepository,
        'findProductById',
        async () => null
    );

    await assert.rejects(
        cartService.addItem(7, 'abc', { quantity: 1 }),
        { message: 'Invalid product ID', status: 400 }
    );

    assert.equal(findProductById.mock.callCount(), 0);
});

// Test 6: Reject invalid quantity
test('Reject invalid cart quantity', async (t) => {
    const findProductById = t.mock.method(
        cartRepository,
        'findProductById',
        async () => null
    );

    await assert.rejects(
        cartService.addItem(7, 10, { quantity: 0 }),
        {
            message: 'Quantity must be a positive integer',
            status: 400
        }
    );

    assert.equal(findProductById.mock.callCount(), 0);
});

// Test 7: Reject unavailable product
test('Reject unavailable product', async (t) => {
    const findOrCreateCart = t.mock.method(
        cartRepository,
        'findOrCreateCart',
        async () => makeCart()
    );

    t.mock.method(
        cartRepository,
        'findProductById',
        async () => ({
            product_id: 10,
            is_active: false,
            stock_quantity: 10
        })
    );

    await assert.rejects(
        cartService.addItem(7, 10, { quantity: 1 }),
        {
            message: 'Product not found or unavailable',
            status: 404
        }
    );

    assert.equal(findOrCreateCart.mock.callCount(), 0);
});

// Test 8: Reject quantity exceeding stock
test('Reject quantity exceeding available stock', async (t) => {
    const cart = makeCart();

    const addItem = t.mock.method(
        cartRepository,
        'addItem',
        async () => ({})
    );

    t.mock.method(
        cartRepository,
        'findProductById',
        async () => ({
            product_id: 10,
            is_active: true,
            stock_quantity: 5
        })
    );

    t.mock.method(
        cartRepository,
        'findOrCreateCart',
        async () => cart
    );

    t.mock.method(
        cartRepository,
        'findCartItem',
        async () => ({ quantity: 4 })
    );

    await assert.rejects(
        cartService.addItem(7, 10, { quantity: 2 }),
        {
            message: 'Requested quantity exceeds available stock',
            status: 409
        }
    );

    assert.equal(addItem.mock.callCount(), 0);
});

// Test 9: Update cart item quantity
test('Update cart item quantity', async (t) => {
    const cart = makeCart();

    t.mock.method(
        cartRepository,
        'findOrCreateCart',
        async () => cart
    );

    t.mock.method(
        cartRepository,
        'findCartItem',
        async () => ({ quantity: 1 })
    );

    t.mock.method(
        cartRepository,
        'findProductById',
        async () => ({
            product_id: 10,
            is_active: true,
            stock_quantity: 10
        })
    );

    const updateItemQuantity = t.mock.method(
        cartRepository,
        'updateItemQuantity',
        async () => ({ cart_id: 1, product_id: 10, quantity: 3 })
    );

    const updateTimestamp = t.mock.method(
        cartRepository,
        'updateCartTimestamp',
        async () => ({ cart_id: 1 })
    );

    await cartService.updateItemQuantity(
        7,
        10,
        { quantity: 3 }
    );

    assert.equal(updateItemQuantity.mock.callCount(), 1);
    assert.equal(updateTimestamp.mock.callCount(), 1);
});

// Test 10: Reject updating missing cart item
test('Reject updating missing cart item', async (t) => {
    t.mock.method(
        cartRepository,
        'findOrCreateCart',
        async () => makeCart()
    );

    t.mock.method(
        cartRepository,
        'findCartItem',
        async () => null
    );

    const updateItemQuantity = t.mock.method(
        cartRepository,
        'updateItemQuantity',
        async () => ({})
    );

    await assert.rejects(
        cartService.updateItemQuantity(
            7,
            10,
            { quantity: 2 }
        ),
        { message: 'Cart item not found', status: 404 }
    );

    assert.equal(updateItemQuantity.mock.callCount(), 0);
});

// Test 11: Remove product from cart
test('Remove product from cart', async (t) => {
    t.mock.method(
        cartRepository,
        'findOrCreateCart',
        async () => makeCart()
    );

    t.mock.method(
        cartRepository,
        'findCartItem',
        async () => ({ quantity: 2 })
    );

    const removeItem = t.mock.method(
        cartRepository,
        'removeItem',
        async () => ({ count: 1 })
    );

    const updateTimestamp = t.mock.method(
        cartRepository,
        'updateCartTimestamp',
        async () => ({ cart_id: 1 })
    );

    await cartService.removeItem(7, 10);

    assert.equal(removeItem.mock.callCount(), 1);
    assert.equal(updateTimestamp.mock.callCount(), 1);
});

// Test 12: Reject removing missing product
test('Reject removing missing cart item', async (t) => {
    t.mock.method(
        cartRepository,
        'findOrCreateCart',
        async () => makeCart()
    );

    t.mock.method(
        cartRepository,
        'findCartItem',
        async () => null
    );

    const removeItem = t.mock.method(
        cartRepository,
        'removeItem',
        async () => ({ count: 0 })
    );

    await assert.rejects(
        cartService.removeItem(7, 10),
        { message: 'Cart item not found', status: 404 }
    );

    assert.equal(removeItem.mock.callCount(), 0);
});

// Test 13: Clear entire cart
test('Clear entire cart', async (t) => {
    t.mock.method(
        cartRepository,
        'findOrCreateCart',
        async () => makeCart()
    );

    const clearCart = t.mock.method(
        cartRepository,
        'clearCart',
        async () => ({ count: 2 })
    );

    const updateTimestamp = t.mock.method(
        cartRepository,
        'updateCartTimestamp',
        async () => ({ cart_id: 1 })
    );

    await cartService.clearCart(7);

    assert.equal(clearCart.mock.callCount(), 1);
    assert.equal(updateTimestamp.mock.callCount(), 1);
});
