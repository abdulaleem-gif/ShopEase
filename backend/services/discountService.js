
const discountRepository = require('../repositories/discountRepository');
const productRepository = require('../repositories/productRepository');

function createError(message, status) {
    const error = new Error(message);
    error.status = status;
    return error;
}

function validateId(value, message) {
    const id = Number(value);

    if (!Number.isSafeInteger(id) || id <= 0 || id > 2147483647) {
        throw createError(message, 400);
    }

    return id;
}

function validateType(type) {
    if (!['percentage', 'fixed'].includes(type)) {
        throw createError('Discount type must be percentage or fixed', 400);
    }
}

function validateValue(value, type) {
    const amount = Number(value);

    if (!Number.isFinite(amount) || amount <= 0) {
        throw createError('Discount value must be greater than zero', 400);
    }

    if (type === 'percentage' && amount > 100) {
        throw createError('Percentage discount cannot exceed 100', 400);
    }

    return amount;
}

function validateDate(value, fieldName) {
    const date = new Date(value);

    if (!value || Number.isNaN(date.getTime())) {
        throw createError(`Invalid ${fieldName}`, 400);
    }

    return date;
}

function validateAdminId(adminId) {
    return validateId(adminId, 'Invalid admin ID');
}

function checkOwnership(product, adminId) {
    if (!product || product.owner_admin_id !== adminId) {
        throw createError('Product not found or access denied', 404);
    }
}

async function getAllDiscounts(adminId) {

    const ownerId = validateAdminId(adminId);

    return discountRepository.getAllDiscounts(ownerId);
}

async function createDiscount(data, adminId) {
    const ownerId = validateAdminId(adminId);

    if (!data || typeof data !== 'object' || Array.isArray(data)) {
        throw createError('Invalid discount data', 400);
    }

    const product_id = validateId(data.product_id, 'Invalid product ID');

    if (data.discount_type === undefined) {
        throw createError('Discount type is required', 400);
    }

    validateType(data.discount_type);

    if (data.discount_value === undefined) {
        throw createError('Discount value is required', 400);
    }

    const discount_value = validateValue(
        data.discount_value,
        data.discount_type
    );

    const start_date = validateDate(data.start_date, 'start date');
    const end_date = validateDate(data.end_date, 'end date');

    if (end_date <= start_date) {
        throw createError('End date must be later than start date', 400);
    }

    const product = await productRepository.findById(product_id);
    checkOwnership(product, ownerId);

    return discountRepository.createDiscount({
        product_id,
        discount_type: data.discount_type,
        discount_value,
        start_date,
        end_date
    });
}

async function updateDiscount(discount_id, data, adminId) {
    const ownerId = validateAdminId(adminId);
    const id = validateId(discount_id, 'Invalid discount ID');

    if (!data || typeof data !== 'object' || Array.isArray(data)) {
        throw createError('Invalid discount data', 400);
    }

    const existing = await discountRepository.findById(id);

    if (!existing) {
        throw createError('Discount not found', 404);
    }

    checkOwnership(existing.products, ownerId);

    const updateData = {};

    if (data.product_id !== undefined) {
        const product_id = validateId(data.product_id, 'Invalid product ID');
        const product = await productRepository.findById(product_id);

        checkOwnership(product, ownerId);
        updateData.product_id = product_id;
    }

    const type = data.discount_type !== undefined
        ? data.discount_type
        : existing.discount_type;

    const value = data.discount_value !== undefined
        ? data.discount_value
        : existing.discount_value;

    validateType(type);
    updateData.discount_value = validateValue(value, type);

    if (data.discount_type !== undefined) {
        updateData.discount_type = type;
    }

    const start_date = data.start_date !== undefined
        ? validateDate(data.start_date, 'start date')
        : existing.start_date;

    const end_date = data.end_date !== undefined
        ? validateDate(data.end_date, 'end date')
        : existing.end_date;

    if (end_date <= start_date) {
        throw createError('End date must be later than start date', 400);
    }

    if (data.start_date !== undefined) {
        updateData.start_date = start_date;
    }

    if (data.end_date !== undefined) {
        updateData.end_date = end_date;
    }

    if (data.is_active !== undefined) {
        if (typeof data.is_active !== 'boolean') {
            throw createError('is_active must be a boolean', 400);
        }

        updateData.is_active = data.is_active;
    }

    return discountRepository.updateDiscount(id, updateData);
}

async function deleteDiscount(discount_id, adminId) {
    const ownerId = validateAdminId(adminId);
    const id = validateId(discount_id, 'Invalid discount ID');

    const existing = await discountRepository.findById(id);

    if (!existing) {
        throw createError('Discount not found', 404);
    }

    checkOwnership(existing.products, ownerId);

    return discountRepository.deleteDiscount(id);
}

async function getActiveDiscounts() {
    return discountRepository.findActive();
}

async function getAllDiscounts(adminId) {

    const ownerId = validateAdminId(adminId);

    return discountRepository.getAllDiscounts(ownerId);
}

module.exports = {
    getAllDiscounts,
    getActiveDiscounts,
    createDiscount,
    updateDiscount,
    deleteDiscount
};
