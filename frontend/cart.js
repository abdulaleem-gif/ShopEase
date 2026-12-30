
'use strict';

const API_URL = '/api/cart';

const loadingState = document.getElementById('loading-state');
const errorState = document.getElementById('error-state');
const emptyState = document.getElementById('empty-state');
const loginState = document.getElementById('login-state');

const cartContent = document.getElementById('cart-content');
const cartItems = document.getElementById('cart-items');
const cartMessage = document.getElementById('cart-message');

let items = [];
let updating = false;
let loadVersion = 0;

// ==============================
// Page States
// ==============================

function showState(state) {

    loadingState.hidden = true;
    errorState.hidden = true;
    emptyState.hidden = true;
    loginState.hidden = true;
    cartContent.hidden = true;

    state.hidden = false;

}

function showLoginState() {

    loadVersion++;

    items = [];

    cartItems.replaceChildren();

    cartMessage.textContent = '';

    ShopEaseNavbar.updateNavigation();

    showState(loginState);

}

// ==============================
// Shared API Wrapper
// ==============================

async function apiRequest(url, options = {}) {

    try {

        return await ShopEaseAPI.request(
            url,
            {
                ...options,
                auth: true
            }
        );

    } catch (error) {

        if (error.status === 401) {

            ShopEaseAuth.clearSession();

            showLoginState();

        }

        throw error;

    }

}

// ==============================
// Load Shopping Cart
// ==============================

async function loadCart() {

    const session = ShopEaseAuth.getSession();

    if (session?.user?.role === 'admin') {
    window.location.replace('/admin/index.html');
    return false;
}

    if (!session) {

        showLoginState();

        return false;

    }

    const version = ++loadVersion;

    showState(loadingState);

    try {

        const data = await apiRequest(API_URL);

        if (version !== loadVersion) {
            return false;
        }

        if (ShopEaseAuth.getToken() !== session.token) {

            showLoginState();

            return false;

        }

        const result = Array.isArray(data)
            ? data
            : data?.items ??
              data?.cart?.items ??
              data?.cart_items;

        if (!Array.isArray(result)) {

            throw new Error('Invalid cart response.');

        }

        items = result;

        renderCart(data.cart);

        return true;

    } catch (error) {

        if (version !== loadVersion) {
            return false;
        }

        items = [];

        cartItems.replaceChildren();

        if (!ShopEaseAuth.isLoggedIn()) {

            showLoginState();

        } else {

            document.getElementById('error-message')
                .textContent = 'Unable to load your cart.';

            showState(errorState);

        }

        console.error(
            'Cart loading failed:',
            error.message
        );

        return false;

    }

}

// ==============================
// Render Cart
// ==============================

function renderCart(cart) {

    cartItems.replaceChildren();

    if (items.length === 0) {

        showState(emptyState);

        return;

    }

    let totalQuantity = 0;
    let totalPrice = 0;

    items.forEach(item => {

        const product =
            item.product ?? item.products ?? item;

        const quantity = Number(item.quantity);

        const priceValue =
            item.unit_price ?? product.price;

        const price = Number(priceValue);

        if (
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            priceValue == null ||
            !Number.isFinite(price) ||
            price < 0
        ) {

            throw new Error('Invalid cart item data.');

        }

        totalQuantity += quantity;

        if (!Number.isFinite(item.line_total) || item.line_total < 0) {
            throw new Error('Invalid line total.');
        }

        totalPrice += item.line_total;

        cartItems.appendChild(
            createCartItem(
                item,
                product,
                quantity,
                price
            )
        );

    });

    if (!Number.isFinite(cart?.subtotal) || cart.subtotal < 0) {
        throw new Error('Invalid cart subtotal.');
    }

    totalPrice = cart.subtotal;

    document.getElementById('cart-count')
        .textContent = `${items.length} product(s)`;

    document.getElementById('total-items')
        .textContent = totalQuantity;

    document.getElementById('subtotal')
        .textContent = '$' + totalPrice.toFixed(2);

    document.getElementById('total-price')
        .textContent = '$' + totalPrice.toFixed(2);

    showState(cartContent);

}

// ==============================
// Create Cart Item
// ==============================

function createCartItem(item, product, quantity, price) {

    const productId = item.product_id;

    const card = document.createElement('article');

    card.className = 'cart-item';

    const name =
        product.product_name ||
        product.name ||
        'Product';

    // Product Image

    const placeholder = document.createElement('div');

    placeholder.className = 'cart-image-placeholder';

    placeholder.textContent = 'No Image';

    if (product.image_url) {

        const image = document.createElement('img');

        image.className = 'cart-item-image';

        image.alt = name;

        image.loading = 'lazy';

        image.addEventListener('error', () => {

            image.replaceWith(placeholder);

        });

        image.src = product.image_url;

        card.appendChild(image);

    } else {

        card.appendChild(placeholder);

    }

    // Product Information

    const info = document.createElement('div');

    const title = document.createElement('h3');

    title.className = 'cart-item-name';

    title.textContent = name;

    const priceElement = document.createElement('p');

    priceElement.className = 'cart-item-price';

    priceElement.textContent = '$' + price.toFixed(2);

    // Quantity Controls

    const controls = document.createElement('div');

    controls.className = 'quantity-controls';

    const minus = document.createElement('button');

    minus.type = 'button';

    minus.className = 'quantity-button';

    minus.textContent = '-';

    minus.setAttribute(
        'aria-label',
        'Decrease quantity of ' + name
    );

    minus.disabled =
        quantity <= 1 || productId == null;

    minus.addEventListener('click', () => {

        updateQuantity(productId, quantity - 1);

    });

    const value = document.createElement('span');

    value.className = 'quantity-value';

    value.textContent = quantity;

    const plus = document.createElement('button');

    plus.type = 'button';

    plus.className = 'quantity-button';

    plus.textContent = '+';

    plus.setAttribute(
        'aria-label',
        'Increase quantity of ' + name
    );

    const stockValue =
        product.stock_quantity ?? product.stock;

    const stock = stockValue == null
        ? NaN
        : Number(stockValue);

    plus.disabled =
        productId == null ||
        product.is_active !== true ||
        !Number.isFinite(stock) ||
        quantity >= stock;

    plus.addEventListener('click', () => {

        updateQuantity(productId, quantity + 1);

    });

    controls.append(minus, value, plus);

    info.append(title, priceElement, controls);

    // Total and Remove Button

    const actions = document.createElement('div');

    actions.className = 'cart-item-actions';

    const total = document.createElement('span');

    total.className = 'cart-item-total';

    total.textContent =
        '$' + item.line_total.toFixed(2);

    const remove = document.createElement('button');

    remove.type = 'button';

    remove.className = 'remove-button';

    remove.textContent = 'Remove';

    remove.disabled = productId == null;

    remove.setAttribute(
        'aria-label',
        'Remove ' + name + ' from cart'
    );

    remove.addEventListener('click', () => {

        removeItem(productId);

    });

    actions.append(total, remove);

    card.append(info, actions);

    return card;

}

// ==============================
// Update Quantity
// ==============================

async function updateQuantity(productId, quantity) {

    if (
        updating ||
        productId == null ||
        !Number.isInteger(quantity) ||
        quantity < 1
    ) {

        return;

    }

    if (!ShopEaseAuth.isLoggedIn()) {

        showLoginState();

        return;

    }

    updating = true;

    cartMessage.className = '';

    cartMessage.textContent = 'Updating cart...';

    try {

        await apiRequest(
            `${API_URL}/items/${encodeURIComponent(productId)}`,
            {
                method: 'PATCH',
                body: JSON.stringify({ quantity })
            }
        );

        const loaded = await loadCart();

        if (loaded) {

            cartMessage.textContent =
                'Cart quantity updated.';

            cartMessage.className =
                'success-message';

        }

    } catch (error) {

        if (ShopEaseAuth.isLoggedIn()) {

            cartMessage.textContent =
                error.message ||
                'Unable to update quantity.';

            cartMessage.className =
                'error-message';

        } else {

            showLoginState();

        }

    } finally {

        updating = false;

    }

}

// ==============================
// Remove Product
// ==============================

async function removeItem(productId) {

    if (updating || productId == null) {
        return;
    }

    if (!ShopEaseAuth.isLoggedIn()) {

        showLoginState();

        return;

    }

    updating = true;

    cartMessage.className = '';

    cartMessage.textContent = 'Removing product...';

    try {

        await apiRequest(
            `${API_URL}/items/${encodeURIComponent(productId)}`,
            {
                method: 'DELETE'
            }
        );

        const loaded = await loadCart();

        if (loaded) {

            cartMessage.textContent =
                'Product removed successfully.';

            cartMessage.className =
                'success-message';

        }

    } catch (error) {

        if (ShopEaseAuth.isLoggedIn()) {

            cartMessage.textContent =
                error.message ||
                'Unable to remove product.';

            cartMessage.className =
                'error-message';

        } else {

            showLoginState();

        }

    } finally {

        updating = false;

    }

}

// ==============================
// Session Monitoring
// ==============================

let previousToken = ShopEaseAuth.getToken();

function checkCartSession() {

    const token = ShopEaseAuth.getToken();

    if (token === previousToken) {
        return;
    }

    previousToken = token;

    items = [];

    cartItems.replaceChildren();

    cartMessage.textContent = '';

    if (!token) {

        showLoginState();

    } else {

        loadCart();

    }

}

// ==============================
// Initialize Page
// ==============================

document.getElementById('retry-button')
    .addEventListener('click', () => {

        if (!updating) {
            loadCart();
        }

    });

ShopEaseNavbar.initialize();

loadCart();

setInterval(checkCartSession, 1000);

window.addEventListener(
    'storage',
    checkCartSession
);

window.addEventListener(
    'pageshow',
    checkCartSession
);
