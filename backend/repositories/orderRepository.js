const prisma = require('./prismaClient');
const paymentRepository = require('./paymentRepository');

const orderSelect = {
    order_id: true,
    customer_id: true,
    order_date: true,
    order_status: true,
    total_amount: true,

    payments: {
        select: paymentRepository.paymentSelect
    }
};

const orderDetailsSelect = {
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
};

// Retrieve customer order history
async function findByCustomerId(customer_id) {
    return prisma.orders.findMany({
        where: { customer_id },

        orderBy: [
            { order_date: 'desc' },
            { order_id: 'desc' }
        ],

        select: orderSelect
    });
}

// Retrieve a specific order owned by the customer
async function findByIdAndCustomerId(order_id, customer_id) {
    return prisma.orders.findFirst({
        where: {
            order_id,
            customer_id
        },

        select: orderDetailsSelect
    });
}



async function createFromCart(customer_id, calculateOrder, paymentData) {

    return prisma.$transaction(async (tx) => {

        const now = new Date();

        // Retrieve the customer cart
        const cart = await tx.carts.findUnique({
            where: { customer_id },

            include: {
                cart_items: {
                     orderBy: {
                         product_id: 'asc'
                    },
                     include: {
                        products: {
                            include: {
                                discounts: {
                                    where: {
                                        is_active: true,
                                        start_date: { lte: now },
                                        end_date: { gt: now }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        });

        if (!cart || cart.cart_items.length === 0) {
            return null;
        }

        // Calculate and validate order data
        const { total_amount, items } =
            calculateOrder(cart.cart_items);

        // Deduct stock atomically
        for (const item of items) {
            const updated = await tx.products.updateMany({
                where: {
                    product_id: item.product_id,
                    is_active: true,
                    stock_quantity: {
                        gte: item.quantity
                    }
                },
                data: {
                    stock_quantity: {
                        decrement: item.quantity
                    }
                }
            });

            if (updated.count !== 1) {
                const error = new Error('Insufficient stock');
                error.status = 409;
                throw error;
            }
        }

        // Create the order and order items
        const order = await tx.orders.create({
            data: {
                customer_id,
                order_status: 'pending',
                total_amount,

                order_items: {
                    create: items
                }
            },

            select: orderDetailsSelect
        });

        // Create payment within the same transaction
            const payment = await paymentRepository.createForOrder(
              tx,
             order,
             paymentData
          );

        // Clear the customer cart
        await tx.cart_items.deleteMany({
            where: {
                cart_id: cart.cart_id
            }
        });

        // Update cart timestamp
        await tx.carts.update({
            where: {
                cart_id: cart.cart_id
            },
            data: {
                updated_at: now
            }
        });

        return {
             ...order,
             payments: payment
            };

    }, {
        isolationLevel: 'Serializable'
    });
}





module.exports = {
    findByCustomerId,
    findByIdAndCustomerId,
    createFromCart
};
