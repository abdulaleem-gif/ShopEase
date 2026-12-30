
'use strict';

const API_URL = '/api/orders';

const loadingState = document.getElementById('loading-state');
const loginState = document.getElementById('login-state');
const errorState = document.getElementById('error-state');
const emptyState = document.getElementById('empty-state');

const ordersContent = document.getElementById('orders-content');
const ordersList = document.getElementById('orders-list');
const statusFilter = document.getElementById('status-filter');

let orders = [];
let loadVersion = 0;

// ==============================
// Page States
// ==============================

function showState(state) {

    [
        loadingState,
        loginState,
        errorState,
        emptyState,
        ordersContent
    ].forEach(element => {

        element.hidden = true;

    });

    state.hidden = false;

}

function clearOrders() {

    orders = [];

    ordersList.replaceChildren();

    document.getElementById('orders-count')
        .textContent = '0 order(s)';

}

function showLoginState() {

    loadVersion++;

    clearOrders();

    ShopEaseNavbar.updateNavigation();

    showState(loginState);

}

// ==============================
// Format Price
// ==============================

function formatPrice(value) {

    const price = Number(value);

    return value != null &&
           value !== '' &&
           Number.isFinite(price) &&
           price >= 0

        ? '$' + price.toFixed(2)

        : 'Unavailable';

}

// ==============================
// Format Date
// ==============================

function formatDate(value) {

    if (!value) {

        return 'Date unavailable';

    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {

        return 'Date unavailable';

    }

    return date.toLocaleDateString('en-US', {

        year: 'numeric',
        month: 'long',
        day: 'numeric'

    });

}

// ==============================
// Load Orders
// ==============================

async function loadOrders() {

    const session = ShopEaseAuth.getSession();

    if (session?.user?.role === 'admin') {
    window.location.replace('/admin/index.html');
    return;
}

    if (!session) {

        showLoginState();

        return;

    }

    const version = ++loadVersion;

    clearOrders();

    showState(loadingState);

    try {

        const data = await ShopEaseAPI.get(
            API_URL,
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
            : data?.orders;

        if (!Array.isArray(result)) {

            throw new Error(
                'Invalid orders response.'
            );

        }

        orders = result;

        if (orders.length === 0) {

            showState(emptyState);

            return;

        }

        renderOrders();

        showState(ordersContent);

    } catch (error) {

        if (version !== loadVersion) {
            return;
        }

        clearOrders();

        if (
            error.status === 401 ||
            !ShopEaseAuth.isLoggedIn()
        ) {

            showLoginState();

        } else {

            document.getElementById('error-message')
                .textContent =
                    'Unable to load your orders.';

            showState(errorState);

        }

        console.error(
            'Orders loading failed:',
            error.status || 'Unknown error'
        );

    }

}

// ==============================
// Order Status
// ==============================

function getOrderStatus(order) {

    return String(
        order.status ??
        order.order_status ??
        'unknown'
    ).trim().toLowerCase();

}

// ==============================
// Render Orders
// ==============================

function renderOrders() {

    const selectedStatus = statusFilter.value;

    const filteredOrders = orders.filter(order => {

        const status = getOrderStatus(order);

        return selectedStatus === 'all' ||
               status === selectedStatus;

    });

    ordersList.replaceChildren();

    document.getElementById('orders-count')
        .textContent =
            `${filteredOrders.length} order(s)`;

    document.getElementById('filter-empty')
        .hidden = filteredOrders.length !== 0;

    filteredOrders.forEach(order => {

        ordersList.appendChild(
            createOrderCard(order)
        );

    });

}

// ==============================
// Create Order Card
// ==============================

function createOrderCard(order) {

    const orderId =
        order.order_id ?? order.id;

    const status = getOrderStatus(order);

    const card = document.createElement('article');

    card.className = 'order-card';

    // Order Header

    const header = document.createElement('div');

    header.className = 'order-header';

    const info = document.createElement('div');

    const id = document.createElement('h2');

    id.className = 'order-id';

    id.textContent = orderId != null
        ? 'Order #' + orderId
        : 'Order';

    const date = document.createElement('p');

    date.className = 'order-date';

    date.textContent = formatDate(
        order.order_date ?? order.created_at
    );

    info.append(id, date);

    // Order Status

    const statusElement =
        document.createElement('span');

    statusElement.className = 'order-status';

    const allowedStatuses = [

        'pending',
        'confirmed',
        'shipped',
        'delivered',
        'cancelled'

    ];

    if (allowedStatuses.includes(status)) {

        statusElement.classList.add(
            'status-' + status
        );

    }

    statusElement.textContent = status;

    header.append(info, statusElement);

    // Order Products

    const itemsContainer =
        document.createElement('div');

    itemsContainer.className = 'order-items';

    const items =
        order.items ??
        order.order_items ??
        [];

    if (Array.isArray(items) && items.length > 0) {

        items.forEach(item => {

            itemsContainer.appendChild(
                createOrderItem(item)
            );

        });

    } else {

        const detailsButton = document.createElement('button');

        detailsButton.type = 'button';
        detailsButton.className = 'product-button';
        detailsButton.textContent = 'View Order Details';

        detailsButton.addEventListener('click', async () => {
            const token = ShopEaseAuth.getToken();

            if (!token) {
                showLoginState();
                return;
            }

            detailsButton.disabled = true;
            detailsButton.textContent = 'Loading...';

            try {
                const data = await ShopEaseAPI.get(
                    `${API_URL}/${encodeURIComponent(orderId)}`,
                    { auth: true }
                );

                if (ShopEaseAuth.getToken() !== token) {
                    return;
                }

                const details = data?.order;

                if (!Array.isArray(details?.order_items)) {
                    throw new Error('Invalid order details.');
                }

                itemsContainer.replaceChildren();

                details.order_items.forEach(item => {
                    itemsContainer.appendChild(
                        createOrderItem(item)
                    );
                });

                if (details.order_items.length === 0) {
                    itemsContainer.textContent = 'No order items.';
                }

            } catch (error) {
                if (error.status === 401) {
                    showLoginState();
                    return;
                }

                detailsButton.textContent = 'Retry Order Details';
                detailsButton.disabled = false;
            }
        });

        itemsContainer.appendChild(detailsButton);

    }

    // Order Footer

    const footer = document.createElement('div');

    footer.className = 'order-footer';

    const payment = document.createElement('div');

    payment.className = 'order-payment';

    const paymentData = Array.isArray(order.payments)
        ? order.payments[0]
        : order.payments ?? order.payment;

    const paymentMethod = document.createElement('p');

    const method = paymentData?.payment_method
        ?? order.payment_method;

    const methodLabels = {
        cash_on_delivery: 'Cash on Delivery',
        credit_card: 'Credit Card (Simulated)'
    };

    paymentMethod.textContent =
        'Payment Method: ' +
        (methodLabels[method] ?? method ?? 'Unavailable');

    const paymentStatus = document.createElement('p');

    const currentPaymentStatus =
        paymentData?.payment_status ??
        order.payment_status ??
        'Unavailable';

    paymentStatus.textContent =
        'Payment Status: ' + currentPaymentStatus;

    payment.append(
        paymentMethod,
        paymentStatus
    );

    // Total Price

    const total = document.createElement('div');

    total.className = 'order-total';

    total.textContent = 'Total: ';

    const amount = document.createElement('span');

    amount.className = 'order-total-amount';

    amount.textContent = formatPrice(
        order.total_amount ??
        order.total_price ??
        order.total
    );

    total.appendChild(amount);

    footer.append(payment, total);

    card.append(
        header,
        itemsContainer,
        footer
    );

    return card;

}

// ==============================
// Create Order Item
// ==============================

function createOrderItem(item) {

    const product =
        item.product ?? item.products ?? item;

    const name =
        item.product_name ??
        product.product_name ??
        product.name ??
        'Product';

    const row = document.createElement('div');

    row.className = 'order-item';

    // Product Image

    const placeholder =
        document.createElement('div');

    placeholder.className =
        'order-image-placeholder';

    placeholder.textContent = 'No Image';

    if (product.image_url) {

        const image = document.createElement('img');

        image.className = 'order-item-image';

        image.alt = name;

        image.loading = 'lazy';

        image.addEventListener('error', () => {

            image.replaceWith(placeholder);

        });

        image.src = product.image_url;

        row.appendChild(image);

    } else {

        row.appendChild(placeholder);

    }

    // Product Information

    const info = document.createElement('div');

    const title = document.createElement('h3');

    title.className = 'order-item-name';

    title.textContent = name;

    const quantity = document.createElement('p');

    quantity.className = 'order-item-quantity';

    quantity.textContent =
        'Quantity: ' +
        (item.quantity ?? 'Unavailable');

    info.append(title, quantity);

    // Product Price

    const price = document.createElement('span');

    price.className = 'order-item-price';

    const unitPrice =
        item.unit_price ?? item.price;

    const quantityValue =
        Number(item.quantity);

    const lineTotal =
        item.subtotal ??
        item.total_price ??
        (
            unitPrice != null &&
            unitPrice !== '' &&
            Number.isInteger(quantityValue) &&
            quantityValue > 0

                ? Number(unitPrice) * quantityValue

                : null
        );

    price.textContent = formatPrice(lineTotal);

    row.append(info, price);

    return row;

}

// ==============================
// Filter Orders
// ==============================

statusFilter.addEventListener('change', () => {

    if (!ShopEaseAuth.isLoggedIn()) {

        showLoginState();

        return;

    }

    if (!ordersContent.hidden) {

        renderOrders();

    }

});

// ==============================
// Session Monitoring
// ==============================

let previousToken = ShopEaseAuth.getToken();

function checkOrdersSession() {

    const token = ShopEaseAuth.getToken();

    if (token === previousToken) {
        return;
    }

    previousToken = token;

    clearOrders();

    statusFilter.value = 'all';

    if (!token) {

        showLoginState();

    } else {

        loadOrders();

    }

}

// ==============================
// Retry
// ==============================

document.getElementById('retry-button')
    .addEventListener('click', loadOrders);

// ==============================
// Initialize Page
// ==============================

ShopEaseNavbar.initialize();

loadOrders();

setInterval(checkOrdersSession, 1000);

window.addEventListener(
    'storage',
    checkOrdersSession
);

window.addEventListener(
    'pageshow',
    checkOrdersSession
);
