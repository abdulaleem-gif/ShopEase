# ShopEase Backend Tests

## Overview

This directory contains automated unit tests, integration
tests, and server smoke tests for the ShopEase project.

KAN-30 coordinates unit test coverage across the team.

The feature branch has been updated with the latest main
branch, including role-based authorization and Docker
configuration and the KAN-39 security logging fix.

## Testing Tools

- Node.js built-in test runner (node:test).
- Node.js strict assertions.
- Mocked repositories.
- Mocked Prisma Client.
- Built-in Node.js code coverage.

Unit tests do not require a running PostgreSQL database.

## Test Files

| File | Purpose |
|---|---|
| auth.unit.test.js | Registration unit tests |
| auth.login.unit.test.js | Login unit tests |
| auth.edge-cases.unit.test.js | Authentication edge cases |
| userRepository.unit.test.js | Repository unit tests |
| authorization.unit.test.js | Authentication middleware and role authorization |
| security.unit.test.js | Sensitive logging regression test |
| server.test.js | Server smoke tests |
| auth.integration.test.js | Registration integration tests |
| auth.login.integration.test.js | Login integration tests |
| authorization.integration.test.js | Authorization integration tests |

## Running Tests

From the backend directory:

```bash
npm ci
npx prisma generate
npm test
```

On Windows PowerShell:

```powershell
npm.cmd test
```

## Running Unit Tests Only

```bash
node --test tests/*.unit.test.js
```

## Running Code Coverage

```bash
node --experimental-test-coverage --test tests/*.unit.test.js
```

## Latest Verification

- Verification date: 2026-12-29
- Branch: feature/KAN-30-unit-tests
- Merge commit: 7abb376
- Latest main merged successfully.
- Merge conflicts: None.

## Test Results

| Test Suite | Passed |
|---|---:|
| Registration Unit Tests | 5 |
| Login Unit Tests | 4 |
| Authentication Edge Cases | 14 |
| User Repository Unit Tests | 6 |
| Authorization Unit Tests | 9 |
| Security Regression Test | 1 |
| Server Smoke Tests | 1 |
| Total | 40 |

- Total unit and security tests: 39
- Server smoke tests: 1
- Passed: 40
- Failed: 0
- Cancelled: 0
- Skipped: 0
- Success rate: 100%
- Execution time: 3631.05 ms

## Code Coverage Results

The coverage command completed successfully.

- Unit and security tests executed: 39
- Passed: 39
- Failed: 0
- Execution time: 4836.92 ms

| File | Lines | Branches | Functions |
|---|---:|---:|---:|
| authMiddleware.js | 89.19% | 81.25% | 100% |
| roleMiddleware.js | 100% | 100% | 100% |
| prismaClient.js | 100% | 100% | 100% |
| userRepository.js | 71.79% | 100% | 66.67% |
| authService.js | 100% | 91.89% | 100% |
| authController.js | 12.00% | 100% | 0.00% |
| healthController.js | 33.33% | 100% | 0.00% |
| adminAccessRoutes.js | 80.00% | 100% | 0.00% |
| authRoutes.js | 100% | 100% | 100% |
| server.js | 75.61% | 42.86% | 28.57% |
| Overall reported coverage | 79.73% | 86.67% | 47.62% |

Coverage results apply only to the files included in
the current unit test coverage report.

The coverage scope has expanded following the merge
with main.

The KAN-39 security regression test expands coverage
to controllers, routes and server.js. The overall
coverage percentages are therefore not directly
comparable with the previous narrower report.

The security regression test verifies that malformed
JSON does not expose sensitive request data in logs.

The repository now includes findById, which is not
directly covered by the existing repository unit tests.

Additional tests are needed for uncovered repository
and authentication middleware paths.

These coverage results do not represent full project
coverage.

## Authentication Test Coverage

- Valid registration and login.
- Invalid registration and login inputs.
- Duplicate email handling.
- Full name length validation.
- Email length validation.
- Password length and UTF-8 byte limits.
- Email and full name normalization.
- Password hashing.
- Invalid credentials.
- Missing and invalid JWT secrets.
- JWT claims and expiration.
- Admin and customer role handling.
- Password hash protection.
- Unexpected repository errors.

## Authorization Test Coverage

- Authenticate valid tokens using the current database role.
- Reject missing tokens.
- Reject invalid tokens.
- Reject expired tokens.
- Reject tokens belonging to deleted users.
- Allow authorized administrator access.
- Reject customer access to administrator routes.
- Allow customer access to customer routes.
- Reject unauthenticated users.

## Repository Test Coverage

- Successful user creation.
- Correct Prisma query parameters.
- Password hash exclusion from registration results.
- Finding users by email.
- Handling missing users.
- Propagating database errors.

Prisma is mocked before loading the repository.
No real database queries are executed by these tests.

Direct unit test coverage for findById remains pending.

## Team Coverage Matrix

| Feature | Status |
|---|---|
| Authentication | Tested |
| Role-Based Authorization | Tested |
| Sensitive Data Logging | Regression test passed |
| User Repository | Tested with remaining coverage gaps |
| Products | Pending feature owner tests |
| Categories | Pending feature owner tests |
| Shopping Cart | Pending feature owner tests |
| Orders | Pending feature owner tests |
| Discounts | Pending feature owner tests |
| Reviews | Pending feature owner tests |

## Integration Tests

Integration tests are maintained separately under KAN-31
and require a dedicated PostgreSQL test database.

Integration tests were not executed as part of this
KAN-30 verification run.

## Requirements Traceability

Test cases must be linked to the corresponding SRS
requirements and RTM identifiers under KAN-38.

## Completed Verification

- [x] Update the branch with the latest main.
- [x] Complete the merge successfully.
- [x] Run all unit and server smoke tests.
- [x] Verify that all 40 tests pass.
- [x] Run the unit test coverage report.
- [x] Update the coverage documentation.

## Pending Acceptance

- [ ] Review and approve the current pull request.
- [ ] Add direct unit tests for findById.
- [ ] Improve uncovered middleware paths.
- [ ] Review tests from remaining feature owners.
- [ ] Verify coverage of remaining business logic.
- [ ] Complete full team acceptance.

## Conclusion

The current authentication, repository, authorization,
and server smoke tests have passed successfully.

The current pull request can proceed to team review.

KAN-30 must remain open until the remaining business
features have been implemented and tested by the
responsible feature owners.

## KAN-28 Integration Baseline - December 30, 2026

Application baseline: 316e7f7.

Branch: feature/KAN-28-rest-api-integration.

### Updated Automated Test Results

| Metric | Result |
|---|---:|
| Unit and Server Tests | 135 |
| Passed | 135 |
| Failed | 0 |
| Skipped | 0 |
| Cancelled | 0 |
| Pass Rate | 100% |
| Duration | 5626.6405 ms |

### Verified Test Areas

- User registration and login.
- Authentication edge cases.
- Role-based authorization.
- Secure administrator creation.
- User repository operations.
- Product management.
- Category management.
- Shopping cart operations.
- Customer order management.
- Order status transition rules.
- Simulated payment processing.
- Product reviews and ratings.
- Discount management.
- Sensitive error logging.
- Server endpoints.
- Repository architecture boundaries.

### Execution Command

Run from the backend directory:

    npm test

The historical code coverage measurements apply only
to their original tested baseline.

Updated application-wide coverage has not been measured.

All 135 available unit and server tests passed.
Additional feature-specific tests and team review
remain necessary for final acceptance.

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
