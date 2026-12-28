
const API_URL = '/api/orders';

const loadingState = document.getElementById('loading-state');
const loginState = document.getElementById('login-state');
const errorState = document.getElementById('error-state');
const emptyState = document.getElementById('empty-state');

const ordersContent = document.getElementById('orders-content');
const ordersList = document.getElementById('orders-list');
const statusFilter = document.getElementById('status-filter');

let orders = [];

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
        ordersContent

    ].forEach(element => {

        element.hidden = true;

    });

    state.hidden = false;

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

    const session = getSession();

    if (!session) {

        showState(loginState);
        return;

    }

    showState(loadingState);

    try {

        const response = await fetch(API_URL, {

            headers: {

                'Authorization':
                    'Bearer ' + session.token

            }

        });

        if (response.status === 401) {

            clearSession();
            updateNavigation();
            showState(loginState);

            return;

        }

        if (!response.ok) {

            throw new Error('Unable to load orders.');

        }

        const data = await response.json();

        const result = Array.isArray(data)
            ? data
            : data?.orders;

        if (!Array.isArray(result)) {

            throw new Error('Invalid orders response.');

        }

        if (getSession()?.token !== session.token) {

            orders = [];
            ordersList.replaceChildren();
            showState(loginState);

            return;

        }

        orders = result;

        if (orders.length === 0) {

            showState(emptyState);
            return;

        }

        renderOrders();

        showState(ordersContent);

    } catch (error) {

        console.error(error);

        if (!getSession()) {

            showState(loginState);

        } else {

            document.getElementById('error-message')
                .textContent = 'Unable to load your orders.';

            showState(errorState);

        }

    }
}

// ==============================
// Render Orders
// ==============================

function renderOrders() {

    const selectedStatus = statusFilter.value;

    const filteredOrders = orders.filter(order => {

        const status = String(
            order.status ??
            order.order_status ??
            'unknown'
        ).toLowerCase();

        return selectedStatus === 'all' ||
               status === selectedStatus;

    });

    ordersList.replaceChildren();

    document.getElementById('orders-count')
        .textContent = `${filteredOrders.length} order(s)`;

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

    const status = String(
        order.status ??
        order.order_status ??
        'unknown'
    ).toLowerCase();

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

    const statusElement = document.createElement('span');

    statusElement.className = 'order-status';

    const allowedStatuses = [

        'pending',
        'processing',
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

    const itemsContainer = document.createElement('div');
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

        const message = document.createElement('p');

        message.textContent =
            'Order item details are unavailable.';

        itemsContainer.appendChild(message);

    }

    // Order Footer

    const footer = document.createElement('div');
    footer.className = 'order-footer';

    const payment = document.createElement('div');
    payment.className = 'order-payment';

    const paymentMethod = document.createElement('p');

    paymentMethod.textContent =
        'Payment Method: ' +
        (
            order.payment_method ??
            order.payment?.payment_method ??
            'Unavailable'
        );

    const paymentStatus = document.createElement('p');

    paymentStatus.textContent =
        'Payment Status: ' +
        (
            order.payment_status ??
            order.payment?.status ??
            'Unavailable'
        );

    payment.append(paymentMethod, paymentStatus);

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

    card.append(header, itemsContainer, footer);

    return card;

}

// ==============================
// Create Order Item
// ==============================

function createOrderItem(item) {

    const product =
        item.product ?? item.products ?? item;

    const name =
        product.name ??
        item.product_name ??
        'Product';

    const row = document.createElement('div');
    row.className = 'order-item';

    // Product Image

    const placeholder = document.createElement('div');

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
        'Quantity: ' + (item.quantity ?? 'Unavailable');

    info.append(title, quantity);

    // Product Price

    const price = document.createElement('span');

    price.className = 'order-item-price';

    const unitPrice = item.unit_price ?? item.price;

    const quantityValue = Number(item.quantity);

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

statusFilter.addEventListener('change', renderOrders);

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
// Retry
// ==============================

document.getElementById('retry-button')
    .addEventListener('click', loadOrders);

// ==============================
// Start Page
// ==============================

updateNavigation();
loadOrders();

setInterval(() => {

    updateNavigation();

    if (!getSession()) {

        orders = [];
        ordersList.replaceChildren();

        showState(loginState);

    }

}, 1000);
