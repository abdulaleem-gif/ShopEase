
'use strict';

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
let addingToCart = false;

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

function getProductStock(product) {

    const value =
        product.stock_quantity ?? product.stock;

    return value == null
        ? NaN
        : Number(value);

}

// ==============================
// Load Product Details
// ==============================

async function loadProduct() {

    loadingState.hidden = false;
    errorState.hidden = true;
    detailsSection.hidden = true;

    currentProduct = null;

    cartButton.disabled = true;

    quantityInput.disabled = true;

    try {

        if (!productId) {

            throw new Error(
                'Product ID is missing.'
            );

        }

        const data = await ShopEaseAPI.get(
            `${API_URL}/${encodeURIComponent(productId)}`
        );

        const product = data?.product ?? data;

        if (
            !product ||
            !(product.product_name || product.name)
        ) {

            throw new Error(
                'Invalid product data.'
            );

        }

        currentProduct = product;

        displayProduct(currentProduct);

        detailsSection.hidden = false;

    } catch (error) {

        currentProduct = null;

        cartButton.disabled = true;

        quantityInput.disabled = true;

        errorMessage.textContent =
            error.status === 404
                ? 'Product not found or unavailable.'
                : error.message ||
                  'Unable to load product details.';

        errorState.hidden = false;

    } finally {

        loadingState.hidden = true;

    }

}

// ==============================
// Display Product
// ==============================

function displayProduct(product) {

    const name = getProductName(product);

    document.title = name + ' | ShopEase';

    document.getElementById('product-name')
        .textContent = name;

    document.getElementById('product-category')
        .textContent =
            product.categories?.category_name ??
            product.category?.category_name ??
            product.category?.name ??
            product.category_name ??
            'General';

    document.getElementById('product-description')
        .textContent =
            product.description ||
            'No description available.';

    // Product Price

    const price = Number(product.price);

    document.getElementById('product-price')
        .textContent =
            product.price != null &&
            Number.isFinite(price)
                ? '$' + price.toFixed(2)
                : 'Price unavailable';

    // Product Image

    const image =
        document.getElementById('product-image');

    const placeholder =
        document.getElementById('image-placeholder');

    image.onload = null;
    image.onerror = null;

    image.removeAttribute('src');

    image.hidden = true;

    placeholder.hidden = false;

    if (product.image_url) {

        image.alt = name;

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

    const stock = getProductStock(product);

    const stockElement =
        document.getElementById('product-stock');

    const available =
        product.is_active === true && Number.isInteger(stock) && stock > 0;

    if (available) {

        stockElement.textContent =
            `In Stock (${stock} available)`;

        stockElement.className = 'in-stock';

        quantityInput.max = stock;

        quantityInput.value = 1;

        quantityInput.disabled = false;

        cartButton.disabled = addingToCart;

    } else {

        stockElement.textContent =
            Number.isInteger(stock) && stock === 0
                ? 'Out of Stock'
                : 'Stock unavailable';

        stockElement.className = 'out-of-stock';

        quantityInput.disabled = true;

        cartButton.disabled = true;

    }

    // Reviews Section

    document.getElementById('reviews-section')
        .hidden = false;

}

// ==============================
// Add Product To Cart
// ==============================

document.getElementById('add-to-cart-form')
    .addEventListener('submit', async event => {

        event.preventDefault();

       if (ShopEaseAuth.getUser()?.role === 'admin') {

    cartMessage.textContent =
        'Shopping cart is available to customers only.';

    cartMessage.className = 'error-message';

    return;
} 

        if (addingToCart || cartButton.disabled) {
            return;
        }

        cartMessage.textContent = '';

        if (!ShopEaseAuth.isLoggedIn()) {

            ShopEaseAuth.clearSession();

            window.location.href = 'login.html';

            return;

        }

        if (!currentProduct || currentProduct.is_active !== true) {
            return;
        }

        const quantity = Number(quantityInput.value);

        const stock = getProductStock(currentProduct);

        if (
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            !Number.isInteger(stock) ||
            quantity > stock
        ) {

            cartMessage.textContent =
                'Invalid quantity.';

            cartMessage.className =
                'error-message';

            return;

        }

        addingToCart = true;

        cartButton.disabled = true;

        cartButton.textContent = 'Adding...';

        try {

            await ShopEaseAPI.post(
                '/api/cart/items',
                {
                    product_id:
                        currentProduct.product_id ??
                        currentProduct.id ??
                        productId,

                    quantity
                },
                {
                    auth: true
                }
            );

            cartMessage.textContent =
                'Product added to cart successfully!';

            cartMessage.className =
                'success-message';

        } catch (error) {

            if (error.status === 401) {

                ShopEaseAuth.clearSession();

                ShopEaseNavbar.updateNavigation();

                window.location.href = 'login.html';

                return;

            }

            cartMessage.textContent =
                error.message ||
                'Unable to add product to cart.';

            cartMessage.className =
                'error-message';

        } finally {

            addingToCart = false;

            const availableStock = currentProduct
                ? getProductStock(currentProduct)
                : NaN;

            cartButton.disabled =
                currentProduct?.is_active !== true ||
                !Number.isInteger(availableStock) ||
                availableStock <= 0;

            cartButton.textContent =
                'Add to Cart';

        }

    });

// ==============================
// Retry Button
// ==============================

document.getElementById('retry-button')
    .addEventListener('click', loadProduct);

// ==============================
// Initialize Page
// ==============================

ShopEaseNavbar.initialize();

loadProduct();
