const { test } = require('node:test');
const assert = require('node:assert/strict');

const adminOrderService =
    require('../services/adminOrderService');

const adminOrderRepository =
    require('../repositories/adminOrderRepository');

function createOrder(totalItems = 1) {

    return {
        order_id: 10,
        order_status: 'pending',
        order_date: new Date(),

        order_items: [
            {
                order_item_id: 1,
                product_id: 5,
                quantity: 2,
                unit_price: '40.00',

                products: {
                    product_name: 'Test Product'
                }
            }
        ],

        _count: {
            order_items: totalItems
        }
    };
}

test('Return orders belonging to the administrator', async (t) => {

    const find = t.mock.method(
        adminOrderRepository,
        'findByAdminId',
        async () => [createOrder()]
    );

    const orders =
        await adminOrderService.getAdminOrders(7);

    assert.equal(orders.length, 1);
    assert.equal(orders[0].owner_subtotal, '80.00');
    assert.equal(orders[0].owns_entire_order, true);

    assert.deepEqual(
        find.mock.calls[0].arguments,
        [7]
    );
});

test('Identify partially owned orders', async (t) => {

    t.mock.method(
        adminOrderRepository,
        'findByAdminId',
        async () => [createOrder(2)]
    );

    const orders =
        await adminOrderService.getAdminOrders(7);

    assert.equal(orders[0].order_items.length, 1);
    assert.equal(orders[0].owner_subtotal, '80.00');
    assert.equal(orders[0].owns_entire_order, false);

    assert.equal(
        Object.hasOwn(orders[0], '_count'),
        false
    );
});

test('Return empty administrator orders', async (t) => {

    t.mock.method(
        adminOrderRepository,
        'findByAdminId',
        async () => []
    );

    const orders =
        await adminOrderService.getAdminOrders(7);

    assert.deepEqual(orders, []);
});

test('Retrieve an authorized order by ID', async (t) => {

    const find = t.mock.method(
        adminOrderRepository,
        'findByIdAndAdminId',
        async () => createOrder()
    );

    const order =
        await adminOrderService.getAdminOrderById(7, 10);

    assert.equal(order.order_id, 10);

    assert.deepEqual(
        find.mock.calls[0].arguments,
        [10, 7]
    );
});

test('Reject a missing or unauthorized administrator order', async (t) => {

    t.mock.method(
        adminOrderRepository,
        'findByIdAndAdminId',
        async () => null
    );

    await assert.rejects(
        adminOrderService.getAdminOrderById(7, 10),
        { status: 404 }
    );
});

test('Reject invalid administrator ID', async (t) => {

    const find = t.mock.method(
        adminOrderRepository,
        'findByAdminId',
        async () => []
    );

    await assert.rejects(
        adminOrderService.getAdminOrders(-1),
        { status: 400 }
    );

    assert.equal(find.mock.callCount(), 0);
});

test('Reject invalid order ID', async (t) => {

    const find = t.mock.method(
        adminOrderRepository,
        'findByIdAndAdminId',
        async () => null
    );

    await assert.rejects(
        adminOrderService.getAdminOrderById(7, 'abc'),
        { status: 400 }
    );

    assert.equal(find.mock.callCount(), 0);
});

test('Admin can update order status', async (t) => {

    t.mock.method(
        adminOrderRepository,
        'updateOrderStatus',
        async (orderId, adminId, status, validateTransition) => {

            validateTransition('pending', status);

            return {
                ...createOrder(),
                order_status: status
            };
        }
    );

    const result =
        await adminOrderService.updateAdminOrderStatus(
            1,
            1,
            'confirmed'
        );

    assert.equal(result.order_status, 'confirmed');
});

test('Reject invalid order status', async () => {

    await assert.rejects(
        () => adminOrderService.updateAdminOrderStatus(
            1,
            1,
            'invalid'
        ),
        { status: 400 }
    );
});

test('Reject order cancellation', async () => {

    await assert.rejects(
        () => adminOrderService.updateAdminOrderStatus(
            1,
            1,
            'cancelled'
        ),
        { status: 400 }
    );
});

test('Reject invalid order status transition', async (t) => {

    t.mock.method(
        adminOrderRepository,
        'updateOrderStatus',
        async (orderId, adminId, status, validateTransition) => {

            validateTransition('pending', status);
        }
    );

    await assert.rejects(
        () => adminOrderService.updateAdminOrderStatus(
            1,
            1,
            'delivered'
        ),
        { status: 409 }
    );
});

test('Handle concurrent order status update', async (t) => {

    t.mock.method(
        adminOrderRepository,
        'updateOrderStatus',
        async () => {
            const error = new Error('Transaction conflict');
            error.code = 'P2034';
            throw error;
        }
    );

    await assert.rejects(
        () => adminOrderService.updateAdminOrderStatus(
            1,
            1,
            'confirmed'
        ),
        { status: 409 }
    );
});

