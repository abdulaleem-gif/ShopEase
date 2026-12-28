
const CART_API = '/api/cart';
const ORDER_API = '/api/orders';

const loadingState = document.getElementById('loading-state');
const loginState = document.getElementById('login-state');
const errorState = document.getElementById('error-state');
const emptyState = document.getElementById('empty-state');
const successState = document.getElementById('success-state');

const checkoutContent =
    document.getElementById('checkout-content');

const checkoutForm =
    document.getElementById('checkout-form');

const placeOrderButton =
    document.getElementById('place-order-button');

const checkoutMessage =
    document.getElementById('checkout-message');

let cartItems = [];
let submitting = false;
let orderPlaced = false;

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

    [
        loadingState,
        loginState,
        errorState,
        emptyState,
        successState,
        checkoutContent

    ].forEach(element => {

        element.hidden = true;

    });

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

    const text = await response.text();

    return text ? JSON.parse(text) : null;

}

// ==============================
// Load Checkout
// ==============================

async function loadCheckout() {

    if (submitting || orderPlaced) return;

    const session = getSession();

    placeOrderButton.disabled = true;

    if (!session) {

        showState(loginState);
        return;

    }

    showState(loadingState);

    // Fill customer information

    document.getElementById('full-name')
        .value = session.user.full_name || '';

    document.getElementById('email')
        .value = session.user.email || '';

    try {

        const data = await apiRequest(CART_API);

        const result = Array.isArray(data)
            ? data
            : data?.items ??
              data?.cart?.items ??
              data?.cart_items;

        if (!Array.isArray(result)) {

            throw new Error('Invalid cart response.');

        }

        cartItems = result;

        if (cartItems.length === 0) {

            showState(emptyState);
            return;

        }

        renderOrderSummary();

        showState(checkoutContent);

        placeOrderButton.disabled = false;

    } catch (error) {

        console.error(error);

        if (!getSession()) {

            showState(loginState);

        } else {

            document.getElementById('error-message')
                .textContent = 'Unable to load checkout.';

            showState(errorState);

        }

    }
}

// ==============================
// Render Order Summary
// ==============================

function renderOrderSummary() {

    const container =
        document.getElementById('checkout-items');

    container.replaceChildren();

    let totalQuantity = 0;
    let subtotal = 0;

    cartItems.forEach(item => {

        const product =
            item.product ?? item.products ?? item;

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
        subtotal += price * quantity;

        const row = document.createElement('div');
        row.className = 'checkout-item';

        const info = document.createElement('div');
        info.className = 'checkout-item-info';

        const name = document.createElement('p');
        name.className = 'checkout-item-name';
        name.textContent = product.name || 'Product';

        const quantityElement = document.createElement('p');

        quantityElement.className =
            'checkout-item-quantity';

        quantityElement.textContent =
            'Quantity: ' + quantity;

        const priceElement = document.createElement('span');

        priceElement.className = 'checkout-item-price';

        priceElement.textContent =
            '$' + (price * quantity).toFixed(2);

        info.append(name, quantityElement);

        row.append(info, priceElement);

        container.appendChild(row);

    });

    document.getElementById('total-items')
        .textContent = totalQuantity;

    document.getElementById('subtotal')
        .textContent = '$' + subtotal.toFixed(2);

    document.getElementById('shipping-price')
        .textContent = 'Pending';

    document.getElementById('total-price')
        .textContent = '$' + subtotal.toFixed(2);

}

// ==============================
// Place Order
// ==============================

checkoutForm.addEventListener('submit', async event => {

    event.preventDefault();

    if (submitting || orderPlaced) return;

    if (!getSession()) {

        showState(loginState);
        return;

    }

    if (cartItems.length === 0) {

        showState(emptyState);
        return;

    }

    if (!checkoutForm.reportValidity()) return;

    const formData = new FormData(checkoutForm);

    const orderData = {

        full_name: String(
            formData.get('full_name') || ''
        ).trim(),

        email: String(
            formData.get('email') || ''
        ).trim(),

        phone: String(
            formData.get('phone') || ''
        ).trim(),

        city: String(
            formData.get('city') || ''
        ).trim(),

        shipping_address: String(
            formData.get('shipping_address') || ''
        ).trim(),

        notes: String(
            formData.get('notes') || ''
        ).trim(),

        payment_method: formData.get('payment_method')

    };

    if (
        !orderData.full_name ||
        !orderData.email ||
        !orderData.phone ||
        !orderData.city ||
        !orderData.shipping_address ||
        orderData.payment_method !== 'cash_on_delivery'
    ) {

        checkoutMessage.textContent =
            'Please complete all required fields.';

        checkoutMessage.className = 'error-message';

        return;

    }

    submitting = true;

    placeOrderButton.disabled = true;
    placeOrderButton.textContent = 'Placing Order...';

    checkoutMessage.textContent = '';

    try {

        const data = await apiRequest(ORDER_API, {

            method: 'POST',

            body: JSON.stringify(orderData)

        });

        const order = data?.order ?? data;

        const orderId =
            order?.order_id ?? order?.id;

        if (orderId == null) {

            throw new Error(
                'Order confirmation is unavailable.'
            );

        }

        orderPlaced = true;

        document.getElementById('order-number')
            .textContent = 'Order #' + orderId;

        cartItems = [];

        showState(successState);

    } catch (error) {

        console.error(error);

        checkoutMessage.textContent =
            'Order could not be confirmed. ' +
            'Check your order history before trying again.';

        checkoutMessage.className = 'error-message';

        // Prevent accidental duplicate submissions.
        // Reconcile order status before another attempt.

    } finally {

        submitting = false;

        placeOrderButton.textContent = 'Place Order';

        placeOrderButton.disabled = true;

    }

});

// ==============================
// Logout
// ==============================

document.getElementById('logout-link')
    .addEventListener('click', event => {

        event.preventDefault();

        if (submitting) return;

        clearSession();

        window.location.href = 'login.html';

    });

// ==============================
// Start Page
// ==============================

document.getElementById('retry-button')
    .addEventListener('click', loadCheckout);

updateNavigation();
loadCheckout();

setInterval(() => {

    updateNavigation();

    if (!getSession() && !submitting && !orderPlaced) {

        placeOrderButton.disabled = true;

        showState(loginState);

    }

}, 1000);
