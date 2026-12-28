
# ShopEase Backend Tests

## Overview

This directory contains automated unit tests, integration
tests, and server smoke tests for the ShopEase project.

KAN-30 coordinates unit test coverage across the team.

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
| server.test.js | Server smoke tests |
| auth.integration.test.js | Registration integration tests |
| auth.login.integration.test.js | Login integration tests |

## Running Tests

From the backend directory:

```bash
npm ci
npx prisma generate
npm test
```

## Running Unit Tests Only

```bash
node --test tests/*.unit.test.js
```

## Running Code Coverage

```bash
node --experimental-test-coverage --test tests/*.unit.test.js
```

## Test Results

| Test Suite | Passed |
|---|---:|
| Registration Unit Tests | 5 |
| Login Unit Tests | 4 |
| Authentication Edge Cases | 14 |
| User Repository Unit Tests | 6 |
| Server Smoke Tests | 1 |
| Total | 30 |

- Total unit tests: 29
- Server smoke tests: 1
- Passed: 30
- Failed: 0
- Success rate: 100%

## Code Coverage Results

| File | Lines | Branches | Functions |
|---|---:|---:|---:|
| authService.js | 100% | 91.89% | 100% |
| userRepository.js | 100% | 100% | 100% |
| prismaClient.js | 100% | 100% | 100% |
| Overall reported coverage | 100% | 92.68% | 100% |

Coverage results apply only to the files included in
the current unit test coverage report.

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

## Repository Test Coverage

- Successful user creation.
- Correct Prisma query parameters.
- Password hash exclusion from registration results.
- Finding users by email.
- Handling missing users.
- Propagating database errors.

Prisma is mocked before loading the repository.
No real database queries are executed by these tests.

## Team Coverage Matrix

| Feature | Status |
|---|---|
| Authentication | Tested |
| User Repository | Tested |
| Products | Pending feature owner tests |
| Shopping Cart | Pending feature owner tests |
| Orders | Pending feature owner tests |
| Discounts | Pending feature owner tests |
| Reviews | Pending feature owner tests |

## Integration Tests

Integration tests are maintained separately under KAN-31
and require a dedicated PostgreSQL test database.

## Requirements Traceability

Test cases must be linked to the corresponding SRS
requirements and RTM identifiers under KAN-38.

## Pending Acceptance

- Review unit tests from remaining feature owners.
- Verify coverage of remaining business logic.
- Review and approve the pull request.

KAN-30 local authentication and repository testing
has been completed successfully.

Full team acceptance remains pending.
