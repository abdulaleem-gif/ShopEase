const prisma = require('./prismaClient');

const paymentSelect = {
    payment_id: true,
    order_id: true,
    payment_method: true,
    payment_status: true,
    amount: true,
    payment_date: true
};

// Create payment within the existing transaction
async function createForOrder(tx, order, paymentData) {

    return tx.payments.create({
        data: {
            order_id: order.order_id,
            amount: order.total_amount,

            payment_method: paymentData.payment_method,

            payment_status: paymentData.payment_status,

            provider_transaction_reference:
                paymentData.provider_transaction_reference,

            payment_date: paymentData.payment_date
        },

        select: paymentSelect
    });
}

// Retrieve payment owned by a customer
async function findByOrderIdAndCustomerId(order_id, customer_id) {

    return prisma.payments.findFirst({
        where: {
            order_id,

            orders: {
                customer_id
            }
        },

        select: paymentSelect
    });
}

module.exports = {
    paymentSelect,
    createForOrder,
    findByOrderIdAndCustomerId
};

