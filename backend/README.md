# Backend

ShopEase backend implements RESTful APIs using
Node.js, Express.js, PostgreSQL and Prisma ORM.

## Architecture

- controllers/: HTTP request and response handling.
- services/: Business logic and validation.
- repositories/: Database access and persistence.
- middlewares/: Authentication and authorization.
- routes/: REST API endpoint definitions.
- tests/: Automated unit and integration tests.
- prisma/: Database schema, migrations and seeding.

## Implemented Design Patterns

- Repository Design Pattern.
- Singleton Design Pattern.

## Run Locally

Requirements:

- Node.js 22 recommended.
- PostgreSQL.
- Local environment configuration.

From the backend directory:

```bash
npm ci
npx prisma generate
npx prisma migrate deploy
npm start
```

Configure the local .env file before starting.
Never commit credentials or JWT secrets.

## Automated Testing

Unit tests:

```bash
npm test
```

Integration tests:

```bash
npm run test:prepare
npm run test:integration
```

Integration tests use the separate shopease_test
database. Test files run sequentially to reduce
shared database conflicts.

### Unit Tests
Run:
```bash
npm test
```

### Integration Tests
1. Create a PostgreSQL database named `shopease_test`.
2. Create `.env.test` with the test database connection URL.
3. Run:
```bash
npm run test:prepare
npm run test:integration
```

Integration tests use a separate database and automatically
remove the test users they create.

### Test Results
- Server Tests: 1 passed
- Unit Tests: 5 passed
- Integration Tests: 4 passed
- Total: 10 passed, 0 failed
## User Login and JWT Authentication

- Customer and admin login.
- Password verification using bcrypt.
- JWT authentication using HS256.
- Token expiration: 1 hour.
- Input validation and error handling.

Configure a separate JWT_SECRET in .env and .env.test.
Never commit these files to GitHub.

## Automated Test Results

| Test Suite | Passed |
|---|---:|
| Server Tests | 1 |
| Registration Unit Tests | 5 |
| Registration Integration Tests | 4 |
| Login Unit Tests | 4 |
| Login Integration Tests | 5 |
| Total | 19 |

All 19 tests passed successfully.

## Role-Based Authorization (RBAC)

Implemented in KAN-13.

### Features

- JWT verification middleware.
- Role-based access control for customers and admins.
- Database-based user and role verification.
- Rejection of missing, invalid and expired tokens.
- Protection against unauthorized access.

### Protected Endpoints

| Method | Endpoint | Access |
|--------|----------|--------|
| GET | /api/auth/me | Customer, Admin |
| GET | /api/admin/access | Admin only |

### HTTP Status Codes

- 200 OK: Access granted.
- 401 Unauthorized: Missing or invalid authentication.
- 403 Forbidden: Insufficient permissions.

### Automated Tests

- Authorization Unit Tests: 9.
- Authorization Integration Tests: 8.

Run the test suites:

```bash
npm test
npm run test:integration
```

## Product Search and Filtering (KAN-36)

### Endpoint

`GET /api/products`

This is a public endpoint that returns active products and supports searching and filtering.

### Query Parameters

| Parameter | Description | Example |
|---|---|---|
| search | Search by product name or description | `search=laptop` |
| category_id | Filter by category ID | `category_id=2` |
| min_price | Minimum product price | `min_price=100` |
| max_price | Maximum product price | `max_price=500` |

All parameters are optional and can be combined.

### Examples

Search by name:

`GET /api/products?search=laptop`

Filter by category:

`GET /api/products?category_id=2`

Filter by price:

`GET /api/products?min_price=100&max_price=500`

Combine filters:

`GET /api/products?search=phone&category_id=2&min_price=200&max_price=800`

### Validation and Results

- Search is case-insensitive and checks product names and descriptions.
- Only active products are returned.
- Category IDs must be positive integers.
- Prices must be valid, non-negative numbers.
- Minimum price cannot exceed maximum price.
- An empty search value is treated as no search filter.
- If no products match, the API returns an empty array.
- Invalid filter values produce a 400 Bad Request response.
## Secure Admin Account Creation (KAN-35)

### Overview

ShopEase supports secure administrator account creation
through a protected REST API and an initial bootstrap script.

### Features

- Secure creation of the first administrator.
- Admin-only account creation endpoint.
- Prevention of privilege escalation during registration.
- Password hashing using bcrypt.
- Duplicate email prevention.
- Input validation.
- Exclusion of password hashes from API responses.

### Create the First Administrator

Run the following commands from the backend directory
using PowerShell.

```powershell
$env:ADMIN_NAME = "ShopEase Admin"
$env:ADMIN_EMAIL = "admin@shopease.example"

$password = Read-Host "Enter admin password" -AsSecureString

try {
    $env:ADMIN_PASSWORD = [System.Net.NetworkCredential]::new("", $password).Password
    npm.cmd run admin:create
} finally {
    Remove-Item Env:ADMIN_PASSWORD -ErrorAction SilentlyContinue
    Remove-Item Env:ADMIN_NAME
    Remove-Item Env:ADMIN_EMAIL
    Remove-Variable password
}
```

The bootstrap script rejects account creation if an
administrator already exists.

Never commit administrator credentials to GitHub.

### Admin Creation Endpoint

| Method | Endpoint | Access |
|--------|----------|--------|
| POST | /api/admin/accounts | Admin only |

### Request Headers

```http
Authorization: Bearer <admin_token>
Content-Type: application/json
```

### Request Body

```json
{
    "full_name": "New Admin",
    "email": "admin2@example.com",
    "password": "<unique-secure-password>"
}
```

### Password Requirements

- Minimum 15 characters.
- Maximum 72 UTF-8 bytes.

### HTTP Status Codes

| Status | Description |
|--------|-------------|
| 201 | Admin created successfully |
| 400 | Invalid input |
| 401 | Authentication required |
| 403 | Insufficient permissions |
| 409 | Email already registered |

### Software Engineering Principles

- SRP: Separate controllers, services and repositories.
- OCP: Reuse existing authorization middleware.
- DRY: Share account creation and validation logic.
- Dependency Injection: Pass the persistence function
  to the shared account creation function.
- Repository Pattern: Encapsulate database operations.

### Automated Tests

- 9 admin unit tests.
- 8 admin integration tests.

Run the test suites:

```bash
npm test
npm run test:integration
```

Integration tests use the isolated shopease_test database
and automatically remove temporary accounts.


