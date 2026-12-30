
"use strict";

// Discount management API endpoints
const DISCOUNT_ENDPOINT = "/admin/discounts";
const PRODUCT_ENDPOINT = "/products";

let discounts = [];
let discountOperationPending = false;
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

    const adminId = getUser()?.user_id;

    products = extractRecords(data, "products").filter(product =>
        adminId != null &&
        Number(product.owner_admin_id) === Number(adminId)
    );

    const select = document.getElementById("productId");

    select.replaceChildren(
        new Option("Select Product", "")
    );

    products.forEach(product => {
        select.appendChild(
            new Option(
                product.product_name ?? product.name ?? "Unknown Product",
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

    return product?.product_name ?? product?.name ?? "Unknown Product";
}

// Convert timestamp to local input format
function toInputDate(value) {
    if (!value) return "";

    const date = new Date(value);

    if (!Number.isFinite(date.getTime())) {
        return "";
    }

    const local = new Date(
        date.getTime() - date.getTimezoneOffset() * 60000
    );

    return local.toISOString().slice(0, 19);
}

// Calculate discount status
function getDiscountStatus(discount) {
    if (discount.is_active === false) {
        return "Inactive";
    }

    if (discount.is_active !== true) {
        return "Unknown";
    }

    const now = Date.now();
    const start = Date.parse(discount.start_date);
    const end = Date.parse(discount.end_date);

    if (
        !Number.isFinite(start) ||
        !Number.isFinite(end) ||
        end <= start
    ) {
        return "Unknown";
    }

    if (now < start) return "Scheduled";
    if (now > end) return "Expired";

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
                (discount.products?.product_name ?? getProductName(discount.product_id))
            )
        );

        const type = discount.discount_type;
        const value = Number(discount.discount_value);

        row.appendChild(
            createCell(
                discount.discount_value != null &&
                Number.isFinite(value) &&
                value > 0
                    ? type === "percentage"
                        ? `${value}%`
                        : type === "fixed"
                            ? `${value.toFixed(2)} (Fixed)`
                            : "Unknown type"
                    : "Unknown value"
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

        const adminId = getUser()?.user_id;
        const ownerId = discount.products?.owner_admin_id;

        if (adminId != null && ownerId != null && Number(ownerId) === Number(adminId)) {
            if (products.some(p => Number(p.product_id) === Number(discount.product_id))) {
                actions.append(editButton);
            }
            actions.append(deleteButton);
        } else {
            actions.textContent = "Read only";
        }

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
        (discount.products?.product_name ?? getProductName(discount.product_id))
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
    if (discountOperationPending) return;
    document.getElementById("discountId").value =
        discount.discount_id;

    document.getElementById("productId").value =
        discount.product_id;

    document.getElementById("discountType").value =
        discount.discount_type ?? "";

    document.getElementById("discountValue").value =
        discount.discount_value ?? "";

    document.getElementById("isActive").checked =
        discount.is_active === true;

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

    if (discountOperationPending || saveDiscountBtn.disabled) return;

    discountOperationPending = true;

    try {
        await performSaveDiscount(event);
    } finally {
        discountOperationPending = false;
    }
}

async function performSaveDiscount(event) {
    event.preventDefault();

    if (!(await verifyAdminAccess())) return;

    const id = document.getElementById("discountId").value;

    const discount = {
        product_id: Number(
            document.getElementById("productId").value
        ),

        discount_type: document.getElementById("discountType").value,

        discount_value: Number(
            document.getElementById("discountValue").value
        ),

        is_active: document.getElementById("isActive").checked,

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

    // Validate discount type and value
    if (!["percentage", "fixed"].includes(discount.discount_type)) {
        showStatus("Select a valid discount type.", "error");
        return;
    }

    if (
        !Number.isFinite(discount.discount_value) ||
        discount.discount_value <= 0 ||
        discount.discount_value > 9999999999.99 ||
        (
            discount.discount_type === "percentage" &&
            discount.discount_value > 100
        )
    ) {
        showStatus("Enter a valid discount value.", "error");
        return;
    }

    const start = new Date(discount.start_date);
    const end = new Date(discount.end_date);

    if (
        !Number.isFinite(start.getTime()) ||
        !Number.isFinite(end.getTime()) ||
        end <= start
    ) {
        showStatus(
            "End date must be after the start date.",
            "error"
        );
        return;
    }

    if (!id && !discount.is_active) {
        showStatus("New discounts must be enabled.", "error");
        return;
    }

    if (!id) {
        delete discount.is_active;
    }

    discount.start_date = start.toISOString();
    discount.end_date = end.toISOString();

    saveDiscountBtn.disabled = true;

    showStatus(
        id ? "Updating discount..." : "Creating discount..."
    );

    try {
        const endpoint = id
            ? `${DISCOUNT_ENDPOINT}/${encodeURIComponent(id)}`
            : DISCOUNT_ENDPOINT;

        await apiRequest(endpoint, {
            method: id ? "PUT" : "POST",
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
    if (discountOperationPending || button.disabled) return;

    discountOperationPending = true;

    try {
        await performDeleteDiscount(discount, button);
    } finally {
        discountOperationPending = false;
    }
}

async function performDeleteDiscount(discount, button) {
    if (!(await verifyAdminAccess())) return;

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
    if (!(await verifyAdminAccess())) return;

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
        () => { if (!discountOperationPending) resetDiscountForm(); }
    );

    saveDiscountBtn.disabled = true;

    showStatus("Loading discounts...");

    try {
        await loadProducts();

        await loadDiscounts();

        saveDiscountBtn.disabled = products.length === 0;

        if (products.length === 0) {
            showStatus(
                "Create your own product before adding discounts."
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
