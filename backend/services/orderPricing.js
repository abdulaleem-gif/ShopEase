const createError = require('../utils/createError');

const {
    toCents,
    formatCents,
    calculateUnitPrice
} = require('./pricingService');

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

    if (total > 999999999999n) {
        throw createError('Order amount exceeds limit', 400);
    }

    return {
        total_amount: formatCents(total),
        items
    };
}

module.exports = {
    toCents,
    formatCents,
    calculateUnitPrice,
    calculateOrder
};
