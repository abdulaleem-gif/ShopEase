const prisma = require('./prismaClient');
const createError = require('../utils/createError');

// Match order items owned by the administrator
function ownedItemFilter(admin_id) {
    return {
        products: {
            is: {
                owner_admin_id: admin_id
            }
        }
    };
}

// Select only order items belonging to the administrator
function adminOrderSelect(admin_id) {
    return {
        order_id: true,
        order_date: true,
        order_status: true,

        order_items: {
            where: ownedItemFilter(admin_id),

            select: {
                order_item_id: true,
                product_id: true,
                quantity: true,
                unit_price: true,

                products: {
                    select: {
                        product_name: true
                    }
                }
            }
        },

        _count: {
            select: {
                order_items: true
            }
        }
    };
}

// Retrieve orders containing the administrator's products
async function findByAdminId(admin_id) {

    return prisma.orders.findMany({
        where: {
            order_items: {
                some: ownedItemFilter(admin_id)
            }
        },

        orderBy: {
            order_date: 'desc'
        },

        select: adminOrderSelect(admin_id)
    });
}

// Retrieve a specific authorized order
async function findByIdAndAdminId(order_id, admin_id) {

    return prisma.orders.findFirst({
        where: {
            order_id,

            order_items: {
                some: ownedItemFilter(admin_id)
            }
        },

        select: adminOrderSelect(admin_id)
    });
}

async function updateOrderStatus(
    order_id,
    admin_id,
    nextStatus,
    validateTransition
) {
    return prisma.$transaction(async (tx) => {

        const order = await tx.orders.findFirst({
            where: {
                order_id,
                order_items: {
                    some: ownedItemFilter(admin_id)
                }
            },
            select: adminOrderSelect(admin_id)
        });

        if (!order) {
            throw createError('Order not found', 404);
        }

        if (
            order.order_items.length === 0 ||
            order.order_items.length !==
                order._count.order_items
        ) {
            throw createError(
                'Cannot update a shared order',
                403
            );
        }

        validateTransition(
            order.order_status,
            nextStatus
        );

        const updated = await tx.orders.updateMany({
            where: {
                order_id,
                order_status: order.order_status
            },
            data: {
                order_status: nextStatus
            }
        });

        if (updated.count !== 1) {
            throw createError(
                'Order status changed. Please retry',
                409
            );
        }

        return tx.orders.findUnique({
            where: { order_id },
            select: adminOrderSelect(admin_id)
        });

    }, {
        isolationLevel: 'Serializable'
    });
}

module.exports = {
    findByAdminId,
    findByIdAndAdminId,
    updateOrderStatus
};
