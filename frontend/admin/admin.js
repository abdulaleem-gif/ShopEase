
"use strict";

const API_BASE = "/api";

// Get stored session
function getToken() {
    return localStorage.getItem("token");
}

function getUser() {
    try {
        return JSON.parse(localStorage.getItem("user"));
    } catch {
        return null;
    }
}

// Clear session
function clearSession() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
}

// Redirect to login
function redirectToLogin() {
    window.location.replace("../login.html");
}

// Check token expiration
function isTokenExpired(token) {
    try {
        const parts = token.split(".");

        if (parts.length !== 3) {
            return true;
        }

        const base64 = parts[1]
            .replace(/-/g, "+")
            .replace(/_/g, "/");

        const payload = JSON.parse(atob(base64));

        return !Number.isFinite(payload.exp) ||
            payload.exp * 1000 <= Date.now();

    } catch {
        return true;
    }
}

// Check admin session
function checkAdminAccess() {
    const token = getToken();
    const user = getUser();

    if (!token || !user || isTokenExpired(token)) {
        clearSession();
        redirectToLogin();
        return false;
    }

    if (user.role !== "admin") {
        alert("Access denied. Administrator access required.");
        window.location.replace("../index.html");
        return false;
    }

    return true;
}

// Logout
function logout() {
    clearSession();
    redirectToLogin();
}

// Display status messages
function showStatus(message, type = "info") {
    const element = document.getElementById("statusMessage");

    if (!element) return;

    element.textContent = message;
    element.className = type;
    element.hidden = false;
}

function hideStatus() {
    const element = document.getElementById("statusMessage");

    if (element) {
        element.hidden = true;
    }
}

// Protected API requests
async function apiRequest(endpoint, options = {}) {
    const token = getToken();

    if (!token || isTokenExpired(token)) {
        clearSession();
        redirectToLogin();
        throw new Error("Session expired.");
    }

    const headers = new Headers(options.headers || {});

    headers.set("Accept", "application/json");
    headers.set("Authorization", `Bearer ${token}`);

    if (options.body && !(options.body instanceof FormData)) {
        headers.set("Content-Type", "application/json");
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers
    });

    if (response.status === 401) {
        clearSession();
        redirectToLogin();
        throw new Error("Authentication required.");
    }

    if (response.status === 403) {
        throw new Error("Access denied.");
    }

    if (response.status === 204) {
        return null;
    }

    const data = await response.json().catch(() => null);

    if (!response.ok) {
        throw new Error(
            data?.message ||
            data?.error ||
            `Request failed (${response.status}).`
        );
    }

    return data;
}

// Format dates
function formatDate(value) {
    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "-";
    }

    return date.toLocaleDateString("en-GB");
}

// Create safe table cells
function createCell(value) {
    const cell = document.createElement("td");
    cell.textContent = value ?? "-";
    return cell;
}

// Display empty or error table state
function showTableMessage(tableBody, columns, message) {
    if (!tableBody) return;

    tableBody.replaceChildren();

    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = columns;
    cell.textContent = message;

    row.appendChild(cell);
    tableBody.appendChild(row);
}

// Extract dashboard API records
function dashboardRecords(data, key) {
    if (Array.isArray(data)) {
        return data;
    }

    if (Array.isArray(data?.[key])) {
        return data[key];
    }

    throw new Error(`Invalid ${key} response.`);
}

// Update statistic
function setDashboardStat(id, value) {
    const element = document.getElementById(id);

    if (element) {
        element.textContent = String(value);
    }
}

// Get record count
function dashboardCount(data, records) {
    const total = data?.total ?? data?.pagination?.total;

    if (
        total !== undefined &&
        total !== null &&
        total !== "" &&
        Number.isInteger(Number(total)) &&
        Number(total) >= records.length
    ) {
        return Number(total);
    }

    return records.length;
}

// Check active discounts
function dashboardDiscountActive(discount) {
    const today = new Date();

    const localDate = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0")
    ].join("-");

    const start = String(discount.start_date || "").slice(0, 10);
    const end = String(discount.end_date || "").slice(0, 10);

    const datePattern = /^\d{4}-\d{2}-\d{2}$/;

    if (!datePattern.test(start) || !datePattern.test(end)) {
        return false;
    }

    return start <= localDate && localDate <= end;
}

// Render recent orders
function renderDashboardOrders(orders) {
    const tableBody = document.getElementById("recentOrders");

    if (!tableBody) return;

    tableBody.replaceChildren();

    if (orders.length === 0) {
        showTableMessage(tableBody, 5, "No orders found.");
        return;
    }

    const recentOrders = [...orders]
        .sort((a, b) => {
            const dateA = Date.parse(a.created_at || a.order_date) || 0;
            const dateB = Date.parse(b.created_at || b.order_date) || 0;

            return dateB - dateA;
        })
        .slice(0, 5);

    recentOrders.forEach(order => {
        const row = document.createElement("tr");

        const customer =
            order.customer_name ||
            order.user?.full_name ||
            order.users?.full_name ||
            order.full_name ||
            "-";

        const amount = Number(order.total_amount);

        const total =
            order.total_amount != null &&
            Number.isFinite(amount)
                ? amount.toFixed(2)
                : "-";

        row.appendChild(createCell(order.order_id));
        row.appendChild(createCell(customer));
        row.appendChild(createCell(total));
        row.appendChild(createCell(order.status));
        row.appendChild(
            createCell(
                formatDate(order.created_at || order.order_date)
            )
        );

        tableBody.appendChild(row);
    });
}

// Load dashboard statistics
async function loadDashboard() {
    const tableBody = document.getElementById("recentOrders");

    if (!tableBody) return;

    const resources = [
        {
            endpoint: "/admin/products",
            key: "products",
            id: "totalProducts"
        },
        {
            endpoint: "/admin/categories",
            key: "categories",
            id: "totalCategories"
        },
        {
            endpoint: "/admin/orders",
            key: "orders",
            id: "totalOrders"
        },
        {
            endpoint: "/admin/discounts",
            key: "discounts",
            id: "activeDiscounts"
        }
    ];

    resources.forEach(resource => {
        setDashboardStat(resource.id, "...");
    });

    showStatus("Loading dashboard data...");

    showTableMessage(tableBody, 5, "Loading recent orders...");

    const results = await Promise.allSettled(
        resources.map(async resource => {
            const data = await apiRequest(resource.endpoint);
            const records = dashboardRecords(data, resource.key);

            if (resource.key === "discounts") {
                const total = dashboardCount(data, records);

                if (total > records.length) {
                    throw new Error("Complete discount data required.");
                }

                const active = records.filter(
                    dashboardDiscountActive
                ).length;

                setDashboardStat(resource.id, active);
            } else {
                setDashboardStat(
                    resource.id,
                    dashboardCount(data, records)
                );
            }

            if (resource.key === "orders") {
                renderDashboardOrders(records);
            }
        })
    );

    const failed = [];

    results.forEach((result, index) => {
        if (result.status === "rejected") {
            const resource = resources[index];

            failed.push(resource.key);

            setDashboardStat(resource.id, "N/A");

            if (resource.key === "orders") {
                showTableMessage(
                    tableBody,
                    5,
                    "Unable to load recent orders."
                );
            }

            console.error(
                `Dashboard ${resource.key}:`,
                result.reason
            );
        }
    });

    if (failed.length > 0) {
        showStatus(
            `Unable to load: ${failed.join(", ")}.`,
            "error"
        );
    } else {
        hideStatus();
    }
}

// Initialize admin pages
document.addEventListener("DOMContentLoaded", () => {
    if (!checkAdminAccess()) {
        return;
    }

    const user = getUser();

    const adminName = document.getElementById("adminName");

    if (adminName) {
        adminName.textContent = user.full_name || "Admin";
    }

    const logoutBtn = document.getElementById("logoutBtn");

    if (logoutBtn) {
        logoutBtn.addEventListener("click", logout);
    }

    if (document.getElementById("recentOrders")) {
        loadDashboard();
    } else {
        hideStatus();
    }
});
