
'use strict';

const CART_API = '/api/cart';
const ORDER_API = '/api/orders';
const ORDER_API_AVAILABLE = true;

const loadingState = document.getElementById('loading-state');
const errorState = document.getElementById('error-state');
const emptyState = document.getElementById('empty-state');
const loginState = document.getElementById('login-state');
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
let confirmationPending = false;
let loadVersion = 0;
let checkoutToken = null;

// ==============================
// Page States
// ==============================

function showState(state) {

    [
        loadingState,
        errorState,
        emptyState,
        loginState,
        successState,
        checkoutContent
    ].forEach(element => {

        element.hidden = true;

    });

    state.hidden = false;

}

function showLoginState() {

    loadVersion++;

    cartItems = [];

    checkoutToken = null;

    checkoutForm.reset();

    document.getElementById('checkout-items')
        .replaceChildren();

    placeOrderButton.disabled = true;

    ShopEaseNavbar.updateNavigation();

    showState(loginState);

}

// ==============================
// Load Checkout
// ==============================

async function loadCheckout() {

    if (session?.user?.role === 'admin') {
    window.location.replace('/admin/index.html');
    return;
}

    if (submitting || orderPlaced || confirmationPending) {
        return;
    }

    const session = ShopEaseAuth.getSession();

    if (!session) {

        showLoginState();

        return;

    }

    const version = ++loadVersion;

    checkoutToken = null;

    cartItems = [];

    placeOrderButton.disabled = true;

    showState(loadingState);

    document.getElementById('full-name')
        .value = session.user.full_name || '';

    document.getElementById('email')
        .value = session.user.email || '';

    try {

        const data = await ShopEaseAPI.get(
            CART_API,
            {
                auth: true
            }
        );

        if (version !== loadVersion) {
            return;
        }

        if (ShopEaseAuth.getToken() !== session.token) {

            showLoginState();

            return;

        }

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

        renderOrderSummary(data.cart);

        checkoutToken = session.token;

        showState(checkoutContent);

        const unavailable = cartItems.some(item =>
            item.is_active !== true ||
            !Number.isInteger(item.stock_quantity) ||
            item.quantity > item.stock_quantity
        );

        placeOrderButton.disabled =
            !ORDER_API_AVAILABLE || unavailable;

        checkoutMessage.textContent = unavailable
            ? 'Some products are unavailable. Please update your cart.'
            : !ORDER_API_AVAILABLE
                ? 'Order placement is temporarily disabled pending inventory verification.'
                : '';

        checkoutMessage.className =
            checkoutMessage.textContent ? 'error-message' : '';

    } catch (error) {

        if (version !== loadVersion) {
            return;
        }

        cartItems = [];

        if (
            error.status === 401 ||
            !ShopEaseAuth.isLoggedIn()
        ) {

            showLoginState();

        } else {

            document.getElementById('error-message')
                .textContent =
                    'Unable to load checkout.';

            showState(errorState);

        }

        console.error(
            'Checkout loading failed:',
            error.status || 'Unknown error'
        );

    }

}

// ==============================
// Render Order Summary
// ==============================

function renderOrderSummary(cart) {

    const container =
        document.getElementById('checkout-items');

    container.replaceChildren();

    let totalQuantity = 0;
    let subtotal = 0;

    cartItems.forEach(item => {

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

        subtotal += item.line_total;

        const row = document.createElement('div');

        row.className = 'checkout-item';

        const info = document.createElement('div');

        info.className = 'checkout-item-info';

        const name = document.createElement('p');

        name.className = 'checkout-item-name';

        name.textContent =
            product.product_name ||
            product.name ||
            'Product';

        const quantityElement =
            document.createElement('p');

        quantityElement.className =
            'checkout-item-quantity';

        quantityElement.textContent =
            'Quantity: ' + quantity;

        const priceElement =
            document.createElement('span');

        priceElement.className =
            'checkout-item-price';

        priceElement.textContent =
            '$' + item.line_total.toFixed(2);

        info.append(
            name,
            quantityElement
        );

        row.append(
            info,
            priceElement
        );

        container.appendChild(row);

    });

    if (!Number.isFinite(cart?.subtotal) || cart.subtotal < 0) {
        throw new Error('Invalid cart subtotal.');
    }

    subtotal = cart.subtotal;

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

checkoutForm.addEventListener(
    'submit',
    async event => {

        event.preventDefault();

        if (!ORDER_API_AVAILABLE) return;

        if (
            submitting ||
            orderPlaced ||
            confirmationPending ||
            placeOrderButton.disabled
        ) {

            return;

        }

        const session = ShopEaseAuth.getSession();

        if (!session) {

            showLoginState();

            return;

        }

        if (session.token !== checkoutToken) {

            checkoutForm.reset();

            await loadCheckout();

            return;

        }

        if (cartItems.length === 0) {

            showState(emptyState);

            return;

        }

        const formData = new FormData(checkoutForm);

        const paymentMethod = formData.get('payment_method');

        if (!['cash_on_delivery', 'credit_card'].includes(paymentMethod)) {
            checkoutMessage.textContent = 'Select a valid payment method.';
            checkoutMessage.className = 'error-message';
            return;
        }

        const orderData = {
            payment_method: paymentMethod
        };

        if (paymentMethod === 'credit_card') {
            const result = formData.get('simulation_result');

            if (!['success', 'failure'].includes(result)) {
                checkoutMessage.textContent = 'Select a valid simulation result.';
                checkoutMessage.className = 'error-message';
                return;
            }

            orderData.simulation_result = result;
        }

        let paymentDeclined = false;

        submitting = true;

        placeOrderButton.disabled = true;

        placeOrderButton.textContent =
            'Placing Order...';

        checkoutMessage.textContent = '';

        try {

            const data = await ShopEaseAPI.post(
                ORDER_API,
                orderData,
                {
                    auth: true
                }
            );

            const order = data?.order ?? data;

            const orderId =
                order?.order_id ?? order?.id;

            if (orderId == null) {

                throw new Error(
                    'Order confirmation is unavailable.'
                );

            }

            orderPlaced = true;

            cartItems = [];

            if (
                ShopEaseAuth.getToken() !== session.token
            ) {

                showLoginState();

                return;

            }

            document.getElementById('order-number')
                .textContent = 'Order #' + orderId + ' | Total: ' + '$' + Number(order.total_amount).toFixed(2);

            checkoutForm.reset();

            showState(successState);

        } catch (error) {

            if (
                error.status === 402 &&
                ShopEaseAuth.getToken() === session.token
            ) {
                confirmationPending = false;

                checkoutMessage.textContent =
                    'Simulated payment declined. No order was created.';

                checkoutMessage.className = 'error-message';

                paymentDeclined = true;
                return;
            }

            confirmationPending = true;

            if (
                error.status === 401 ||
                ShopEaseAuth.getToken() !== session.token
            ) {

                showLoginState();

                return;

            }

            checkoutMessage.textContent =
                'Order could not be confirmed. ' +
                'Check your order history before trying again.';

            checkoutMessage.className =
                'error-message';

            const ordersLink =
                document.createElement('a');

            ordersLink.href = 'orders.html';

            ordersLink.textContent = ' View My Orders';

            checkoutMessage.appendChild(ordersLink);

        } finally {

            submitting = false;

            placeOrderButton.textContent =
                'Place Order';

            placeOrderButton.disabled = true;

            if (
                paymentDeclined &&
                ShopEaseAuth.getToken() === session.token
            ) {
                await loadCheckout();

                if (!placeOrderButton.disabled) {
                    checkoutMessage.textContent =
                        'Payment declined. No order was created. You can try again.';
                    checkoutMessage.className = 'error-message';
                }
            }

        }

    }
);

// ==============================
// Session Monitoring
// ==============================

let previousToken = ShopEaseAuth.getToken();

function checkCheckoutSession() {

    if (submitting) {
        return;
    }

    const token = ShopEaseAuth.getToken();

    if (token === previousToken) {
        return;
    }

    previousToken = token;

    checkoutForm.reset();

    checkoutMessage.textContent = '';

    if (!token) {

        showLoginState();

        return;

    }

    if (orderPlaced || confirmationPending) {

        window.location.href = 'orders.html';

        return;

    }

    loadCheckout();

}

// ==============================
// Initialize Page
// ==============================

document.getElementById('retry-button')
    .addEventListener('click', loadCheckout);

ShopEaseNavbar.initialize();

loadCheckout();

setInterval(checkCheckoutSession, 1000);

window.addEventListener(
    'storage',
    checkCheckoutSession
);

window.addEventListener(
    'pageshow',
    checkCheckoutSession
);


// Payment method selection
function updatePaymentOptions() {
    const method = checkoutForm.querySelector(
        'input[name="payment_method"]:checked'
    )?.value;

    const simulated = method === 'credit_card';

    document.getElementById('simulation-options').hidden = !simulated;
    document.getElementById('simulation-result').disabled = !simulated;
}

checkoutForm.addEventListener('change', updatePaymentOptions);

checkoutForm.addEventListener('reset', () => {
    queueMicrotask(updatePaymentOptions);
});

updatePaymentOptions();
