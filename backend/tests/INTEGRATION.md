# ShopEase Integration Tests

## Overview

Task: KAN-31 - Implement Integration Tests

Integration tests verify the interaction between
REST APIs, business logic, Prisma, and PostgreSQL.

These tests use a real, separate test database
instead of mocked database dependencies.

The feature branch has been updated with the latest
main, including role-based authorization and Docker
configuration, KAN-30 unit tests and the KAN-39 security fix.

## Prerequisites

- Node.js 20 or later.
- PostgreSQL.
- Prisma Client.
- A separate database named shopease_test.

## Test Database Configuration

Create a PostgreSQL database named shopease_test.

Create a local .env.test file inside the backend
directory with the following variables:

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/shopease_test"
JWT_SECRET="YOUR_64_CHARACTER_HEX_SECRET"
```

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
- Use unique email addresses for test accounts.
- Cleanup must delete only test-created records.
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

This applies pending Prisma migrations to the test database.

## Run Integration Tests

```bash
npm run test:integration
```

## Run Unit and Server Tests

```bash
npm test
```

## Windows PowerShell Commands

```powershell
npm.cmd run test:prepare
npm.cmd test
npm.cmd run test:integration
```

## Run Authentication Flow Tests Only

```bash
node --env-file=.env.test --test tests/auth.flow.integration.test.js
```

## Run Authorization Integration Tests Only

```bash
node --env-file=.env.test --test tests/authorization.integration.test.js
```

## Latest Verification

- Verification date: 2026-12-29
- Branch: feature/KAN-31-integration-tests
- Merge commit: e77807c
- Latest main merged successfully.
- Merge conflicts: None.
- Database: shopease_test.
- Prisma migrations: No pending migrations.

## Integration Test Files

| File | Tests |
|---|---:|
| auth.integration.test.js | 4 |
| auth.login.integration.test.js | 5 |
| auth.flow.integration.test.js | 6 |
| authorization.integration.test.js | 8 |
| Total | 23 |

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

## Authorization Integration Tests

- Reject missing token through API.
- Reject invalid token through API.
- Allow customer access to own profile.
- Reject customer access to admin API.
- Allow authorized admin access.
- Reject expired token through API.
- Use current database role instead of old token role.
- Reject token belonging to a deleted user.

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
- Server-side authorization.
- Current database role validation.
- Deleted user token rejection.

## Latest Local Test Results

| Test Suite | Passed | Failed |
|---|---:|---:|
| Registration Integration | 4 | 0 |
| Login Integration | 5 | 0 |
| Authentication Flow Integration | 6 | 0 |
| Authorization Integration | 8 | 0 |
| Total Integration Tests | 23 | 0 |
| Unit and Server Tests | 40 | 0 |
| Overall Total | 63 | 0 |

## Execution Summary

| Metric | Result |
|---|---:|
| Total tests | 63 |
| Passed | 63 |
| Failed | 0 |
| Skipped | 0 |
| Cancelled | 0 |
| Success rate | 100% |
| Unit and server execution time | 3884.76 ms |
| Integration execution time | 7717.54 ms |
| Combined execution time | 11602.29 ms |

All executed tests passed successfully.

These results apply to the current feature branch
and the implemented authentication and authorization
features.

They do not represent full integration coverage
of the entire ShopEase application.

## Database Migration Verification

The test preparation command confirmed:

- PostgreSQL database: shopease_test.
- Prisma migration directory contains one migration.
- No pending migrations to apply.

The test database is ready for integration testing.

## Verify Test Data Cleanup

Connect to shopease_test using pgAdmin.

```sql
SELECT current_database() AS database_name,
       COUNT(*) AS remaining_users
FROM users;
```

The previous verification on 2026-12-28 confirmed
zero remaining users in the initially empty
local test database.

The latest verification run passed all integration
test assertions.

Independent database verification on 2026-12-29 confirmed zero remaining users in shopease_test after the latest combined run of 63 tests. The result was verified using pgAdmin.

Do not delete unrelated database records.

## Security Issue Resolution

The sensitive request logging issue was resolved
under KAN-39 in pull request #14.

https://github.com/abdulaleem-gif/ShopEase/pull/14

The fix is now merged into main and integrated
into the KAN-31 feature branch.

The malformed JSON integration test returned
HTTP 400 successfully.

The observed server log was:

    Request failed { status: 400 }

No sensitive request body appeared in the observed log.

The automated security regression test also passed.

Do not include sensitive request bodies or
credentials in test reports.


## Team Integration Coverage

| Feature | Status |
|---|---|
| Registration API | Passed |
| Login API | Passed |
| Authentication Flow | Passed |
| Database Persistence | Passed |
| Test Data Cleanup Assertions | Passed |
| Role-Based Authorization | Passed |
| Customer Profile Access | Passed |
| Admin Access Authorization | Passed |
| Expired Token Handling | Passed |
| Deleted User Token Handling | Passed |
| Products CRUD | Pending |
| Categories CRUD | Pending |
| Shopping Cart | Pending |
| Orders and State Changes | Pending |
| Discounts | Pending |
| Reviews | Pending |
| Business Endpoint Authorization | Pending |
| Sensitive Error Logging | Fix integrated and regression test passed |

Each feature owner is responsible for implementing
integration tests for their own business features.

## Requirements Traceability

Integration test cases must be linked to the
corresponding SRS requirements and RTM identifiers
under KAN-38.

## Completed Verification

- [x] Update branch with latest main.
- [x] Complete merge without conflicts.
- [x] Verify separate test database.
- [x] Verify Prisma migration status.
- [x] Run all unit and server tests.
- [x] Run all integration tests.
- [x] Verify 63 out of 63 tests passed.
- [x] Verify and document the KAN-39 security fix.
- [x] Update integration testing documentation.

## Pending Acceptance

- [x] Independent post-run database cleanup verification.
- [ ] Complete remaining feature integration tests.
- [ ] Verify authorization for all business endpoints.
- [ ] Verify CRUD operations and order state changes.
- [x] Integrate and verify the KAN-39 security fix.
- [ ] Link test cases to SRS and RTM identifiers.
- [ ] Complete team review and approval.

## Conclusion

All 23 integration tests and 40 unit and server
tests passed successfully after merging main.

The current authentication and authorization
integration tests are ready for team review.

KAN-31 remains In Progress until the remaining
team integration tests are implemented and reviewed.

## KAN-28 Integration Baseline - December 30, 2026

Application baseline: 316e7f7.

Branch: feature/KAN-28-rest-api-integration.

### Updated Integration Test Results

| Test Area | Passed | Failed |
|---|---:|---:|
| Secure Admin Creation | 8 | 0 |
| Authentication Flow | 6 | 0 |
| Registration | 4 | 0 |
| Login | 5 | 0 |
| Authorization | 8 | 0 |
| Orders and Payments | 13 | 0 |
| Total Integration Tests | 44 | 0 |
| Unit and Server Tests | 135 | 0 |
| Overall Total | 179 | 0 |

### Execution Summary

- Passed tests: 179.
- Failed tests: 0.
- Skipped tests: 0.
- Cancelled tests: 0.
- Pass rate: 100%.
- Unit and server duration: 5626.6405 ms.
- Integration duration: 9328.151 ms.
- Combined duration: approximately 14.95 seconds.

### Additional Verified Scenarios

- Secure administrator creation.
- Prevention of unauthorized administrator creation.
- Customer order ownership.
- Customer order details.
- Rejection of empty checkout.
- Order creation with discounts.
- Cart clearing after successful checkout.
- Rejection of unavailable products.
- Prevention of duplicate concurrent checkout.
- Successful simulated card payment.
- Declined simulated card payment.
- Transaction rollback when payment persistence fails.

### Remaining Integration Coverage

- Complete product CRUD integration tests.
- Complete category CRUD integration tests.
- Shopping cart integration tests.
- Discount management integration tests.
- Product review integration tests.
- Product ownership authorization.
- Inventory validation and stock consistency.
- Administrator order management.
- Complete frontend end-to-end verification.

### Reproduction

Run from the backend directory:

    npm run test:prepare
    npm test
    npm run test:integration

Use only the separate shopease_test database.

The historical results remain valid for their original
repository baselines.

All 179 available automated tests passed on the
integration baseline. This does not establish complete
system integration coverage or final acceptance.

## Latest KAN-28 Verification

Application baseline: 9e1fdf4.

| Test Category | Passed | Failed |
|---|---:|---:|
| Unit and Server Tests | 136 | 0 |
| Integration Tests | 44 | 0 |
| Total | 180 | 0 |

- Pass rate: 100%.
- Skipped tests: 0.
- Cancelled tests: 0.
- Unit and server duration: 5594.7329 ms.
- Integration duration: 9874.1718 ms.
- Combined duration: approximately 15.47 seconds.
- Prisma singleton identity test: Passed.
- Docker graceful shutdown: Passed.
- Database disconnection: Confirmed.
- Docker exit code: 0.
- Backend restart and health check: Passed.

The automated test run was performed before the Docker
startup command fix. The Docker fix was verified separately.

Previous results remain valid for their original baselines.

Complete business integration coverage, inventory consistency,
frontend end-to-end testing and team acceptance remain pending.

## Final Local Checkout Regression - 2026-12-30

Tested application baseline: f0ce99f.
Stock integration: 05ca005.
Additional checkout tests: 4c19825.
Whitespace-only follow-up: 89aaec7.

| Test Category | Passed | Failed |
|---|---:|---:|
| Unit and Server Tests | 136 | 0 |
| Integration Tests | 46 | 0 |
| Total | 182 | 0 |

- Pass rate: 100%.
- Skipped: 0.
- Cancelled: 0.
- Unit and server duration: 5423.659 ms.
- Integration duration: 9030.2204 ms.
- Combined duration: approximately 14.45 seconds.

### Verified Checkout Scenarios

- Atomic stock deduction.
- Insufficient stock rejection.
- Successful simulated card payment.
- Declined payment without stock deduction.
- Stock rollback when payment persistence fails.
- Duplicate concurrent checkout prevention.
- Overselling prevention between two customers.
- Cart clearing after successful checkout.
- Customer order ownership.

The checkout frontend is enabled and includes
cart revalidation after a declined simulated payment.

### Remaining Verification

- Complete browser checkout verification.
- Product ownership enforcement.
- Administrator order management.
- Remaining business integration coverage.
- Updated application-wide code coverage.
- Team review and acceptance.

Run automated tests using the separate test database.

    npm run test:prepare
    npm test
    npm run test:integration

Historical results remain valid for their original baselines.

## Final Local Regression - Admin Integration and Ownership

Date: 2026-12-30.
Tested baseline: 62475f9.

| Test Suite | Passed | Failed |
|---|---:|---:|
| Unit and Server | 166 | 0 |
| Integration | 69 | 0 |
| Total | 235 | 0 |

- Pass rate: 100%.
- Skipped: 0.
- Cancelled: 0.
- Unit duration: 6178.3429 ms.
- Integration duration: 10367.8761 ms.
- Combined duration: approximately 16.55 seconds.

### Additional Integration Evidence

- Eight administrator order integration tests.
- Four administrator discount listing and access tests.
- Seven administrator ownership integration tests.
- Shared cart and order pricing verification.
- Concurrent checkout and stock rollback verification.

Ownership tests use isolated fixtures in shopease_test.
Temporary records are removed after execution.

### Remaining Verification

- Complete browser end-to-end workflows.
- Administrator order status updates.
- Shipping address persistence.
- Application-wide code coverage.
- Team acceptance.

Historical results remain valid for their original baselines.


## Manual Browser Verification - 2026-12-30

Environment: Local Docker deployment.
Automated regression baseline: 62475f9.

### Manual Verification

- Customer purchase workflow reported successful.
- Browser verification performed by the developer.

### Automated Regression

- Unit and Server Tests: 166/166 PASS.
- Integration Tests: 69/69 PASS.
- Total: 235/235 PASS.
- Failed: 0.

### Remaining Limitations

- Detailed browser evidence and screenshots are not attached.
- Administrator order status updates remain pending.
- Shipping address persistence remains pending.
- Team review and acceptance remain pending.
