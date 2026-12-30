const orderService = require('../services/orderService');

// GET /api/orders
async function getOrders(req, res, next) {
    try {
        const orders = await orderService.getCustomerOrders(
            req.user.user_id
        );

        return res.status(200).json({ orders });

    } catch (error) {
        if (error.status === 400) {
            return res.status(400).json({
                error: error.message
            });
        }

        next(error);
    }
}

// GET /api/orders/:id
async function getOrderById(req, res, next) {
    try {
        const order = await orderService.getCustomerOrderById(
            req.user.user_id,
            req.params.id
        );

        return res.status(200).json({ order });

    } catch (error) {
        if ([400, 404].includes(error.status)) {
            return res.status(error.status).json({
                error: error.message
            });
        }

        next(error);
    }
}

// POST /api/orders
async function createOrder(req, res, next) {
    try {
        const order = await orderService.createOrder(
         req.user.user_id,
         req.body
        );

        return res.status(201).json({
            message: 'Order created successfully',
            order
        });

    } catch (error) {

        if ([400, 402, 409].includes(error.status)) {
            return res.status(error.status).json({
            error: error.message
            });
        }

        next(error);
    }
}



module.exports = {
    getOrders,
    getOrderById,
    createOrder
};