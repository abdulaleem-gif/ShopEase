
"use strict";

// API endpoint - pending backend confirmation
const CATEGORY_ENDPOINT = "/admin/categories";

let categories = [];

const categoryForm = document.getElementById("categoryForm");
const categoriesTable = document.getElementById("categoriesTable");
const saveCategoryBtn = document.getElementById("saveCategoryBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const searchInput = document.getElementById("searchInput");

// Load categories from API
async function loadCategories() {
    showTableMessage(
        categoriesTable,
        4,
        "Loading categories..."
    );

    try {
        const data = await apiRequest(CATEGORY_ENDPOINT);

        if (Array.isArray(data)) {
            categories = data;
        } else if (Array.isArray(data?.categories)) {
            categories = data.categories;
        } else {
            throw new Error("Unexpected API response.");
        }

        searchCategories();

    } catch (error) {
        categories = [];

        showTableMessage(
            categoriesTable,
            4,
            "Unable to load categories."
        );

        throw error;
    }
}

// Display categories
function renderCategories(items) {
    categoriesTable.replaceChildren();

    if (items.length === 0) {
        showTableMessage(
            categoriesTable,
            4,
            "No categories found."
        );

        return;
    }

    items.forEach(category => {
        const row = document.createElement("tr");

        row.appendChild(
            createCell(category.category_id)
        );

        row.appendChild(
            createCell(category.name)
        );

        row.appendChild(
            createCell(category.description)
        );

        const actions = document.createElement("td");

        // Edit button
        const editButton = document.createElement("button");

        editButton.type = "button";
        editButton.textContent = "Edit";
        editButton.className = "btn-edit";

        editButton.addEventListener("click", () => {
            editCategory(category);
        });

        // Delete button
        const deleteButton = document.createElement("button");

        deleteButton.type = "button";
        deleteButton.textContent = "Delete";
        deleteButton.className = "btn-delete";

        deleteButton.addEventListener("click", () => {
            deleteCategory(category, deleteButton);
        });

        actions.append(editButton, deleteButton);

        row.appendChild(actions);

        categoriesTable.appendChild(row);
    });
}

// Search categories
function searchCategories() {
    const query = searchInput.value
        .trim()
        .toLowerCase();

    const filteredCategories = categories.filter(category =>
        String(category.name || "")
            .toLowerCase()
            .includes(query)
    );

    renderCategories(filteredCategories);
}

// Reset category form
function resetCategoryForm() {
    categoryForm.reset();

    document.getElementById("categoryId").value = "";

    document.getElementById("formTitle").textContent =
        "Add New Category";

    saveCategoryBtn.textContent = "Save Category";

    cancelEditBtn.hidden = true;
}

// Edit category
function editCategory(category) {
    document.getElementById("categoryId").value =
        category.category_id;

    document.getElementById("categoryName").value =
        category.name || "";

    document.getElementById("categoryDescription").value =
        category.description || "";

    document.getElementById("formTitle").textContent =
        "Edit Category";

    saveCategoryBtn.textContent = "Update Category";

    cancelEditBtn.hidden = false;

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

// Create or update category
async function saveCategory(event) {
    event.preventDefault();

    if (!checkAdminAccess()) return;

    const id = document.getElementById("categoryId").value;

    const category = {
        name: document.getElementById("categoryName")
            .value.trim(),

        description: document.getElementById("categoryDescription")
            .value.trim()
    };

    // Validate category name
    if (!category.name) {
        showStatus(
            "Category name is required.",
            "error"
        );

        return;
    }

    saveCategoryBtn.disabled = true;

    showStatus(
        id ? "Updating category..." : "Creating category..."
    );

    try {
        const endpoint = id
            ? `${CATEGORY_ENDPOINT}/${encodeURIComponent(id)}`
            : CATEGORY_ENDPOINT;

        await apiRequest(endpoint, {
            method: id ? "PATCH" : "POST",
            body: JSON.stringify(category)
        });

    } catch (error) {
        showStatus(error.message, "error");

        saveCategoryBtn.disabled = false;

        return;
    }

    resetCategoryForm();

    try {
        await loadCategories();

        showStatus(
            id
                ? "Category updated successfully."
                : "Category created successfully.",
            "success"
        );

        saveCategoryBtn.disabled = false;

    } catch {
        showStatus(
            "Category saved, but the list could not be refreshed. Reload the page.",
            "error"
        );
    }
}

// Delete category
async function deleteCategory(category, button) {
    if (!checkAdminAccess()) return;

    const confirmed = window.confirm(
        `Are you sure you want to delete "${category.name}"?`
    );

    if (!confirmed) return;

    button.disabled = true;

    showStatus("Deleting category...");

    try {
        await apiRequest(
            `${CATEGORY_ENDPOINT}/${encodeURIComponent(category.category_id)}`,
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
        document.getElementById("categoryId").value ===
        String(category.category_id)
    ) {
        resetCategoryForm();
    }

    try {
        await loadCategories();

        showStatus(
            "Category deleted successfully.",
            "success"
        );

    } catch {
        showStatus(
            "Category deleted, but the list could not be refreshed. Reload the page.",
            "error"
        );
    }
}

// Initialize category management
document.addEventListener("DOMContentLoaded", async () => {

    if (!checkAdminAccess()) return;

    categoryForm.addEventListener(
        "submit",
        saveCategory
    );

    searchInput.addEventListener(
        "input",
        searchCategories
    );

    cancelEditBtn.addEventListener(
        "click",
        resetCategoryForm
    );

    saveCategoryBtn.disabled = true;

    showStatus("Loading categories...");

    try {
        await loadCategories();

        saveCategoryBtn.disabled = false;

        hideStatus();

    } catch (error) {
        showStatus(
            `Unable to load categories: ${error.message}`,
            "error"
        );
    }
});
