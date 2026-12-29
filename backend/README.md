# Backend

The backend will implement the REST API, business logic and data access layers in the ShopEase SRS.

- `controllers/`: REST API request and response handling.
- `services/`: Business rules and application operations.
- `repositories/`: Database access and persistence.
- `models/`: Application entities and data models.
- `tests/`: Backend unit and integration tests.

Planned authentication: JWT with role-based authorization. The backend uses JavaScript on Node.js, without an external framework for now. Only a technical health endpoint (GET /api/health) and static frontend serving are implemented. Business endpoints, authentication and database integration are future sprint tasks.

## Run locally

Requires Node.js 20 or newer. From the repository root:

```sh
cd backend
npm start
```

Open http://localhost:3000 to see the starter page. Run `npm test` in the backend directory to check the starter server. No npm dependencies are required.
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