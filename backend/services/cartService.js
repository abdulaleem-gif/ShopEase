const { calculateUnitPrice, formatCents } = require('./pricingService');

const cartRepository = require('../repositories/cartRepository');

function createError(message, status) {
    const error = new Error(message);
    error.status = status;
    return error;
}

// Validate customer ID
function validateCustomerId(id) {
    const customer_id = Number(id);

    if (!Number.isSafeInteger(customer_id) || customer_id <= 0) {
        throw createError('Invalid customer ID', 400);
    }

    return customer_id;
}

// Validate product ID
function validateProductId(id) {
    const product_id = Number(id);

    if (!Number.isSafeInteger(product_id) || product_id <= 0) {
        throw createError('Invalid product ID', 400);
    }

    return product_id;
}

// Validate quantity
function validateQuantity(value) {
    const quantity = Number(value);

    if (!Number.isSafeInteger(quantity) || quantity <= 0) {
        throw createError(
            'Quantity must be a positive integer',
            400
        );
    }

    return quantity;
}


// Format cart and calculate totals
function formatCart(cart) {
    let subtotalCents = 0n;
    const items = cart.cart_items.map((item) => {
        const unitCents = calculateUnitPrice(item.products);

        const price = Number(formatCents(unitCents));

        const lineCents = unitCents * BigInt(item.quantity);

        subtotalCents += lineCents;

        const line_total = Number(formatCents(lineCents));

        return {
            cart_item_id: item.cart_item_id,
            product_id: item.product_id,
            product_name: item.products.product_name,
            description: item.products.description,
            unit_price: price,
            quantity: item.quantity,
            stock_quantity: item.products.stock_quantity,
            is_active: item.products.is_active,
            line_total
        };
    });

    const subtotal = Number(formatCents(subtotalCents));

    const total_quantity = items.reduce(
        (total, item) => total + item.quantity,
        0
    );

    return {
        cart_id: cart.cart_id,
        customer_id: cart.customer_id,
        items,
        total_items: items.length,
        total_quantity,
        subtotal,
        created_at: cart.created_at,
        updated_at: cart.updated_at
    };
}

// Get customer's cart
async function getCart(customerId) {
    const customer_id = validateCustomerId(customerId);

    const cart = await cartRepository.findOrCreateCart(customer_id);

    return formatCart(cart);
}

// Add product to cart
async function addItem(customerId, productId, input) {
    const customer_id = validateCustomerId(customerId);
    const product_id = validateProductId(productId);
    const quantity = validateQuantity(input?.quantity);

    const product = await cartRepository.findProductById(product_id);

    if (!product || !product.is_active) {
        throw createError('Product not found or unavailable', 404);
    }

    const cart = await cartRepository.findOrCreateCart(customer_id);

    const existingItem = await cartRepository.findCartItem(
        cart.cart_id,
        product_id
    );

    const newQuantity = (existingItem?.quantity || 0) + quantity;

    if (newQuantity > product.stock_quantity) {
        throw createError(
            'Requested quantity exceeds available stock',
            409
        );
    }

    await cartRepository.addItem(
        cart.cart_id,
        product_id,
        quantity
    );

    await cartRepository.updateCartTimestamp(cart.cart_id);

    return getCart(customer_id);
}

// Update product quantity
async function updateItemQuantity(customerId, productId, input) {
    const customer_id = validateCustomerId(customerId);
    const product_id = validateProductId(productId);
    const quantity = validateQuantity(input?.quantity);

    const cart = await cartRepository.findOrCreateCart(customer_id);

    const existingItem = await cartRepository.findCartItem(
        cart.cart_id,
        product_id
    );

    if (!existingItem) {
        throw createError('Cart item not found', 404);
    }

    const product = await cartRepository.findProductById(product_id);

    if (!product || !product.is_active) {
        throw createError('Product not found or unavailable', 404);
    }

    if (quantity > product.stock_quantity) {
        throw createError(
            'Requested quantity exceeds available stock',
            409
        );
    }

    await cartRepository.updateItemQuantity(
        cart.cart_id,
        product_id,
        quantity
    );

    await cartRepository.updateCartTimestamp(cart.cart_id);

    return getCart(customer_id);
}

// Remove one product from cart
async function removeItem(customerId, productId) {
    const customer_id = validateCustomerId(customerId);
    const product_id = validateProductId(productId);

    const cart = await cartRepository.findOrCreateCart(customer_id);

    const existingItem = await cartRepository.findCartItem(
        cart.cart_id,
        product_id
    );

    if (!existingItem) {
        throw createError('Cart item not found', 404);
    }

    await cartRepository.removeItem(cart.cart_id, product_id);

    await cartRepository.updateCartTimestamp(cart.cart_id);

    return getCart(customer_id);
}

// Remove all products from cart
async function clearCart(customerId) {
    const customer_id = validateCustomerId(customerId);

    const cart = await cartRepository.findOrCreateCart(customer_id);

    await cartRepository.clearCart(cart.cart_id);

    await cartRepository.updateCartTimestamp(cart.cart_id);

    return getCart(customer_id);
}

module.exports = {
    getCart,
    addItem,
    updateItemQuantity,
    removeItem,
    clearCart
};
