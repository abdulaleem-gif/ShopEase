
"use strict";

let products = [];
let categories = [];

// API endpoints - pending backend confirmation
const PRODUCT_ENDPOINT = "/admin/products";
const CATEGORY_ENDPOINT = "/categories";

const productForm = document.getElementById("productForm");
const productsTable = document.getElementById("productsTable");
const saveProductBtn = document.getElementById("saveProductBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const searchInput = document.getElementById("searchInput");

// Extract API records
function extractRecords(data, key) {
    if (Array.isArray(data)) {
        return data;
    }

    if (Array.isArray(data?.[key])) {
        return data[key];
    }

    throw new Error("Unexpected API response.");
}

// Load categories
async function loadCategories() {
    const data = await apiRequest(CATEGORY_ENDPOINT);

    categories = extractRecords(data, "categories");

    const select = document.getElementById("categoryId");

    select.replaceChildren(
        new Option("Select Category", "")
    );

    categories.forEach(category => {
        const option = new Option(
            category.name,
            category.category_id
        );

        select.appendChild(option);
    });
}

// Load products
async function loadProducts() {
    showTableMessage(
        productsTable,
        6,
        "Loading products..."
    );

    try {
        const data = await apiRequest(PRODUCT_ENDPOINT);

        products = extractRecords(data, "products");

        renderProducts(products);

    } catch (error) {
        products = [];

        showTableMessage(
            productsTable,
            6,
            "Unable to load products."
        );

        throw error;
    }
}

// Get category name
function getCategoryName(categoryId) {
    const category = categories.find(
        item => String(item.category_id) === String(categoryId)
    );

    return category?.name || "—";
}

// Render products
function renderProducts(items) {
    productsTable.replaceChildren();

    if (items.length === 0) {
        showTableMessage(
            productsTable,
            6,
            "No products found."
        );

        return;
    }

    items.forEach(product => {
        const row = document.createElement("tr");

        row.appendChild(createCell(product.product_id));
        row.appendChild(createCell(product.name));

        row.appendChild(
            createCell(getCategoryName(product.category_id))
        );

        const price = Number(product.price);

        row.appendChild(
            createCell(
                Number.isFinite(price)
                    ? price.toFixed(2)
                    : "—"
            )
        );

        row.appendChild(
            createCell(product.stock_quantity)
        );

        const actions = document.createElement("td");

        const editButton = document.createElement("button");

        editButton.type = "button";
        editButton.textContent = "Edit";
        editButton.className = "btn-edit";

        editButton.addEventListener("click", () => {
            editProduct(product);
        });

        const deleteButton = document.createElement("button");

        deleteButton.type = "button";
        deleteButton.textContent = "Delete";
        deleteButton.className = "btn-delete";

        deleteButton.addEventListener("click", () => {
            deleteProduct(product, deleteButton);
        });

        actions.append(editButton, deleteButton);

        row.appendChild(actions);

        productsTable.appendChild(row);
    });
}

// Search products
function searchProducts() {
    const query = searchInput.value
        .trim()
        .toLowerCase();

    const filteredProducts = products.filter(product =>
        String(product.name || "")
            .toLowerCase()
            .includes(query)
    );

    renderProducts(filteredProducts);
}

// Reset form
function resetProductForm() {
    productForm.reset();

    document.getElementById("productId").value = "";

    document.getElementById("formTitle").textContent =
        "Add New Product";

    saveProductBtn.textContent = "Save Product";

    cancelEditBtn.hidden = true;
}

// Edit product
function editProduct(product) {
    document.getElementById("productId").value =
        product.product_id;

    document.getElementById("productName").value =
        product.name || "";

    document.getElementById("categoryId").value =
        product.category_id ?? "";

    document.getElementById("price").value =
        product.price ?? "";

    document.getElementById("stock").value =
        product.stock_quantity ?? "";

    document.getElementById("description").value =
        product.description || "";

    document.getElementById("imageUrl").value =
        product.image_url || "";

    document.getElementById("formTitle").textContent =
        "Edit Product";

    saveProductBtn.textContent = "Update Product";

    cancelEditBtn.hidden = false;

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

// Add or update product
async function saveProduct(event) {
    event.preventDefault();

    if (!checkAdminAccess()) return;

    const id = document.getElementById("productId").value;

    const product = {
        name: document.getElementById("productName")
            .value.trim(),

        category_id: Number(
            document.getElementById("categoryId").value
        ),

        price: Number(
            document.getElementById("price").value
        ),

        stock_quantity: Number(
            document.getElementById("stock").value
        ),

        description: document.getElementById("description")
            .value.trim(),

        image_url: document.getElementById("imageUrl")
            .value.trim()
    };

    // Input validation
    if (!product.name) {
        showStatus("Product name is required.", "error");
        return;
    }

    if (
        !Number.isInteger(product.category_id) ||
        product.category_id <= 0 ||
        !categories.some(category =>
            Number(category.category_id) === product.category_id
        )
    ) {
        showStatus("Select a valid category.", "error");
        return;
    }

    if (
        !Number.isFinite(product.price) ||
        product.price < 0
    ) {
        showStatus("Enter a valid price.", "error");
        return;
    }

    if (
        !Number.isInteger(product.stock_quantity) ||
        product.stock_quantity < 0
    ) {
        showStatus(
            "Enter a valid stock quantity.",
            "error"
        );

        return;
    }

    if (product.image_url) {
        try {
            const url = new URL(product.image_url);

            if (!["http:", "https:"].includes(url.protocol)) {
                throw new Error("Invalid URL");
            }
        } catch {
            showStatus("Enter a valid image URL.", "error");
            return;
        }
    }

    saveProductBtn.disabled = true;

    showStatus(
        id ? "Updating product..." : "Creating product..."
    );

    try {
        const endpoint = id
            ? `${PRODUCT_ENDPOINT}/${encodeURIComponent(id)}`
            : PRODUCT_ENDPOINT;

        await apiRequest(endpoint, {
            method: id ? "PATCH" : "POST",
            body: JSON.stringify(product)
        });

    } catch (error) {
        showStatus(error.message, "error");
        saveProductBtn.disabled = false;
        return;
    }

    resetProductForm();

    try {
        await loadProducts();

        showStatus(
            id
                ? "Product updated successfully."
                : "Product created successfully.",
            "success"
        );

        saveProductBtn.disabled = categories.length === 0;

    } catch {
        showStatus(
            "Product saved, but the product list could not be refreshed.",
            "error"
        );
    }
}

// Delete product
async function deleteProduct(product, button) {
    if (!checkAdminAccess()) return;

    const confirmed = window.confirm(
        `Are you sure you want to delete "${product.name}"?`
    );

    if (!confirmed) return;

    button.disabled = true;

    showStatus("Deleting product...");

    try {
        await apiRequest(
            `${PRODUCT_ENDPOINT}/${encodeURIComponent(product.product_id)}`,
            {
                method: "DELETE"
            }
        );

    } catch (error) {
        showStatus(error.message, "error");
        button.disabled = false;
        return;
    }

    if (
        document.getElementById("productId").value ===
        String(product.product_id)
    ) {
        resetProductForm();
    }

    try {
        await loadProducts();

        showStatus(
            "Product deleted successfully.",
            "success"
        );

    } catch {
        showStatus(
            "Product deleted, but the product list could not be refreshed.",
            "error"
        );
    }
}

// Initialize product management
document.addEventListener("DOMContentLoaded", async () => {
    if (!checkAdminAccess()) return;

    productForm.addEventListener("submit", saveProduct);

    searchInput.addEventListener("input", searchProducts);

    cancelEditBtn.addEventListener(
        "click",
        resetProductForm
    );

    saveProductBtn.disabled = true;

    showStatus("Loading product management data...");

    try {
        await loadCategories();

        await loadProducts();

        saveProductBtn.disabled = categories.length === 0;

        if (categories.length === 0) {
            showStatus(
                "Create a category before adding products."
            );
        } else {
            hideStatus();
        }

    } catch (error) {
        saveProductBtn.disabled = true;

        showStatus(
            `Unable to load management data: ${error.message}`,
            "error"
        );

        showTableMessage(
            productsTable,
            6,
            "Product management data is unavailable."
        );
    }
});
