const adminOrderRepository = require('../repositories/adminOrderRepository');
const createError = require('../utils/createError');

async function getAllOrders() {
    return adminOrderRepository.findAll();
}

async function getOrderById(value) {
    if (!/^[1-9]\d*$/.test(String(value))) {
        throw createError('Invalid order ID', 400);
    }

    const id = Number(value);

    if (!Number.isSafeInteger(id) || id > 2147483647) {
        throw createError('Invalid order ID', 400);
    }

    const order = await adminOrderRepository.findById(id);

    if (!order) {
        throw createError('Order not found', 404);
    }

    return order;
}

module.exports = {
    getAllOrders,
    getOrderById
};