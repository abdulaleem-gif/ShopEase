const orderRepository = require('../repositories/orderRepository');
const paymentService = require('./paymentService');

function createError(message, status) {
    const error = new Error(message);
    error.status = status;
    return error;
}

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

function toCents(value) {
    const text = String(value);

    if (!/^\d+(\.\d{1,2})?$/.test(text)) {
        throw createError('Invalid price value', 409);
    }

    const [whole, fraction = ''] = text.split('.');

    return BigInt(whole) * 100n +
        BigInt(fraction.padEnd(2, '0'));
}

function formatCents(cents) {
    return `${cents / 100n}.${String(cents % 100n).padStart(2, '0')}`;
}

function calculateUnitPrice(product) {

    const basePrice = toCents(product.price);

    let bestPrice = basePrice;

    for (const discount of product.discounts) {

        const value = toCents(discount.discount_value);

        let discountedPrice;

        if (discount.discount_type === 'percentage') {

            if (value > 10000n) {
                throw createError('Invalid discount', 409);
            }

            discountedPrice =
                (basePrice * (10000n - value) + 5000n) /
                10000n;

        } else if (discount.discount_type === 'fixed') {

            discountedPrice =
                basePrice > value ? basePrice - value : 0n;

        } else {
            throw createError('Invalid discount type', 409);
        }

        if (discountedPrice < bestPrice) {
            bestPrice = discountedPrice;
        }
    }

    return bestPrice;
}

function calculateOrder(cartItems) {

    let total = 0n;

    const items = cartItems.map(item => {

        if (!item.products.is_active) {
            throw createError('Product is unavailable', 409);
        }

        if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
            throw createError('Invalid quantity', 400);
        }

        const unitPrice = calculateUnitPrice(item.products);

        total += unitPrice * BigInt(item.quantity);

        return {
            product_id: item.product_id,
            quantity: item.quantity,
            unit_price: formatCents(unitPrice)
        };
    });

    // PostgreSQL NUMERIC(12, 2) limit
    if (total > 999999999999n) {
        throw createError('Order amount exceeds limit', 400);
    }

    return {
        total_amount: formatCents(total),
        items
    };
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
