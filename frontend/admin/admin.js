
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

// Verify administrator access with the backend
let adminAccessRequest = null;

async function verifyAdminAccess() {
    if (!checkAdminAccess()) {
        return false;
    }

    const token = getToken();

    if (adminAccessRequest?.token === token) {
        return adminAccessRequest.promise;
    }

    const promise = (async () => {
        try {
            const response = await fetch("/api/admin/access", {
                method: "GET",
                headers: {
                    "Accept": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                cache: "no-store",
                redirect: "error"
            });

            if (getToken() !== token) {
                return false;
            }

            if (response.status === 401) {
                clearSession();
                redirectToLogin();
                return false;
            }

            if (response.status === 403) {
                clearSession();
                window.location.replace("../index.html");
                return false;
            }

            if (!response.ok) {
                throw new Error("Unable to verify admin access.");
            }

            const data = await response.json();

            if (data?.message !== "Admin access granted") {
                throw new Error("Invalid authorization response.");
            }

            if (getToken() !== token) {
                return false;
            }

            return checkAdminAccess();

        } catch {
            showStatus(
                "Unable to verify administrator access. Please reload the page.",
                "error"
            );

            return false;
        }
    })();

    adminAccessRequest = { token, promise };

    try {
        return await promise;
    } finally {
        if (adminAccessRequest?.promise === promise) {
            adminAccessRequest = null;
        }
    }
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

    if (
        typeof endpoint !== "string" ||
        !endpoint.startsWith("/") ||
        endpoint.startsWith("//")
    ) {
        throw new Error("Invalid API endpoint.");
    }

    const target = new URL(
        `${API_BASE}${endpoint}`,
        window.location.origin
    );

    if (
        target.origin !== window.location.origin ||
        !target.pathname.startsWith("/api/")
    ) {
        throw new Error("Untrusted API endpoint.");
    }

    const headers = new Headers(options.headers || {});

    headers.set("Accept", "application/json");
    headers.set("Authorization", `Bearer ${token}`);

    if (
        options.body &&
        !(options.body instanceof FormData) &&
        !headers.has("Content-Type")
    ) {
        headers.set("Content-Type", "application/json");
    }

    let response;

    try {
        response = await fetch(target.href, {
            ...options,
            headers,
            cache: "no-store",
            redirect: "error"
        });
    } catch {
        throw new Error(
            "Unable to connect to the server. Please try again."
        );
    }

    if (getToken() !== token) {
        throw new Error("Session changed. Please reload the page.");
    }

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

    let data = null;

    const contentType =
        response.headers.get("Content-Type") || "";

    if (contentType.includes("application/json")) {
        try {
            data = await response.json();
        } catch {
            throw new Error("Invalid server response.");
        }
    }

    if (getToken() !== token) {
        throw new Error("Session changed. Please reload the page.");
    }

    if (!response.ok) {
        const message = data?.error || data?.message;

        throw new Error(
            typeof message === "string"
                ? message
                : `Request failed (${response.status}).`
        );
    }

    if (data === null) {
        throw new Error("Expected a JSON response.");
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
    const total =
        data?.total ??
        data?.pagination?.total ??
        data?.meta?.total;

    if (total != null) {
        const count = Number(total);

        if (
            total === "" ||
            typeof total === "boolean" ||
            !Number.isSafeInteger(count) ||
            count < records.length
        ) {
            throw new Error("Invalid record count.");
        }

        return count;
    }

    if (
        data?.pagination ||
        data?.meta?.pagination ||
        data?.next ||
        data?.hasMore === true
    ) {
        throw new Error("Total record count unavailable.");
    }

    return records.length;
}

// Check active discounts
function dashboardDiscountActive(discount) {
    if (discount.is_active !== true) {
        return false;
    }

    const now = Date.now();
    const start = Date.parse(discount.start_date);
    const end = Date.parse(discount.end_date);

    if (
        !Number.isFinite(start) ||
        !Number.isFinite(end) ||
        start > end
    ) {
        return false;
    }

    return start <= now && now <= end;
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
        row.appendChild(createCell(order.order_status ?? order.status));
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
            endpoint: "/products",
            key: "products",
            id: "totalProducts"
        },
        {
            endpoint: "/categories",
            key: "categories",
            id: "totalCategories"
        },
        {
            endpoint: "/discounts",
            key: "discounts",
            id: "activeDiscounts"
        },
        {
            endpoint: "/admin/orders",
            key: "orders",
            id: "totalOrders"
        }
    ];

    resources.forEach(resource => {
        setDashboardStat(resource.id, "...");
    });

    showStatus("Loading dashboard data...");




    showTableMessage(
        tableBody,
        5,
        "Loading recent orders..."
    );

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
                if (dashboardCount(data, records) > records.length) {
                    showTableMessage(
                        tableBody,
                        5,
                        "Recent orders unavailable: incomplete data."
                    );
                } else {
                    renderDashboardOrders(records);
                }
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
document.addEventListener("DOMContentLoaded", async () => {
    if (!(await verifyAdminAccess())) {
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
