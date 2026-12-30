function createError(message, status) {
    const error = new Error(message);
    error.status = status;
    return error;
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

    for (const discount of (product.discounts ?? [])) {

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

module.exports = {
    toCents,
    formatCents,
    calculateUnitPrice
};
