
const API_URL = '/api/products';

const params = new URLSearchParams(window.location.search);
const productId = params.get('id');

const loadingState = document.getElementById('loading-state');
const errorState = document.getElementById('error-state');
const errorMessage = document.getElementById('error-message');
const detailsSection = document.getElementById('product-details');

const quantityInput = document.getElementById('quantity');
const cartButton = document.getElementById('add-to-cart-button');
const cartMessage = document.getElementById('cart-message');

let currentProduct = null;

// ==============================
// Load Product Details
// ==============================

async function loadProduct() {

    loadingState.hidden = false;
    errorState.hidden = true;
    detailsSection.hidden = true;
    currentProduct = null;
    cartButton.disabled = true;

    try {

        if (!productId) {
            throw new Error('Product ID is missing.');
        }

        const response = await fetch(
            `${API_URL}/${encodeURIComponent(productId)}`
        );

        if (response.status === 404) {
            throw new Error('Product not found.');
        }

        if (!response.ok) {
            throw new Error('Unable to load product details.');
        }

        const data = await response.json();

        currentProduct = data.product ?? data;

        if (!currentProduct || !currentProduct.name) {
            throw new Error('Invalid product data.');
        }

        displayProduct(currentProduct);

        detailsSection.hidden = false;

    } catch (error) {

        errorMessage.textContent = error.message;
        errorState.hidden = false;

    } finally {

        loadingState.hidden = true;

    }
}

// ==============================
// Display Product
// ==============================

function displayProduct(product) {

    document.title = product.name + ' | ShopEase';

    document.getElementById('product-name')
        .textContent = product.name;

    document.getElementById('product-category')
        .textContent =
            product.category?.name ??
            product.category_name ??
            'General';

    document.getElementById('product-description')
        .textContent =
            product.description ||
            'No description available.';

    const price = Number(product.price);

    document.getElementById('product-price')
        .textContent =
            product.price != null && Number.isFinite(price)
                ? '$' + price.toFixed(2)
                : 'Price unavailable';

    // Product Image

    const image = document.getElementById('product-image');
    const placeholder =
        document.getElementById('image-placeholder');

    image.hidden = true;
    placeholder.hidden = false;

    if (product.image_url) {

        image.alt = product.name;

        image.onload = () => {
            image.hidden = false;
            placeholder.hidden = true;
        };

        image.onerror = () => {
            image.hidden = true;
            placeholder.hidden = false;
        };

        image.src = product.image_url;
    }

    // Stock Quantity

    const stock = Number(
        product.stock_quantity ?? product.stock
    );

    const stockElement =
        document.getElementById('product-stock');

    const available =
        Number.isInteger(stock) && stock > 0;

    if (available) {

        stockElement.textContent =
            `In Stock (${stock} available)`;

        stockElement.className = 'in-stock';

        quantityInput.max = stock;
        quantityInput.value = 1;
        quantityInput.disabled = false;

        cartButton.disabled = false;

    } else {

        stockElement.textContent =
            Number.isFinite(stock)
                ? 'Out of Stock'
                : 'Stock unavailable';

        stockElement.className = 'out-of-stock';

        quantityInput.disabled = true;
        cartButton.disabled = true;

    }

    document.getElementById('reviews-section')
        .hidden = false;
}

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

        localStorage.removeItem('token');
        localStorage.removeItem('user');

    }
}

// ==============================
// Add Product To Cart
// ==============================

document.getElementById('add-to-cart-form')
    .addEventListener('submit', async event => {

        event.preventDefault();

        cartMessage.textContent = '';

        const session = getSession();

        if (!session) {

            window.location.href = 'login.html';
            return;

        }

        if (!currentProduct) return;

        const quantity = Number(quantityInput.value);

        const stock = Number(
            currentProduct.stock_quantity ??
            currentProduct.stock
        );

        if (
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            !Number.isFinite(stock) ||
            quantity > stock
        ) {

            cartMessage.textContent = 'Invalid quantity.';
            cartMessage.className = 'error-message';
            return;

        }

        cartButton.disabled = true;
        cartButton.textContent = 'Adding...';

        try {

            const response = await fetch('/api/cart/items', {

                method: 'POST',

                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + session.token
                },

                body: JSON.stringify({

                    product_id:
                        currentProduct.product_id ??
                        currentProduct.id ??
                        productId,

                    quantity: quantity

                })

            });

            if (response.status === 401) {

                localStorage.removeItem('token');
                localStorage.removeItem('user');

                window.location.href = 'login.html';
                return;

            }

            if (!response.ok) {
                throw new Error('Unable to add product to cart.');
            }

            cartMessage.textContent =
                'Product added to cart successfully!';

            cartMessage.className = 'success-message';

        } catch (error) {

            cartMessage.textContent = error.message;
            cartMessage.className = 'error-message';

        } finally {

            cartButton.disabled = false;
            cartButton.textContent = 'Add to Cart';

        }

    });

// ==============================
// Logout
// ==============================

document.getElementById('logout-link')
    .addEventListener('click', event => {

        event.preventDefault();

        localStorage.removeItem('token');
        localStorage.removeItem('user');

        window.location.href = 'login.html';

    });

// ==============================
// Start Page
// ==============================

document.getElementById('retry-button')
    .addEventListener('click', loadProduct);

updateNavigation();
loadProduct();

setInterval(updateNavigation, 1000);
