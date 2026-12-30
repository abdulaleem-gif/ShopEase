
'use strict';

const API_URL = '/api/products';

let products = [];
let searchTimer;
let loadVersion = 0;

const productsGrid = document.getElementById('products-grid');
const searchInput = document.getElementById('search-input');
const sortSelect = document.getElementById('sort-select');
const productCount = document.getElementById('product-count');

const loadingState = document.getElementById('loading-state');
const errorState = document.getElementById('error-state');
const emptyState = document.getElementById('empty-state');
const retryButton = document.getElementById('retry-button');

// ==============================
// Product Helpers
// ==============================

function getProductName(product) {

    return String(
        product.product_name ||
        product.name ||
        'Unnamed Product'
    );

}

// ==============================
// Load Products
// ==============================

const categoryFilter = document.getElementById('category-filter');
const minPriceInput = document.getElementById('min-price');
const maxPriceInput = document.getElementById('max-price');
const applyFiltersButton = document.getElementById('apply-filters');
const resetFiltersButton = document.getElementById('reset-filters');
const categoryStatus = document.getElementById('category-filter-status');

async function loadCategories() {
    categoryFilter.disabled = true;
    categoryStatus.textContent = 'Loading categories...';

    try {
        const data = await ShopEaseAPI.get('/api/categories');
        const categories = Array.isArray(data)
            ? data
            : data?.categories;

        if (!Array.isArray(categories)) {
            throw new Error('Invalid category response.');
        }

        categoryFilter.replaceChildren(
            new Option('All Categories', '')
        );

        for (const category of categories) {
            const id = Number(category.category_id);

            if (!Number.isSafeInteger(id) || id <= 0) {
                continue;
            }

            categoryFilter.appendChild(
                new Option(
                    String(category.category_name),
                    String(id)
                )
            );
        }

        categoryFilter.disabled = false;
        categoryStatus.textContent = '';
    } catch {
        categoryStatus.textContent =
            'Categories unavailable. Refresh to retry.';
    }
}

function buildProductUrl() {
    const params = new URLSearchParams();
    const query = searchInput.value.trim();
    const min = minPriceInput.value.trim();
    const max = maxPriceInput.value.trim();

    if (
        !minPriceInput.validity.valid ||
        !maxPriceInput.validity.valid
    ) {
        throw new Error('Enter valid non-negative prices.');
    }

    if (min !== '' && max !== '' && Number(min) > Number(max)) {
        throw new Error('Minimum price cannot exceed maximum price.');
    }

    if (query) params.set('search', query);

    if (categoryFilter.value) {
        params.set('category_id', categoryFilter.value);
    }

    if (min !== '') params.set('min_price', min);
    if (max !== '') params.set('max_price', max);

    const queryString = params.toString();

    return queryString
        ? `${API_URL}?${queryString}`
        : API_URL;
}

async function loadProducts() {
    clearTimeout(searchTimer);
    const version = ++loadVersion;


    loadingState.hidden = false;
    errorState.hidden = true;
    emptyState.hidden = true;

    retryButton.disabled = true;

    productsGrid.replaceChildren();
    productCount.textContent = '';

    try {

        const url = buildProductUrl();

        const data = await ShopEaseAPI.get(url);

        if (version !== loadVersion) return;

        const items = Array.isArray(data)
            ? data
            : data?.products;

        if (!Array.isArray(items)) {

            throw new Error(
                'Invalid product response.'
            );

        }

        products = items;

        renderProducts();

    } catch (error) {

        if (version !== loadVersion) return;

        console.error(
            'Unable to load products:',
            error.message
        );

        products = [];

        productsGrid.replaceChildren();

        productCount.textContent = '';

        emptyState.hidden = true;

        errorState.querySelector('p').textContent = error.message || 'Unable to load products.';
        errorState.hidden = false;

    } finally {

        if (version === loadVersion) {

        loadingState.hidden = true;

        retryButton.disabled = false;
        }

    }

}

// ==============================
// Search and Sort
// ==============================

function renderProducts() {

    const filteredProducts = [...products];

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
            getProductName(a).localeCompare(
                getProductName(b)
            )
        );

    }

    productsGrid.replaceChildren();

    productCount.textContent =
        `${filteredProducts.length} product(s) found`;

    emptyState.hidden =
        filteredProducts.length !== 0;

    filteredProducts.forEach(product => {

        productsGrid.appendChild(
            createProductCard(product)
        );

    });

}

// ==============================
// Product Card
// ==============================

function createProductCard(product) {

    const card = document.createElement('article');

    card.className = 'product-card';

    const name = getProductName(product);

    const placeholder = document.createElement('div');

    placeholder.className =
        'product-image-placeholder';

    placeholder.textContent =
        'No Image Available';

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

    // Product name

    const title = document.createElement('h2');

    title.className = 'product-name';

    title.textContent = name;

    // Product description

    const description = document.createElement('p');

    description.className = 'product-description';

    description.textContent = product.description
        ? String(product.description).slice(0, 120)
        : 'No description available.';

    // Product price

    const price = document.createElement('p');

    price.className = 'product-price';

    const amount = Number(product.price);

    price.textContent =
        product.price != null &&
        Number.isFinite(amount)
            ? '$' + amount.toFixed(2)
            : 'Price unavailable';

    // Stock status

    const stock = document.createElement('p');

    stock.className = 'product-stock';

    const stockValue =
        product.stock_quantity ?? product.stock;

    const quantity = Number(stockValue);

    if (
        stockValue == null ||
        !Number.isFinite(quantity)
    ) {

        stock.textContent = 'Stock unavailable';

    } else if (quantity > 0) {

        stock.classList.add('in-stock');

        stock.textContent = 'In Stock';

    } else {

        stock.classList.add('out-of-stock');

        stock.textContent = 'Out of Stock';

    }

    // Product details

    const details = document.createElement('a');

    details.className = 'product-button';

    details.textContent = 'View Details';

    const productId =
        product.product_id ?? product.id;

    if (productId != null) {

        details.href =
            'product-details.html?id=' +
            encodeURIComponent(productId);

    } else {

        details.removeAttribute('href');

        details.textContent =
            'Details unavailable';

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
// Events
// ==============================

searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    loadVersion++;

    loadingState.hidden = false;
    errorState.hidden = true;
    emptyState.hidden = true;
    retryButton.disabled = true;
    productsGrid.replaceChildren();
    productCount.textContent = '';

    searchTimer = setTimeout(loadProducts, 300);
});

sortSelect.addEventListener('change', () => {

    if (loadingState.hidden && errorState.hidden) {

        renderProducts();

    }

});

retryButton.addEventListener('click', loadProducts);

// ==============================
// Initialize Page
// ==============================

applyFiltersButton.addEventListener('click', loadProducts);

categoryFilter.addEventListener('change', loadProducts);

resetFiltersButton.addEventListener('click', () => {
    searchInput.value = '';
    categoryFilter.value = '';
    minPriceInput.value = '';
    maxPriceInput.value = '';
    sortSelect.value = 'default';

    loadProducts();
});

loadCategories();

ShopEaseNavbar.initialize();

loadProducts();
