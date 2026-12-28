
const API_URL = '/api/products';

let products = [];

const productsGrid = document.getElementById('products-grid');
const searchInput = document.getElementById('search-input');
const sortSelect = document.getElementById('sort-select');
const productCount = document.getElementById('product-count');

const loadingState = document.getElementById('loading-state');
const errorState = document.getElementById('error-state');
const emptyState = document.getElementById('empty-state');
const retryButton = document.getElementById('retry-button');

// ==============================
// Load Products from Backend
// ==============================

async function loadProducts() {

    loadingState.hidden = false;
    errorState.hidden = true;
    emptyState.hidden = true;

    productsGrid.replaceChildren();
    productCount.textContent = '';

    try {

        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error('Failed to load products');
        }

        const data = await response.json();

        const items = Array.isArray(data)
            ? data
            : data.products;

        if (!Array.isArray(items)) {
            throw new Error('Invalid product response');
        }

        products = items;

        renderProducts();

    } catch (error) {

        console.error(error);
        products = [];
        errorState.hidden = false;

    } finally {

        loadingState.hidden = true;

    }
}

// ==============================
// Search and Sort
// ==============================

function renderProducts() {

    const searchText = searchInput.value
        .trim()
        .toLowerCase();

    let filteredProducts = products.filter(product => {

        const name = String(product.name || '');

        return name.toLowerCase().includes(searchText);

    });

    const sortValue = sortSelect.value;

    if (sortValue === 'price-low') {

        filteredProducts.sort(
            (a, b) => Number(a.price) - Number(b.price)
        );

    } else if (sortValue === 'price-high') {

        filteredProducts.sort(
            (a, b) => Number(b.price) - Number(a.price)
        );

    } else if (sortValue === 'name') {

        filteredProducts.sort((a, b) =>
            String(a.name || '').localeCompare(
                String(b.name || '')
            )
        );

    }

    productsGrid.replaceChildren();

    productCount.textContent =
        `${filteredProducts.length} product(s) found`;

    emptyState.hidden = filteredProducts.length !== 0;

    filteredProducts.forEach(product => {

        productsGrid.appendChild(
            createProductCard(product)
        );

    });
}

// ==============================
// Create Product Card
// ==============================

function createProductCard(product) {

    const card = document.createElement('article');
    card.className = 'product-card';

    const name = product.name || 'Unnamed Product';

    const placeholder = document.createElement('div');
    placeholder.className = 'product-image-placeholder';
    placeholder.textContent = 'No Image Available';

    if (product.image_url) {

        const image = document.createElement('img');

        image.className = 'product-image';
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
    info.className = 'product-info';

    const title = document.createElement('h2');
    title.className = 'product-name';
    title.textContent = name;

    const description = document.createElement('p');
    description.className = 'product-description';

    description.textContent = product.description
        ? String(product.description).slice(0, 120)
        : 'No description available.';

    const price = document.createElement('p');
    price.className = 'product-price';

    const amount = Number(product.price);

    price.textContent =
        product.price != null && Number.isFinite(amount)
            ? '$' + amount.toFixed(2)
            : 'Price unavailable';

    const stock = document.createElement('p');
    stock.className = 'product-stock';

    const quantity = Number(
        product.stock_quantity ?? product.stock
    );

    if (!Number.isFinite(quantity)) {

        stock.textContent = 'Stock unavailable';

    } else if (quantity > 0) {

        stock.classList.add('in-stock');
        stock.textContent = 'In Stock';

    } else {

        stock.classList.add('out-of-stock');
        stock.textContent = 'Out of Stock';

    }

    const details = document.createElement('a');

    details.className = 'product-button';
    details.textContent = 'View Details';

    const productId = product.product_id ?? product.id;

    if (productId != null) {

        details.href =
            'product-details.html?id=' +
            encodeURIComponent(productId);

    } else {

        details.removeAttribute('href');
        details.textContent = 'Details unavailable';

    }

    info.append(
        title,
        description,
        price,
        stock,
        details
    );

    card.appendChild(info);

    return card;
}

// ==============================
// Authentication Navigation
// ==============================

function updateNavigation() {

    const token = localStorage.getItem('token');

    let user = null;
    let valid = false;

    try {

        user = JSON.parse(localStorage.getItem('user'));

        if (token) {

            const payload = JSON.parse(
                atob(
                    token.split('.')[1]
                        .replace(/-/g, '+')
                        .replace(/_/g, '/')
                )
            );

            valid = payload.exp * 1000 > Date.now();

        }

    } catch {

        valid = false;

    }

    const login = document.getElementById('login-link');
    const register = document.getElementById('register-link');
    const userName = document.getElementById('user-name');
    const logout = document.getElementById('logout-link');

    const loggedIn = Boolean(valid && user?.full_name);

    login.style.display = loggedIn ? 'none' : '';
    register.style.display = loggedIn ? 'none' : '';

    userName.hidden = !loggedIn;
    logout.hidden = !loggedIn;

    userName.style.display = loggedIn ? '' : 'none';
    logout.style.display = loggedIn ? '' : 'none';

    if (loggedIn) {

        userName.textContent = 'Welcome, ' + user.full_name;

    } else {

        localStorage.removeItem('token');
        localStorage.removeItem('user');

    }
}

document.getElementById('logout-link')
    .addEventListener('click', event => {

        event.preventDefault();

        localStorage.removeItem('token');
        localStorage.removeItem('user');

        window.location.href = 'login.html';

    });

// ==============================
// Events
// ==============================

searchInput.addEventListener('input', () => {
    if (loadingState.hidden && errorState.hidden) {
        renderProducts();
    }
});

sortSelect.addEventListener('change', () => {
    if (loadingState.hidden && errorState.hidden) {
        renderProducts();
    }
});

retryButton.addEventListener('click', loadProducts);

// Start Page

updateNavigation();
loadProducts();

setInterval(updateNavigation, 1000);
