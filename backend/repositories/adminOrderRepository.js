const prisma = require('./prismaClient');

const orderSelect = {
    order_id: true,
    customer_id: true,
    order_date: true,
    order_status: true,
    total_amount: true,
    users: {
        select: {
            full_name: true
        }
    },
    payments: {
        select: {
            payment_method: true,
            payment_status: true,
            amount: true,
            payment_date: true
        }
    }
};

async function findAll() {
    return prisma.orders.findMany({
        orderBy: [
            { order_date: 'desc' },
            { order_id: 'desc' }
        ],
        select: orderSelect
    });
}

async function findById(order_id) {
    return prisma.orders.findUnique({
        where: { order_id },
        select: {
            ...orderSelect,
            order_items: {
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
            }
        }
    });
}

module.exports = {
    findAll,
    findById
};