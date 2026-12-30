
# Orders and Payments API

## Overview

This document describes the customer order and
simulated payment endpoints in ShopEase.

## Authentication

All customer order endpoints require:

Authorization: Bearer CUSTOMER_JWT

Required role: customer.

## Available Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/orders | Retrieve customer orders |
| GET | /api/orders/:id | Retrieve order details |
| POST | /api/orders | Create an order from the cart |

## 1. Retrieve Customer Orders

GET /api/orders

Success response: 200 OK.

The response contains an orders array with:

- order_id
- customer_id
- order_date
- order_status
- total_amount
- payments

Only orders belonging to the authenticated
customer are returned.

## 2. Retrieve Order Details

GET /api/orders/:id

Success response: 200 OK.

The response contains an order object, including
payment information and order_items.

Each order item includes:

- order_item_id
- product_id
- quantity
- unit_price
- products.product_name

Orders belonging to another customer return 404.

## 3. Create an Order

POST /api/orders

Content-Type: application/json

### Cash on Delivery

```json
{
    "payment_method": "cash_on_delivery"
}
```

The payment status is pending.

### Simulated Card Payment

```json
{
    "payment_method": "credit_card",
    "simulation_result": "success"
}
```

The payment status is paid (simulated only).

### Simulated Payment Failure

```json
{
    "payment_method": "credit_card",
    "simulation_result": "failure"
}
```

Returns 402 Payment Required.

No order or payment is created.

## Successful Checkout Response

HTTP Status: 201 Created.

Example:

```json
{
    "message": "Order created successfully",
    "order": {
        "order_id": 101,
        "customer_id": 5,
        "order_status": "pending",
        "total_amount": "100.00",
        "payments": {
            "payment_id": 21,
            "order_id": 101,
            "payment_method": "cash_on_delivery",
            "payment_status": "pending",
            "amount": "100.00",
            "payment_date": null
        }
    }
}
```

This is an abbreviated illustrative response.
The actual response also includes order_date
and order_items.

## Error Responses

| Status | Description |
|--------|-------------|
| 400 | Invalid input or empty cart |
| 401 | Authentication required or invalid token |
| 402 | Simulated payment declined |
| 403 | Customer role required |
| 404 | Order not found or not owned by customer |
| 409 | Insufficient stock or concurrent operation |
| 500 | Internal server error |

## Business Rules

- Prices and discounts are calculated on the server.
- The best eligible discount is applied per product.
- Client-supplied prices and payment statuses
  are not trusted.
- Product stock is deducted during checkout.
- Order, payment, stock and cart changes are
  processed in one database transaction.
- Failed transactions roll back all changes.
- Successful checkout clears the customer cart.
- Monetary decimal values may be returned as strings.

## Frontend Integration Notes

- Do not send real card credentials.
- Payment processing is simulated.
- Refresh the cart after successful checkout.
- Use the server-confirmed order total.
- Handle authentication and validation errors.
- Retrieve order details using GET /api/orders/:id.
- Read payment information from order.payments.

## Admin Order Management

Authentication:

Authorization: Bearer ADMIN_JWT

Required role: admin.

### Admin Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/admin/orders | List owned orders |
| GET | /api/admin/orders/:id | Retrieve owned order details |
| PATCH | /api/admin/orders/:id/status | Update order status |

### Ownership Rules

- Administrators can only view order items belonging
  to their own products.
- Administrators cannot access unrelated orders.
- Shared orders are read-only.
- Only an administrator who owns all order items
  can update the order status.

### Admin Response Fields

- order_id
- order_date
- order_status
- order_items
- owner_subtotal
- owns_entire_order

The owner_subtotal contains the total value of
the administrator's own order items only.

### Update Order Status

PATCH /api/admin/orders/:id/status

Example request:

```json
{
    "order_status": "confirmed"
}
```

Allowed transitions:

- pending -> confirmed
- confirmed -> shipped
- shipped -> delivered

### Error Responses

| Status | Description |
|--------|-------------|
| 400 | Invalid input or status |
| 401 | Authentication required |
| 403 | Unauthorized role or shared order |
| 404 | Order not found or not owned |
| 409 | Invalid transition or concurrent update |

### Frontend Integration

- Display owner_subtotal instead of total_amount.
- Disable status updates when owns_entire_order is false.
- Handle invalid status transitions.
- Order status updates do not change payment status.

## Current Limitations

- Order cancellation and refunds are not exposed.
- Shared orders are read-only for administrators.
- Shipping details are not supported.
- Payment collection is not updated automatically
  by order status transitions.

## Related Jira Issues

- KAN-21: Implement Order Management
- KAN-33: Implement Payment Methods
- KAN-28: Integrate Frontend with REST APIs

## Related Documentation

- [Payment Management](PAYMENTS.md)


