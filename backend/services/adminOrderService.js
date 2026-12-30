const adminOrderRepository =
    require('../repositories/adminOrderRepository');

const createError = require('../utils/createError');
const validateId = require('../utils/validateId');
const {
    isValidStatus,
    canTransition
} = require('./orderStatus');


const {
    toCents,
    formatCents
} = require('./orderPricing');

function formatAdminOrder(order) {

    let subtotal = 0n;

    for (const item of order.order_items) {

        subtotal +=
            toCents(item.unit_price) *
            BigInt(item.quantity);
    }

    return {
        order_id: order.order_id,
        order_date: order.order_date,
        order_status: order.order_status,

        order_items: order.order_items,

        owner_subtotal: formatCents(subtotal),

        owns_entire_order:
            order.order_items.length > 0 &&
            order.order_items.length ===
            order._count.order_items
    };
}

// Retrieve orders related to the administrator
async function getAdminOrders(adminId) {

    const admin_id = validateId(
        adminId,
        'Invalid admin ID'
    );

    const orders =
        await adminOrderRepository.findByAdminId(
            admin_id
        );

    return orders.map(formatAdminOrder);
}

// Retrieve authorized order details
async function getAdminOrderById(adminId, orderId) {

    const admin_id = validateId(
        adminId,
        'Invalid admin ID'
    );

    const order_id = validateId(
        orderId,
        'Invalid order ID'
    );

    const order =
        await adminOrderRepository.findByIdAndAdminId(
            order_id,
            admin_id
        );

    if (!order) {
        throw createError('Order not found', 404);
    }

    return formatAdminOrder(order);
}

async function updateAdminOrderStatus(
    adminId,
    orderId,
    nextStatus
) {
    const admin_id = validateId(
        adminId,
        'Invalid admin ID'
    );

    const order_id = validateId(
        orderId,
        'Invalid order ID'
    );

    if (
        !isValidStatus(nextStatus) ||
        nextStatus === 'cancelled'
    ) {
        throw createError(
            'Invalid order status',
            400
        );
    }

    try {
        const order =
            await adminOrderRepository.updateOrderStatus(
                order_id,
                admin_id,
                nextStatus,
                (currentStatus, newStatus) => {

                    if (!canTransition(
                        currentStatus,
                        newStatus
                    )) {
                        throw createError(
                            'Invalid order status transition',
                            409
                        );
                    }
                }
            );

        return formatAdminOrder(order);

    } catch (error) {

        if (error.code === 'P2034') {
            throw createError(
                'Concurrent order update. Please retry',
                409
            );
        }

        throw error;
    }
}



module.exports = {
    getAdminOrders,
    getAdminOrderById,
    updateAdminOrderStatus
};