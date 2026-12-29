
const cartService = require('../services/cartService');

// Get customer's cart
async function getCart(req, res, next) {
    try {
        const cart = await cartService.getCart(req.user.user_id);

        return res.status(200).json({ cart });
    } catch (error) {
        next(error);
    }
}

// Add product to cart
async function addItem(req, res, next) {
    try {
        const cart = await cartService.addItem(
            req.user.user_id,
            req.body.product_id,
            req.body
        );

        return res.status(200).json({
            message: 'Product added to cart successfully',
            cart
        });
    } catch (error) {
        if ([400, 404, 409].includes(error.status)) {
            return res.status(error.status).json({
                error: error.message
            });
        }

        next(error);
    }
}

// Update product quantity
async function updateItemQuantity(req, res, next) {
    try {
        const cart = await cartService.updateItemQuantity(
            req.user.user_id,
            req.params.productId,
            req.body
        );

        return res.status(200).json({
            message: 'Cart quantity updated successfully',
            cart
        });
    } catch (error) {
        if ([400, 404, 409].includes(error.status)) {
            return res.status(error.status).json({
                error: error.message
            });
        }

        next(error);
    }
}

// Remove one product
async function removeItem(req, res, next) {
    try {
        const cart = await cartService.removeItem(
            req.user.user_id,
            req.params.productId
        );

        return res.status(200).json({
            message: 'Product removed from cart successfully',
            cart
        });
    } catch (error) {
        if ([400, 404].includes(error.status)) {
            return res.status(error.status).json({
                error: error.message
            });
        }

        next(error);
    }
}

// Clear the entire cart
async function clearCart(req, res, next) {
    try {
        const cart = await cartService.clearCart(req.user.user_id);

        return res.status(200).json({
            message: 'Cart cleared successfully',
            cart
        });
    } catch (error) {
        next(error);
    }
}

module.exports = {
    getCart,
    addItem,
    updateItemQuantity,
    removeItem,
    clearCart
};
