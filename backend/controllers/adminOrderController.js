const adminOrderService =
    require('../services/adminOrderService');

// GET /api/admin/orders
async function getOrders(req, res, next) {

    try {
        const orders =
            await adminOrderService.getAdminOrders(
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

// GET /api/admin/orders/:id
async function getOrderById(req, res, next) {

    try {
        const order =
            await adminOrderService.getAdminOrderById(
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

async function updateOrderStatus(req, res, next) {
    try {
        const order =
            await adminOrderService.updateAdminOrderStatus(
                req.user.user_id,
                req.params.id,
                req.body?.order_status
            );

        return res.status(200).json({
            message: 'Order status updated successfully',
            order
        });

    } catch (error) {

        if ([400, 403, 404, 409].includes(error.status)) {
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
    updateOrderStatus
};
