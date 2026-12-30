const orderRepository = require('../repositories/orderRepository');
const paymentService = require('./paymentService');
const createError = require('../utils/createError');
const { calculateOrder } = require('./orderPricing');



// Validate IDs
function validateId(value, message) {
    if (
        (typeof value !== 'number' &&
         typeof value !== 'string') ||
        !/^[1-9]\d*$/.test(String(value))
    ) {
        throw createError(message, 400);
    }

    const id = Number(value);

    if (!Number.isSafeInteger(id) || id > 2147483647) {
        throw createError(message, 400);
    }

    return id;
}

// Get customer orders
async function getCustomerOrders(customerId) {
    const customer_id = validateId(
        customerId,
        'Invalid customer ID'
    );

    return orderRepository.findByCustomerId(customer_id);
}

// Get specific customer order
async function getCustomerOrderById(customerId, orderId) {
    const customer_id = validateId(
        customerId,
        'Invalid customer ID'
    );

    const order_id = validateId(
        orderId,
        'Invalid order ID'
    );

    const order = await orderRepository.findByIdAndCustomerId(
        order_id,
        customer_id
    );

    if (!order) {
        throw createError('Order not found', 404);
    }

    return order;
}


async function createOrder(customerId, paymentInput) {

    const customer_id = validateId(
        customerId,
        'Invalid customer ID'
    );

    const paymentData = paymentService.preparePayment(
        paymentInput
    );

    try {
        const order = await orderRepository.createFromCart(
            customer_id,
            calculateOrder,
            paymentData
        );

        if (!order) {
            throw createError('Cart is empty', 400);
        }

        return order;

    } catch (error) {

        if (error.code === 'P2034') {
            throw createError(
                'Concurrent cart operation. Please retry',
                409
            );
        }

        throw error;
    }
}



module.exports = {
    getCustomerOrders,
    getCustomerOrderById,
    createOrder
};
