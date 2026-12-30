
"use strict";

let productOperationPending = false;
let products = [];
let categories = [];

// Confirmed REST API endpoints - KAN-28
const PRODUCT_ENDPOINT = "/products";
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
            category.category_name ?? category.name ?? "Unnamed Category",
            category.category_id
        );

        select.appendChild(option);
    });
}

// Load products
async function loadProducts() {
    showTableMessage(
        productsTable,
        7,
        "Loading products..."
    );

    try {
        const data = await apiRequest(PRODUCT_ENDPOINT);

        products = extractRecords(data, "products");

        searchProducts();

    } catch (error) {
        products = [];

        showTableMessage(
            productsTable,
            7,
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

    return category?.category_name ?? category?.name ?? "—";
}

// Render products
function renderProducts(items) {
    productsTable.replaceChildren();

    if (items.length === 0) {
        showTableMessage(
            productsTable,
            7,
            "No products found."
        );

        return;
    }

    items.forEach(product => {
        const row = document.createElement("tr");

        row.appendChild(createCell(product.product_id));
        row.appendChild(createCell(product.product_name ?? product.name ?? "Unnamed Product"));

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

        row.appendChild(
            createCell(
                product.is_active === true
                    ? "Active"
                    : product.is_active === false
                        ? "Inactive"
                        : "Unknown"
            )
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
        deleteButton.textContent = "Deactivate";
        deleteButton.className = "btn-delete";

        deleteButton.addEventListener("click", () => {
            deleteProduct(product, deleteButton);
        });

        const adminId = getUser()?.user_id;

        if (adminId != null && Number(product.owner_admin_id) === Number(adminId)) {
            actions.append(editButton, deleteButton);
        } else {
            actions.textContent = "Read only";
        }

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
        String(product.product_name ?? product.name ?? "")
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
    if (productOperationPending) return;
    document.getElementById("productId").value =
        product.product_id;

    document.getElementById("productName").value =
        product.product_name ?? product.name ?? "";

    document.getElementById("categoryId").value =
        product.category_id ?? "";

    document.getElementById("price").value =
        product.price ?? "";

    document.getElementById("stock").value =
        product.stock_quantity ?? "";

    document.getElementById("description").value =
        product.description || "";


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

    if (productOperationPending || saveProductBtn.disabled) return;

    productOperationPending = true;

    try {
        await performSaveProduct(event);
    } finally {
        productOperationPending = false;
    }
}

async function performSaveProduct(event) {
    event.preventDefault();

    if (saveProductBtn.disabled) return;

    if (!(await verifyAdminAccess())) return;

    const id = document.getElementById("productId").value;

    const product = {
        product_name: document.getElementById("productName")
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
            .value.trim()
    };

    // Input validation
    if (!product.product_name) {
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
        document.getElementById("price").value.trim() === "" || !Number.isFinite(product.price) ||
        product.price <= 0
    ) {
        showStatus("Enter a valid price.", "error");
        return;
    }

    if (
        document.getElementById("stock").value.trim() === "" || !Number.isSafeInteger(product.stock_quantity) ||
        product.stock_quantity < 0 || product.stock_quantity > 2147483647
    ) {
        showStatus(
            "Enter a valid stock quantity.",
            "error"
        );

        return;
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
            method: id ? "PUT" : "POST",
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
    if (productOperationPending || button.disabled) return;

    productOperationPending = true;

    try {
        await performDeleteProduct(product, button);
    } finally {
        productOperationPending = false;
    }
}

async function performDeleteProduct(product, button) {
    if (!(await verifyAdminAccess())) return;

    const confirmed = window.confirm(
        `Are you sure you want to deactivate "${product.product_name ?? product.name ?? product.product_id}"?`
    );

    if (!confirmed) return;

    button.disabled = true;

    showStatus("Deactivating product...");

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
            "Product deactivated successfully.",
            "success"
        );

    } catch {
        showStatus(
            "Product deactivated, but the product list could not be refreshed.",
            "error"
        );
    }
}

// Initialize product management
document.addEventListener("DOMContentLoaded", async () => {
    if (!(await verifyAdminAccess())) return;

    productForm.addEventListener("submit", saveProduct);

    searchInput.addEventListener("input", searchProducts);

    cancelEditBtn.addEventListener(
        "click",
        () => { if (!productOperationPending) resetProductForm(); }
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
            7,
            "Product management data is unavailable."
        );
    }
});
