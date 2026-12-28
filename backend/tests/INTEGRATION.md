
# ShopEase Integration Tests

## Overview

Task: KAN-31 - Implement Integration Tests

Integration tests verify the interaction between
REST APIs, business logic, Prisma, and PostgreSQL.

These tests use a real, separate test database
instead of mocked database dependencies.

## Prerequisites

- Node.js 20 or later.
- PostgreSQL.
- Prisma Client.
- A separate database named shopease_test.

## Test Database Configuration

Create a PostgreSQL database named shopease_test.

Create a local .env.test file inside the backend
directory with the following variables:

DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/shopease_test"
JWT_SECRET="YOUR_64_CHARACTER_HEX_SECRET"

Replace the placeholders with local test credentials.

Generate a separate JWT secret using:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Never commit .env.test or real credentials.

## Database Safety

- Use only the shopease_test database.
- Never run integration tests against the main database.
- Database preparation validates the database name.
- Integration tests validate the database name.
- Each test uses a unique email address.
- Cleanup deletes only records created by the test.
- Test servers use dynamically assigned local ports.
- Database connections are closed after testing.

## Installation

From the backend directory:

```bash
npm ci
npx prisma generate
```

## Verify Database Configuration

```bash
node --env-file=.env.test -e "console.log(new URL(process.env.DATABASE_URL).pathname)"
```

Expected output:

```text
/shopease_test
```

## Prepare Test Database

```bash
npm run test:prepare
```

This applies Prisma migrations to the test database.

## Run Integration Tests

```bash
npm run test:integration
```

## Run Authentication Flow Tests Only

```bash
node --env-file=.env.test --test tests/auth.flow.integration.test.js
```

## Test Files

| File | Tests |
|---|---:|
| auth.integration.test.js | 4 |
| auth.login.integration.test.js | 5 |
| auth.flow.integration.test.js | 6 |
| Total | 15 |

## Registration Integration Tests

- Register user and verify database persistence.
- Reject duplicate email.
- Reject invalid email.
- Reject short password.

## Login Integration Tests

- Customer login.
- Admin login.
- Reject incorrect password.
- Reject unregistered email.
- Reject invalid login input.

## Authentication Flow Integration Tests

- Register and login with the same account.
- Normalize email and full name.
- Reject duplicate email with different capitalization.
- Reject missing full name.
- Reject oversized password.
- Reject malformed JSON requests.

## Additional Assertions

- Password hashing.
- Password hash exclusion from API responses.
- JWT signature verification.
- JWT issuer and audience.
- JWT expiration.
- Customer and admin roles.
- Database persistence.
- Invalid request rejection.
- Automatic test data cleanup.

## Local Test Results

Execution date: 2026-12-28

| Metric | Result |
|---|---:|
| Existing integration tests | 9 |
| New integration tests | 6 |
| Total tests | 15 |
| Passed | 15 |
| Failed | 0 |
| Skipped | 0 |
| Success rate | 100% |
| Remaining users in test database | 0 |

Prisma migration 0_init was successfully applied.

## Verify Test Data Cleanup

Connect to shopease_test using pgAdmin.

```sql
SELECT current_database() AS database_name,
       COUNT(*) AS remaining_users
FROM users;
```

For the initially empty local test database,
the observed remaining user count was zero.

Do not delete unrelated database records.

## Known Security Issue

The malformed JSON test correctly receives HTTP 400.

However, the existing server error handler logs
the malformed request body, which may contain
sensitive information such as passwords.

The team should sanitize error logs and avoid
logging credentials or sensitive request bodies.

This issue requires follow-up before production use.

## Team Integration Coverage

| Feature | Status |
|---|---|
| Registration API | Passed |
| Login API | Passed |
| Authentication Flow | Passed |
| Database Persistence | Passed |
| Test Data Cleanup | Passed |
| Products CRUD | Pending |
| Categories CRUD | Pending |
| Shopping Cart | Pending |
| Orders and State Changes | Pending |
| Discounts | Pending |
| Reviews | Pending |
| Protected Endpoint Authorization | Pending |

Each feature owner is responsible for implementing
integration tests for their own business features.

## Pending Acceptance

- Complete remaining feature integration tests.
- Verify protected endpoints and authorization.
- Verify CRUD operations and order state changes.
- Address sensitive request logging.
- Link test cases to SRS and RTM identifiers.
- Complete team review and approval.

Local authentication integration testing is complete.

KAN-31 remains In Progress until the remaining
team integration tests are implemented and reviewed.
