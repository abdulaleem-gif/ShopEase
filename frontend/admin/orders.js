
"use strict";

// API endpoint - pending backend confirmation
const ORDER_ENDPOINT = "/admin/orders";

let orders = [];
let detailsRequestId = 0;
let orderUpdatePending = false;
let selectedOrder = null;

const allowedTransitions = {
    pending: ["confirmed"],
    confirmed: ["shipped"],
    shipped: ["delivered"],
    delivered: [],
    cancelled: []
};


const ordersTable = document.getElementById("ordersTable");
const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");
const refreshOrdersBtn = document.getElementById("refreshOrdersBtn");
const orderDetailsPanel = document.getElementById("orderDetailsPanel");
const orderStatusForm = document.getElementById("orderStatusForm");
const updateStatusBtn = document.getElementById("updateStatusBtn");
const closeDetailsBtn = document.getElementById("closeDetailsBtn");

// Format price
function formatPrice(value) {
    if (value == null || value === "") {
        return "—";
    }

    const price = Number(value);

    return Number.isFinite(price)
        ? price.toFixed(2)
        : "—";
}

// Get customer name
function getOwnershipLabel(order) {
    return order.owns_entire_order === true
        ? "Fully Owned"
        : "Shared Order";
}

// Update order statistics
function updateStatistics() {
    document.getElementById("totalOrders").textContent =
        orders.length;

    document.getElementById("pendingOrders").textContent =
        orders.filter(order =>
            (order.order_status ?? order.status) === "pending"
        ).length;

    document.getElementById("shippedOrders").textContent =
        orders.filter(order =>
            (order.order_status ?? order.status) === "shipped"
        ).length;

    document.getElementById("deliveredOrders").textContent =
        orders.filter(order =>
            (order.order_status ?? order.status) === "delivered"
        ).length;
}

// Reset statistics
function resetStatistics() {
    [
        "totalOrders",
        "pendingOrders",
        "shippedOrders",
        "deliveredOrders"
    ].forEach(id => {
        document.getElementById(id).textContent = "—";
    });
}

// Load orders
async function loadOrders() {
    refreshOrdersBtn.disabled = true;

    showStatus("Loading orders...");

    showTableMessage(
        ordersTable,
        7,
        "Loading orders..."
    );

    try {
        const data = await apiRequest(ORDER_ENDPOINT);

        if (Array.isArray(data)) {
            orders = data;
        } else if (Array.isArray(data?.orders)) {
            orders = data.orders;
        } else {
            throw new Error("Unexpected API response.");
        }

        if (dashboardCount(data, orders) === orders.length) {
            updateStatistics();
        } else {
            resetStatistics();
            document.getElementById("totalOrders").textContent =
                dashboardCount(data, orders);
        }

        filterOrders();

        hideStatus();

        return true;

    } catch (error) {
        orders = [];

        resetStatistics();

        showStatus(
            `Unable to load orders: ${error.message}`,
            "error"
        );

        showTableMessage(
            ordersTable,
            7,
            "Unable to load orders."
        );

        return false;

    } finally {
        refreshOrdersBtn.disabled = false;
    }
}

// Render orders
function renderOrders(items) {
    ordersTable.replaceChildren();

    if (items.length === 0) {
        showTableMessage(
            ordersTable,
            7,
            "No orders found."
        );

        return;
    }

    items.forEach(order => {
        const row = document.createElement("tr");

        row.appendChild(
            createCell(order.order_id)
        );

        row.appendChild(
            createCell(getOwnershipLabel(order))
        );

        row.appendChild(
            createCell(formatPrice(order.owner_subtotal))
        );

        row.appendChild(
              createCell(order.order_items?.length ?? 0)
        );

        const statusCell = createCell((order.order_status ?? order.status));

        statusCell.style.fontWeight = "bold";

        switch ((order.order_status ?? order.status)) {
            case "pending":
                statusCell.style.color = "#92400e";
                break;

            case "confirmed":
                statusCell.style.color = "#1d4ed8";
                break;

            case "shipped":
                statusCell.style.color = "#7c3aed";
                break;

            case "delivered":
                statusCell.style.color = "#166534";
                break;

            case "cancelled":
                statusCell.style.color = "#991b1b";
                break;
        }

        row.appendChild(statusCell);

        row.appendChild(
            createCell(
                formatDate(order.created_at || order.order_date)
            )
        );

        const actions = document.createElement("td");

        const viewButton = document.createElement("button");

        viewButton.type = "button";
        viewButton.textContent = "View Details";
        viewButton.className = "btn-edit";

        viewButton.addEventListener("click", () => {
            viewOrderDetails(order.order_id);
        });

        actions.appendChild(viewButton);

        row.appendChild(actions);

        ordersTable.appendChild(row);
    });
}

// Search and filter orders
function filterOrders() {
    const query = searchInput.value
        .trim()
        .toLowerCase();

    const selectedStatus = statusFilter.value;

    const filtered = orders.filter(order => {
        const matchesSearch =
         String(order.order_id)
          .toLowerCase()
           .includes(query);

        const matchesStatus =
            !selectedStatus ||
            (order.order_status ?? order.status) === selectedStatus;

        return matchesSearch && matchesStatus;
    });

    renderOrders(filtered);
}

// Render order items
function renderOrderItems(items) {
    const table = document.getElementById("orderItemsTable");

    table.replaceChildren();

    if (!Array.isArray(items)) {
        showTableMessage(
            table,
            4,
            "Order items are unavailable."
        );

        return;
    }

    if (items.length === 0) {
        showTableMessage(
            table,
            4,
            "No order items found."
        );

        return;
    }

    items.forEach(item => {
        const row = document.createElement("tr");

        const productName =
            item.product_name ||
            item.product?.product_name || item.product?.name ||
            item.products?.product_name || item.products?.name ||
            "—";

        const price = item.unit_price ?? item.price;

        const quantity = Number(item.quantity);

        const subtotal = item.subtotal ??
            (
                price != null &&
                Number.isFinite(Number(price)) &&
                Number.isFinite(quantity)
                    ? Number(price) * quantity
                    : null
            );

        row.appendChild(createCell(productName));

        row.appendChild(createCell(item.quantity));

        row.appendChild(
            createCell(formatPrice(price))
        );

        row.appendChild(
            createCell(formatPrice(subtotal))
        );

        table.appendChild(row);
    });
}

// Clear order details
function clearOrderDetails() {

    selectedOrder = null;

    document.getElementById("newOrderStatus").disabled = true;

    [
        "detailOrderId",
        "detailCustomer",
        "detailTotal",
        "detailAddress"
    ].forEach(id => {
        document.getElementById(id).textContent = "—";
    });

    document.getElementById("selectedOrderId").value = "";

    document.getElementById("newOrderStatus").value = "";

    updateStatusBtn.disabled = true;

    showTableMessage(
        document.getElementById("orderItemsTable"),
        4,
        "Loading order items..."
    );
}

function configureStatusUpdate(order) {

    selectedOrder = order;

    const select = document.getElementById("newOrderStatus");

    select.replaceChildren(
        new Option("Select next status", "")
    );

    updateStatusBtn.disabled = true;
    select.disabled = true;

    if (order.owns_entire_order !== true) {
        return "Shared orders are read-only.";
    }

    const nextStatuses =
        allowedTransitions[order.order_status] ?? [];

    if (nextStatuses.length === 0) {
        return "No further status updates are allowed.";
    }

    nextStatuses.forEach(status => {
        select.appendChild(new Option(status, status));
    });

    select.disabled = false;
    updateStatusBtn.disabled = false;

    return "Select the next order status.";
}

// View order details
async function viewOrderDetails(orderId) {
    if (!(await verifyAdminAccess())) return;

    const requestId = ++detailsRequestId;

    orderDetailsPanel.hidden = false;

    clearOrderDetails();

    const detailsStatus =
        document.getElementById("orderDetailsStatus");

    detailsStatus.textContent = "Loading order details...";

    try {
        const data = await apiRequest(
            `${ORDER_ENDPOINT}/${encodeURIComponent(orderId)}`
        );

        if (requestId !== detailsRequestId) return;

        const order = data?.order || data;

        if (!order || order.order_id == null) {
            throw new Error("Invalid order response.");
        }

        document.getElementById("detailOrderId").textContent =
            order.order_id;

        document.getElementById("detailOwnership").textContent =
            getOwnershipLabel(order);

        document.getElementById("detailSubtotal").textContent =
            formatPrice(order.subtotal);

        document.getElementById("detailAddress").textContent =
            order.order_items?.length ?? 0

        document.getElementById("selectedOrderId").value =
            order.order_id;

        document.getElementById("newOrderStatus").value =
            (order.order_status ?? order.status) || "";

        renderOrderItems(
            order.items ?? order.order_items
        );

        detailsStatus.textContent =
             configureStatusUpdate(order);

        orderDetailsPanel.scrollIntoView({
            behavior: "smooth"
        });

    } catch (error) {
        if (requestId !== detailsRequestId) return;

        detailsStatus.textContent =
            `Unable to load order details: ${error.message}`;

        showTableMessage(
            document.getElementById("orderItemsTable"),
            4,
            "Order items are unavailable."
        );
    }
}

// Update order status
async function updateOrderStatus(event) {
    event.preventDefault();

    if (orderUpdatePending || updateStatusBtn.disabled) {
        return;
    }

    orderUpdatePending = true;

    try {
        await performUpdateOrderStatus(event);
    } finally {
        orderUpdatePending = false;
    }
}

async function performUpdateOrderStatus(event) {
    event.preventDefault();

    if (!(await verifyAdminAccess())) return;

    const orderId =
        document.getElementById("selectedOrderId").value;

    const status =
        document.getElementById("newOrderStatus").value;

    const allowedStatuses =
          allowedTransitions[selectedOrder?.order_status] ?? [];

    if (
        !orderId ||
        selectedOrder?.owns_entire_order !== true ||
        String(selectedOrder.order_id) !== String(orderId) ||
        !allowedStatuses.includes(status)
    ) {
        showStatus(
            "Invalid order status transition.",
            "error"
        );

        return;
    }

    const confirmed = window.confirm(
        `Change order #${orderId} status to ${status}?`
    );

    if (!confirmed) return;

    const requestId = detailsRequestId;

    updateStatusBtn.disabled = true;

    showStatus("Updating order status...");

    try {
        await apiRequest(
            `${ORDER_ENDPOINT}/${encodeURIComponent(orderId)}/status`,
            {
                method: "PATCH",
                body: JSON.stringify({
                 order_status: status
                }),
            }
        );

    } catch (error) {
        showStatus(error.message, "error");

        if (requestId === detailsRequestId) {
            updateStatusBtn.disabled = true;
        }

        return;
    }

    const refreshed = await loadOrders();

    if (requestId === detailsRequestId) {
        await viewOrderDetails(orderId);
    }

    if (refreshed) {
        showStatus(
            "Order status updated successfully.",
            "success"
        );
    } else {
        showStatus(
            "Status updated, but the order list could not be refreshed.",
            "error"
        );
    }
}

// Close order details
function closeOrderDetails() {
    detailsRequestId++;

    orderDetailsPanel.hidden = true;

    clearOrderDetails();
}

// Initialize order management
document.addEventListener("DOMContentLoaded", async () => {
    if (!(await verifyAdminAccess())) return;

    searchInput.addEventListener(
        "input",
        filterOrders
    );

    statusFilter.addEventListener(
        "change",
        filterOrders
    );

    refreshOrdersBtn.addEventListener(
        "click",
        loadOrders
    );

    orderStatusForm.addEventListener(
        "submit",
        updateOrderStatus
    );

    closeDetailsBtn.addEventListener(
        "click",
        closeOrderDetails
    );

    await loadOrders();
});
