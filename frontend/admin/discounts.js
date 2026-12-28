
"use strict";

// API endpoints - pending backend confirmation
const DISCOUNT_ENDPOINT = "/admin/discounts";
const PRODUCT_ENDPOINT = "/admin/products";

let discounts = [];
let products = [];

const discountForm = document.getElementById("discountForm");
const discountsTable = document.getElementById("discountsTable");
const saveDiscountBtn = document.getElementById("saveDiscountBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const searchInput = document.getElementById("searchInput");

// Extract records from API response
function extractRecords(data, key) {
    if (Array.isArray(data)) {
        return data;
    }

    if (Array.isArray(data?.[key])) {
        return data[key];
    }

    throw new Error("Unexpected API response.");
}

// Load products
async function loadProducts() {
    const data = await apiRequest(PRODUCT_ENDPOINT);

    products = extractRecords(data, "products");

    const select = document.getElementById("productId");

    select.replaceChildren(
        new Option("Select Product", "")
    );

    products.forEach(product => {
        select.appendChild(
            new Option(
                product.name,
                product.product_id
            )
        );
    });
}

// Get product name
function getProductName(productId) {
    const product = products.find(
        item => String(item.product_id) === String(productId)
    );

    return product?.name || "Unknown Product";
}

// Convert date to input format
function toInputDate(value) {
    if (!value) return "";

    const date = String(value).slice(0, 10);

    return /^\d{4}-\d{2}-\d{2}$/.test(date)
        ? date
        : "";
}

// Get today's local date
function getToday() {
    const date = new Date();

    const year = date.getFullYear();

    const month = String(
        date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        date.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// Calculate discount status
function getDiscountStatus(discount) {
    const today = getToday();

    const start = toInputDate(discount.start_date);
    const end = toInputDate(discount.end_date);

    if (!start || !end || end < start) {
        return "Unknown";
    }

    if (today < start) {
        return "Scheduled";
    }

    if (today > end) {
        return "Expired";
    }

    return "Active";
}

// Load discounts
async function loadDiscounts() {
    showTableMessage(
        discountsTable,
        7,
        "Loading discounts..."
    );

    try {
        const data = await apiRequest(DISCOUNT_ENDPOINT);

        discounts = extractRecords(data, "discounts");

        searchDiscounts();

    } catch (error) {
        discounts = [];

        showTableMessage(
            discountsTable,
            7,
            "Unable to load discounts."
        );

        throw error;
    }
}

// Render discounts
function renderDiscounts(items) {
    discountsTable.replaceChildren();

    if (items.length === 0) {
        showTableMessage(
            discountsTable,
            7,
            "No discounts found."
        );

        return;
    }

    items.forEach(discount => {
        const row = document.createElement("tr");

        row.appendChild(
            createCell(discount.discount_id)
        );

        row.appendChild(
            createCell(
                getProductName(discount.product_id)
            )
        );

        const percentage = Number(
            discount.discount_percentage
        );

        row.appendChild(
            createCell(
                discount.discount_percentage != null &&
                Number.isFinite(percentage)
                    ? `${percentage}%`
                    : "—"
            )
        );

        row.appendChild(
            createCell(
                toInputDate(discount.start_date) || "—"
            )
        );

        row.appendChild(
            createCell(
                toInputDate(discount.end_date) || "—"
            )
        );

        const status = getDiscountStatus(discount);

        const statusCell = createCell(status);

        statusCell.style.fontWeight = "bold";

        if (status === "Active") {
            statusCell.style.color = "#166534";
        } else if (status === "Expired") {
            statusCell.style.color = "#991b1b";
        } else {
            statusCell.style.color = "#1e40af";
        }

        row.appendChild(statusCell);

        const actions = document.createElement("td");

        // Edit button
        const editButton = document.createElement("button");

        editButton.type = "button";
        editButton.textContent = "Edit";
        editButton.className = "btn-edit";

        editButton.addEventListener("click", () => {
            editDiscount(discount);
        });

        // Delete button
        const deleteButton = document.createElement("button");

        deleteButton.type = "button";
        deleteButton.textContent = "Delete";
        deleteButton.className = "btn-delete";

        deleteButton.addEventListener("click", () => {
            deleteDiscount(discount, deleteButton);
        });

        actions.append(editButton, deleteButton);

        row.appendChild(actions);

        discountsTable.appendChild(row);
    });
}

// Search discounts
function searchDiscounts() {
    const query = searchInput.value
        .trim()
        .toLowerCase();

    const filtered = discounts.filter(discount =>
        getProductName(discount.product_id)
            .toLowerCase()
            .includes(query)
    );

    renderDiscounts(filtered);
}

// Reset form
function resetDiscountForm() {
    discountForm.reset();

    document.getElementById("discountId").value = "";

    document.getElementById("formTitle").textContent =
        "Add New Discount";

    saveDiscountBtn.textContent = "Save Discount";

    cancelEditBtn.hidden = true;
}

// Edit discount
function editDiscount(discount) {
    document.getElementById("discountId").value =
        discount.discount_id;

    document.getElementById("productId").value =
        discount.product_id;

    document.getElementById("discountPercentage").value =
        discount.discount_percentage ?? "";

    document.getElementById("startDate").value =
        toInputDate(discount.start_date);

    document.getElementById("endDate").value =
        toInputDate(discount.end_date);

    document.getElementById("formTitle").textContent =
        "Edit Discount";

    saveDiscountBtn.textContent = "Update Discount";

    cancelEditBtn.hidden = false;

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

// Create or update discount
async function saveDiscount(event) {
    event.preventDefault();

    if (!checkAdminAccess()) return;

    const id = document.getElementById("discountId").value;

    const discount = {
        product_id: Number(
            document.getElementById("productId").value
        ),

        discount_percentage: Number(
            document.getElementById("discountPercentage").value
        ),

        start_date: document.getElementById("startDate").value,

        end_date: document.getElementById("endDate").value
    };

    // Validate product
    if (
        !Number.isInteger(discount.product_id) ||
        discount.product_id <= 0 ||
        !products.some(product =>
            Number(product.product_id) === discount.product_id
        )
    ) {
        showStatus("Select a valid product.", "error");
        return;
    }

    // Validate percentage
    if (
        !Number.isFinite(discount.discount_percentage) ||
        discount.discount_percentage <= 0 ||
        discount.discount_percentage > 100
    ) {
        showStatus(
            "Discount percentage must be greater than 0 and at most 100.",
            "error"
        );

        return;
    }

    // Validate dates
    if (!discount.start_date || !discount.end_date) {
        showStatus(
            "Start date and end date are required.",
            "error"
        );

        return;
    }

    if (discount.end_date < discount.start_date) {
        showStatus(
            "End date cannot be before start date.",
            "error"
        );

        return;
    }

    saveDiscountBtn.disabled = true;

    showStatus(
        id ? "Updating discount..." : "Creating discount..."
    );

    try {
        const endpoint = id
            ? `${DISCOUNT_ENDPOINT}/${encodeURIComponent(id)}`
            : DISCOUNT_ENDPOINT;

        await apiRequest(endpoint, {
            method: id ? "PATCH" : "POST",
            body: JSON.stringify(discount)
        });

    } catch (error) {
        showStatus(error.message, "error");

        saveDiscountBtn.disabled = false;

        return;
    }

    resetDiscountForm();

    try {
        await loadDiscounts();

        showStatus(
            id
                ? "Discount updated successfully."
                : "Discount created successfully.",
            "success"
        );

        saveDiscountBtn.disabled = products.length === 0;

    } catch {
        showStatus(
            "Discount saved, but the list could not be refreshed. Reload the page.",
            "error"
        );
    }
}

// Delete discount
async function deleteDiscount(discount, button) {
    if (!checkAdminAccess()) return;

    const confirmed = window.confirm(
        "Are you sure you want to delete this discount?"
    );

    if (!confirmed) return;

    button.disabled = true;

    showStatus("Deleting discount...");

    try {
        await apiRequest(
            `${DISCOUNT_ENDPOINT}/${encodeURIComponent(discount.discount_id)}`,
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
        document.getElementById("discountId").value ===
        String(discount.discount_id)
    ) {
        resetDiscountForm();
    }

    try {
        await loadDiscounts();

        showStatus(
            "Discount deleted successfully.",
            "success"
        );

    } catch {
        showStatus(
            "Discount deleted, but the list could not be refreshed.",
            "error"
        );
    }
}

// Initialize discount management
document.addEventListener("DOMContentLoaded", async () => {
    if (!checkAdminAccess()) return;

    discountForm.addEventListener(
        "submit",
        saveDiscount
    );

    searchInput.addEventListener(
        "input",
        searchDiscounts
    );

    cancelEditBtn.addEventListener(
        "click",
        resetDiscountForm
    );

    saveDiscountBtn.disabled = true;

    showStatus("Loading discounts...");

    try {
        await loadProducts();

        await loadDiscounts();

        saveDiscountBtn.disabled = products.length === 0;

        if (products.length === 0) {
            showStatus(
                "Create a product before adding discounts."
            );
        } else {
            hideStatus();
        }

    } catch (error) {
        showStatus(
            `Unable to load discounts: ${error.message}`,
            "error"
        );

        showTableMessage(
            discountsTable,
            7,
            "Discount management data is unavailable."
        );
    }
});
