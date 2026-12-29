const { test } = require('node:test');
const assert = require('node:assert/strict');

const orderService = require('../services/orderService');
const orderRepository = require('../repositories/orderRepository');

const testOrder = {
    order_id: 1,
    customer_id: 5,
    order_status: 'pending',
    total_amount: '100.00'
};

// Test 1: Retrieve customer orders
test('Get customer orders', async (t) => {

    const find = t.mock.method(
        orderRepository,
        'findByCustomerId',
        async () => [testOrder]
    );

    const result = await orderService.getCustomerOrders(5);

    assert.deepEqual(result, [testOrder]);
    assert.deepEqual(find.mock.calls[0].arguments, [5]);
});

// Test 2: Customer has no orders
test('Return empty customer orders', async (t) => {

    t.mock.method(
        orderRepository,
        'findByCustomerId',
        async () => []
    );

    const result = await orderService.getCustomerOrders(5);

    assert.deepEqual(result, []);
});

// Test 3: Invalid customer ID
test('Reject invalid customer ID', async (t) => {

    const find = t.mock.method(
        orderRepository,
        'findByCustomerId',
        async () => []
    );

    await assert.rejects(
        orderService.getCustomerOrders(-1),
        { status: 400, message: 'Invalid customer ID' }
    );

    assert.equal(find.mock.callCount(), 0);
});

// Test 4: Retrieve a specific order
test('Get customer order by ID', async (t) => {

    const find = t.mock.method(
        orderRepository,
        'findByIdAndCustomerId',
        async () => testOrder
    );

    const result = await orderService.getCustomerOrderById(
        5, '1'
    );

    assert.deepEqual(result, testOrder);
    assert.deepEqual(find.mock.calls[0].arguments, [1, 5]);
});

// Test 5: Invalid order ID
test('Reject invalid order ID', async (t) => {

    const find = t.mock.method(
        orderRepository,
        'findByIdAndCustomerId',
        async () => null
    );

    await assert.rejects(
        orderService.getCustomerOrderById(5, 'abc'),
        { status: 400, message: 'Invalid order ID' }
    );

    assert.equal(find.mock.callCount(), 0);
});

// Test 6: Order not found or not owned
test('Reject missing or unauthorized order', async (t) => {

    t.mock.method(
        orderRepository,
        'findByIdAndCustomerId',
        async () => null
    );

    await assert.rejects(
        orderService.getCustomerOrderById(5, 10),
        { status: 404, message: 'Order not found' }
    );
});


function createCartItem(discounts = [], price = '50.00') {
    return {
        product_id: 1,
        quantity: 2,
        products: {
            price,
            is_active: true,
            discounts
        }
    };
}


test('Calculate order total without discount', async (t) => {

    t.mock.method(
        orderRepository,
        'createFromCart',
        async (customerId, calculateOrder) => {
            return calculateOrder([createCartItem()]);
        }
    );

    const result = await orderService.createOrder(5);

    assert.equal(result.total_amount, '100.00');
    assert.equal(result.items[0].unit_price, '50.00');
});


test('Apply best available discount', async (t) => {

    const cartItem = createCartItem([
        {
            discount_type: 'percentage',
            discount_value: '20.00'
        },
        {
            discount_type: 'fixed',
            discount_value: '15.00'
        }
    ]);

    t.mock.method(
        orderRepository,
        'createFromCart',
        async (customerId, calculateOrder) => {
            return calculateOrder([cartItem]);
        }
    );

    const result = await orderService.createOrder(5);

    assert.equal(result.items[0].unit_price, '35.00');
    assert.equal(result.total_amount, '70.00');
});



test('Prevent negative price after discount', async (t) => {

    const cartItem = createCartItem([
        {
            discount_type: 'fixed',
            discount_value: '60.00'
        }
    ]);

    t.mock.method(
        orderRepository,
        'createFromCart',
        async (customerId, calculateOrder) => {
            return calculateOrder([cartItem]);
        }
    );

    const result = await orderService.createOrder(5);

    assert.equal(result.items[0].unit_price, '0.00');
    assert.equal(result.total_amount, '0.00');
});


test('Calculate decimal prices accurately', async (t) => {

    t.mock.method(
        orderRepository,
        'createFromCart',
        async (customerId, calculateOrder) => {
            return calculateOrder([
                createCartItem([], '0.10'),
                createCartItem([], '0.20')
            ]);
        }
    );

    const result = await orderService.createOrder(5);

    assert.equal(result.total_amount, '0.60');
});


test('Reject empty cart during checkout', async (t) => {

    t.mock.method(
        orderRepository,
        'createFromCart',
        async () => null
    );

    await assert.rejects(
        orderService.createOrder(5),
        {
            status: 400,
            message: 'Cart is empty'
        }
    );
});


test('Handle concurrent transaction conflict', async (t) => {

    t.mock.method(
        orderRepository,
        'createFromCart',
        async () => {
            const error = new Error('Transaction conflict');
            error.code = 'P2034';
            throw error;
        }
    );

    await assert.rejects(
        orderService.createOrder(5),
        {
            status: 409,
            message: 'Concurrent cart operation. Please retry'
        }
    );
});


