# ShopEase Payment Management

## Overview

ShopEase supports two payment methods:

- Cash on Delivery.
- Simulated Credit Card.

No real payment gateway is connected, and no
real credit card credentials are required or stored.

## API Endpoint

POST /api/orders

Authentication: Bearer JWT

Required role: Customer

### Cash on Delivery

```json
{
    "payment_method": "cash_on_delivery"
}
```

Payment status: pending.

### Simulated Credit Card

```json
{
    "payment_method": "credit_card",
    "simulation_result": "success"
}
```

Payment status: paid (simulated).

### Simulated Payment Failure

```json
{
    "payment_method": "credit_card",
    "simulation_result": "failure"
}
```

Response: 402 Payment Required.

No new order or payment is created.
The customer's cart remains unchanged.

## Data Integrity

Order creation, payment persistence and cart
clearing are performed within one database
transaction.

Payment amounts are calculated on the backend.
Client-supplied amounts and payment statuses
are not trusted.

## Payment Information

Payment information is available through:

- GET /api/orders
- GET /api/orders/:id

Customers can only access their own orders
and related payment information.

## Software Engineering Principles

- Repository Pattern.
- Singleton Pattern.
- Single Responsibility Principle.
- DRY.
- Separation of Concerns.
- ACID Transactions.

## Testing

- Payment unit tests.
- Cash-on-delivery integration testing.
- Simulated card success and failure testing.
- Customer ownership validation.
- Transaction rollback testing.

## Limitations

Payments are simulated for educational purposes.
Cash collection, cancellation and refund
workflows require integration with admin
order management.

## Related Jira Issue

KAN-33 - Implement Payment Methods.
