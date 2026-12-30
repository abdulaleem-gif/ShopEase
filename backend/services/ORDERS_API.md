
# Orders and Payments API

## Overview

This document describes the customer order and
simulated payment endpoints in ShopEase.

## Authentication

All order endpoints require:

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

## Current Limitations

- Admin order management is not implemented.
- Order cancellation and refunds are not exposed.
- Product ownership rules are pending.
- Shipping details are not supported.
- Cart discount totals require final integration.

## Related Jira Issues

- KAN-21: Implement Order Management
- KAN-33: Implement Payment Methods
- KAN-28: Integrate Frontend with REST APIs

## Related Documentation

- [Payment Management](PAYMENTS.md)


