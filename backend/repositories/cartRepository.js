const prisma = require('./prismaClient');

 function cartInclude(now = new Date()) {

    return {
        cart_items: {
            orderBy: {
                cart_item_id: 'asc'
            },
            include: {
                products: {
                    select: {
                        product_id: true,
                        product_name: true,
                        description: true,
                        price: true,
                        stock_quantity: true,
                        is_active: true,

                        discounts: {
                            where: {
                                is_active: true,
                                start_date: { lte: now },
                                end_date: { gt: now }
                            },
                            select: {
                                discount_type: true,
                                discount_value: true
                            }
                        }
                    }
                }
            }
        }
    };
}

// Find the customer's cart or create one
function findOrCreateCart(customer_id) {
    return prisma.carts.upsert({
        where: { customer_id },
        update: {},
        create: { customer_id },
        include: cartInclude()
    });
}

// Find a product
function findProductById(product_id) {
    return prisma.products.findUnique({
        where: { product_id }
    });
}

// Find an item in the cart
function findCartItem(cart_id, product_id) {
    return prisma.cart_items.findUnique({
        where: {
            cart_id_product_id: {
                cart_id,
                product_id
            }
        }
    });
}

// Add a product or increase its existing quantity
function addItem(cart_id, product_id, quantity) {
    return prisma.cart_items.upsert({
        where: {
            cart_id_product_id: {
                cart_id,
                product_id
            }
        },
        update: {
            quantity: {
                increment: quantity
            }
        },
        create: {
            cart_id,
            product_id,
            quantity
        }
    });
}

// Update an item's quantity
function updateItemQuantity(cart_id, product_id, quantity) {
    return prisma.cart_items.update({
        where: {
            cart_id_product_id: {
                cart_id,
                product_id
            }
        },
        data: { quantity }
    });
}

// Remove one product from the cart
function removeItem(cart_id, product_id) {
    return prisma.cart_items.deleteMany({
        where: {
            cart_id,
            product_id
        }
    });
}

// Empty the cart
function clearCart(cart_id) {
    return prisma.cart_items.deleteMany({
        where: { cart_id }
    });
}

// Update the cart modification date
function updateCartTimestamp(cart_id) {
    return prisma.carts.update({
        where: { cart_id },
        data: {
            updated_at: new Date()
        }
    });
}

module.exports = {
    findOrCreateCart,
    findProductById,
    findCartItem,
    addItem,
    updateItemQuantity,
    removeItem,
    clearCart,
    updateCartTimestamp
};