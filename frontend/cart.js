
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

// ==============================
// Authentication
// ==============================

function getSession() {

    try {

        const token = localStorage.getItem('token');

        const user = JSON.parse(
            localStorage.getItem('user')
        );

        if (!token || !user?.full_name) {
            return null;
        }

        const payload = JSON.parse(
            atob(
                token.split('.')[1]
                    .replace(/-/g, '+')
                    .replace(/_/g, '/')
            )
        );

        if (
            typeof payload.exp !== 'number' ||
            payload.exp * 1000 <= Date.now()
        ) {
            return null;
        }

        return { token, user };

    } catch {

        return null;

    }
}

function clearSession() {

    localStorage.removeItem('token');
    localStorage.removeItem('user');

}

function updateNavigation() {

    const session = getSession();

    const login = document.getElementById('login-link');
    const register = document.getElementById('register-link');
    const userName = document.getElementById('user-name');
    const logout = document.getElementById('logout-link');

    login.style.display = session ? 'none' : '';
    register.style.display = session ? 'none' : '';

    userName.hidden = !session;
    logout.hidden = !session;

    userName.style.display = session ? '' : 'none';
    logout.style.display = session ? '' : 'none';

    if (session) {

        userName.textContent =
            'Welcome, ' + session.user.full_name;

    } else {

        clearSession();

    }
}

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

// ==============================
// API Requests
// ==============================

async function apiRequest(url, options = {}) {

    const session = getSession();

    if (!session) {

        clearSession();
        updateNavigation();
        showState(loginState);

        throw new Error('Login required.');

    }

    const response = await fetch(url, {

        ...options,

        headers: {

            'Content-Type': 'application/json',

            'Authorization':
                'Bearer ' + session.token,

            ...options.headers

        }

    });

    if (response.status === 401) {

        clearSession();
        updateNavigation();
        showState(loginState);

        throw new Error('Please login again.');

    }

    if (!response.ok) {

        throw new Error(
            'Request failed. Status: ' + response.status
        );

    }

    if (response.status === 204) {
        return null;
    }

    const text = await response.text();

    return text ? JSON.parse(text) : null;

}

// ==============================
// Load Shopping Cart
// ==============================

async function loadCart() {

    if (!getSession()) {

        showState(loginState);
        return;

    }

    showState(loadingState);

    try {

        const data = await apiRequest(API_URL);

        const result = Array.isArray(data)
            ? data
            : data?.items ??
              data?.cart?.items ??
              data?.cart_items;

        if (!Array.isArray(result)) {

            throw new Error('Invalid cart response.');

        }

        items = result;

        renderCart();

    } catch (error) {

        if (!getSession()) {

            showState(loginState);

        } else {

            document.getElementById('error-message')
                .textContent = 'Unable to load your cart.';

            showState(errorState);

        }

        console.error(error);

    }
}

// ==============================
// Render Cart
// ==============================

function renderCart() {

    cartItems.replaceChildren();

    if (items.length === 0) {

        showState(emptyState);
        return;

    }

    let totalQuantity = 0;
    let totalPrice = 0;

    items.forEach(item => {

        const product = item.product ?? item.products ?? item;

        const quantity = Number(item.quantity);

        const price = Number(
            item.unit_price ?? product.price
        );

        if (
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            !Number.isFinite(price) ||
            price < 0
        ) {
            throw new Error('Invalid cart item data.');
        }

        totalQuantity += quantity;
        totalPrice += price * quantity;

        cartItems.appendChild(
            createCartItem(item, product, quantity, price)
        );

    });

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

    const itemId = item.cart_item_id ?? item.id;

    const card = document.createElement('article');
    card.className = 'cart-item';

    const name = product.name || 'Product';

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
        quantity <= 1 || itemId == null;

    minus.addEventListener('click', () => {

        updateQuantity(itemId, quantity - 1);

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

    const stock = Number(
        product.stock_quantity ?? product.stock
    );

    plus.disabled =
        itemId == null ||
        (Number.isFinite(stock) && quantity >= stock);

    plus.addEventListener('click', () => {

        updateQuantity(itemId, quantity + 1);

    });

    controls.append(minus, value, plus);

    info.append(title, priceElement, controls);

    // Total and Remove Button

    const actions = document.createElement('div');
    actions.className = 'cart-item-actions';

    const total = document.createElement('span');
    total.className = 'cart-item-total';

    total.textContent =
        '$' + (price * quantity).toFixed(2);

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'remove-button';
    remove.textContent = 'Remove';

    remove.disabled = itemId == null;

    remove.setAttribute(
        'aria-label',
        'Remove ' + name + ' from cart'
    );

    remove.addEventListener('click', () => {

        removeItem(itemId);

    });

    actions.append(total, remove);

    card.append(info, actions);

    return card;

}

// ==============================
// Update Quantity
// ==============================

async function updateQuantity(itemId, quantity) {

    if (
        updating ||
        itemId == null ||
        !Number.isInteger(quantity) ||
        quantity < 1
    ) {
        return;
    }

    updating = true;

    cartMessage.textContent = 'Updating cart...';

    try {

        await apiRequest(
            `${API_URL}/items/${encodeURIComponent(itemId)}`,
            {
                method: 'PATCH',

                body: JSON.stringify({
                    quantity: quantity
                })
            }
        );

        await loadCart();

        cartMessage.textContent =
            'Cart quantity updated.';

        cartMessage.className = 'success-message';

    } catch (error) {

        cartMessage.textContent =
            'Unable to update quantity.';

        cartMessage.className = 'error-message';

    } finally {

        updating = false;

    }
}

// ==============================
// Remove Product
// ==============================

async function removeItem(itemId) {

    if (updating || itemId == null) return;

    updating = true;

    cartMessage.textContent = 'Removing product...';

    try {

        await apiRequest(
            `${API_URL}/items/${encodeURIComponent(itemId)}`,
            {
                method: 'DELETE'
            }
        );

        await loadCart();

        cartMessage.textContent =
            'Product removed successfully.';

        cartMessage.className = 'success-message';

    } catch (error) {

        cartMessage.textContent =
            'Unable to remove product.';

        cartMessage.className = 'error-message';

    } finally {

        updating = false;

    }
}

// ==============================
// Logout
// ==============================

document.getElementById('logout-link')
    .addEventListener('click', event => {

        event.preventDefault();

        clearSession();

        window.location.href = 'login.html';

    });

// ==============================
// Start Page
// ==============================

document.getElementById('retry-button')
    .addEventListener('click', loadCart);

updateNavigation();
loadCart();

setInterval(() => {

    updateNavigation();

    if (!getSession()) {

        items = [];
        cartItems.replaceChildren();
        showState(loginState);

    }

}, 1000);
