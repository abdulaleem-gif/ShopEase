const adminOrderService = require('../services/adminOrderService');

async function getAllOrders(req, res, next) {
    try {
        const orders = await adminOrderService.getAllOrders();
        res.status(200).json({ orders });
    } catch (error) {
        next(error);
    }
}

async function getOrderById(req, res, next) {
    try {
        const order = await adminOrderService.getOrderById(req.params.id);
        res.status(200).json({ order });
    } catch (error) {
        next(error);
    }
}

module.exports = {
    getAllOrders,
    getOrderById
};