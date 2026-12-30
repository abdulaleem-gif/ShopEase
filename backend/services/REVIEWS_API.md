# Reviews API

## Available Endpoints

| Method | Endpoint | Access |
|---|---|---|
| GET | /api/products/:productId/reviews | Public |
| POST | /api/products/:productId/reviews | Customer |
| GET | /api/admin/reviews | Admin |

## Business Rules

- Guests can view public product reviews.
- Customers can review products from delivered orders.
- Ratings must be integers between 1 and 5.
- Administrators can view administrative reviews
  for their owned products only.

## Admin Reviews

GET /api/admin/reviews

Requires a valid administrator JWT.

Example response:

```json
{
    "reviews": [
        {
            "review_id": 1,
            "product_id": 5,
            "rating": 5,
            "comment": "Good product",
            "products": {
                "product_name": "Wireless Mouse"
            }
        }
    ]
}
```

## Error Responses

| Status | Description |
|---|---|
| 400 | Invalid input |
| 401 | Authentication required |
| 403 | Insufficient permissions |
| 404 | Product not found |

## Related Jira Tasks

- KAN-22: Product Reviews and Ratings.
- KAN-37: Admin Product Ownership Rules.