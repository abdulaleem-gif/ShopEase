# ShopEase – Non-Functional Requirements Verification

## 1. Document Information

| Field | Value |
|---|---|
| Project | ShopEase |
| Jira Task | KAN-39 |
| Task Name | Verify Non-Functional Requirements |
| Prepared By | Abdallah Al-Rjoob |
| Date | December 28, 2026 |
| Branch | feature/KAN-39-verify-nfr |
| Baseline Commit | 27ecfe4 |
| Status | In Progress |

## 2. Objective

The objective of this document is to verify the available non-functional requirements of ShopEase, including security, reliability, performance, error handling, authentication, authorization, and data persistence.

This document records actual local test results and identifies requirements that cannot yet be verified because of implementation dependencies.

## 3. Test Environment

| Component | Configuration |
|---|---|
| Operating System | Windows |
| Runtime | Node.js v24.24.0 |
| Package Manager | npm 11.21.3 |
| Backend Framework | Express.js |
| Database | PostgreSQL |
| ORM | Prisma |
| Test Database | shopease_test |
| Docker Compose | v5.8.1 |
| Testing Framework | Node.js Test Runner |
| Environment | Local Development and Testing |

Docker Compose was available, but the reliability measurement reported below was performed using a local Node.js server.

## 4. Automated Testing Results

The following commands were executed from the backend directory:

```bash
npm test
npm run test:integration
```

| Test Category | Total | Passed | Failed |
|---|---:|---:|---:|
| Unit and Server Tests, including Security Regression | 20 | 20 | 0 |
| Integration Tests | 17 | 17 | 0 |
| Total | 37 | 37 | 0 |

Overall test pass rate: 100%.

Execution durations:

- Unit and server tests: 2305.6756 ms.
- Integration tests: 5283.3446 ms.
- Total execution duration: approximately 7.59 seconds.
- Skipped tests: 0.
- Cancelled tests: 0.

## 5. Security Verification

### 5.1 Password Hashing

Status: Verified locally.

The authentication service uses bcryptjs with a cost factor of 12 to hash user passwords before storing them in the database.

Verification includes:

- Password hashing before database storage.
- Password validation during registration.
- Password verification during login.
- Rejection of incorrect passwords.
- Rejection of invalid registration input.
- Exclusion of password hashes from registration responses.

Registration integration tests confirmed that the stored password hash matches the supplied password through bcrypt comparison.

### 5.2 Authentication

Status: Verified locally.

The system uses JSON Web Tokens (JWT) for authentication.

Verified controls include:

- Successful customer login.
- Successful administrator login.
- Rejection of incorrect credentials.
- Rejection of missing tokens.
- Rejection of invalid tokens.
- Rejection of expired tokens.
- Rejection of tokens belonging to deleted users.

### 5.3 Role-Based Authorization

Status: Verified locally for the available protected endpoints.

The system implements server-side role-based authorization.

Verified scenarios include:

- Customers can access their own profile.
- Customers cannot access the protected administrator endpoint.
- Administrators can access the protected administrator endpoint.
- Authorization uses the current database role rather than relying exclusively on the token role.
- Unauthenticated users are rejected.

Authorization of future product, order, discount, and payment endpoints requires additional verification.

### 5.4 Sensitive Data Protection in Server Logs

Status: Verified for the tested malformed JSON request.

During security verification, a vulnerability was identified in the server error handler.

The previous implementation logged the complete error object:

```javascript
console.error(err);
```

Malformed JSON requests could cause sensitive request data, including passwords, to appear in server logs.

The error handler was updated to record only the HTTP error status:

```javascript
const status = err.status || 500;

console.error('Request failed', { status });
```

A security regression test was added:

```text
backend/tests/security.unit.test.js
```

The test verifies that:

- Malformed JSON receives HTTP 400.
- The response contains a generic error message.
- The server records an error event.
- The synthetic password does not appear in the captured logs.

Test result:

```text
Malformed JSON does not expose sensitive data in server logs

Tests: 1
Passed: 1
Failed: 0
```

Only synthetic test credentials were used.

This result does not establish that every logging path in the application is free of sensitive information.

### 5.5 Payment Data Security

Status: Blocked.

The payment API was not available in the tested baseline.

The following checks must be performed after payment functionality becomes available:

- Use synthetic payment information only.
- Validate payment input.
- Verify authorization of payment operations.
- Verify that sensitive payment information is not exposed in responses.
- Verify that sensitive payment information is not exposed in logs.
- Verify that prohibited sensitive payment data is not stored.

No real payment card details were used during verification.

## 6. Reliability Verification

### 6.1 Local Health Endpoint Test

A local reliability test was performed against:

```http
GET /api/health
```

Test conditions:

- 100 sequential HTTP requests.
- Local loopback address: 127.0.0.1.
- Dynamically allocated server port.
- Request timeout: 5000 milliseconds.
- No concurrent load.
- Node.js performance timer.
- Successful requests required HTTP 200 and a response status of "ok".
- Response measurements included reading and parsing the JSON response.

### 6.2 Reliability Results

| Metric | Actual Result |
|---|---:|
| Total Requests | 100 |
| Successful Requests | 100 |
| Failed Requests | 0 |
| Observed Success Rate | 100% |
| Observed Error Rate | 0% |
| Average Response Time | 1.79 ms |
| Minimum Response Time | 0.46 ms |
| Maximum Response Time | 62.03 ms |

Result: Passed under the tested local conditions.

All 100 requests completed successfully.

These measurements represent a limited local health endpoint test and must not be interpreted as production availability or application-wide reliability guarantees.

### 6.3 Reproducible Reliability Test

Script: backend/scripts/verify-reliability.js

Run from the backend directory:

    node --check scripts/verify-reliability.js
    node --env-file=.env.test scripts/verify-reliability.js

### 6.4 Repeated Verification Results

Verification date: 2026-12-29.

| Metric | Run 1 | Run 2 | Run 3 |
|---|---:|---:|---:|
| Successful Requests | 100 | 100 | 100 |
| Failed Requests | 0 | 0 | 0 |
| Success Rate | 100% | 100% | 100% |
| Average Response | 1.79 ms | 8.38 ms | 1.67 ms |
| Minimum Response | 0.46 ms | 1.02 ms | 0.48 ms |
| Maximum Response | 62.03 ms | 96.07 ms | 67.65 ms |

All 300 local requests passed.

These results do not establish production reliability or NF01 compliance.

## 7. Performance Verification

### 7.1 Product Search Performance – NF01

Requirement:

Product search response time must satisfy the SRS target of 2 seconds.

Status: Blocked.

The product search endpoint was not available in the tested baseline. Therefore, compliance with NF01 could not be measured.

The local health endpoint average response time of 1.79 ms is not evidence of product search performance.

### 7.2 Planned Product Search Test

Once the search API becomes available:

1. Prepare a representative product dataset.
2. Record the dataset size and test environment.
3. Execute repeated product search requests.
4. Measure response times.
5. Record minimum, average, maximum, and percentile response times.
6. Compare the results against the NF01 acceptance threshold.
7. Document unsuccessful requests and performance limitations.

## 8. Error Handling Verification

The available automated tests verified rejection of several invalid operations.

| Scenario | Result |
|---|---|
| Invalid registration email | Passed |
| Short password | Passed |
| Duplicate email | Passed |
| Incorrect login credentials | Passed |
| Invalid login input | Passed |
| Missing authentication token | Passed |
| Invalid authentication token | Passed |
| Expired authentication token | Passed |
| Unauthorized administrator access | Passed |
| Malformed JSON | Passed |
| Missing routes | Passed |
| Sensitive data protection in tested error logs | Passed |

The malformed JSON regression test also confirmed that the client receives a generic error response instead of sensitive request details.

## 9. Database Persistence

Status: Verified locally for registration.

Integration tests were executed against the separate PostgreSQL test database:

```text
shopease_test
```

Verified scenarios include:

- Successful registration and database storage.
- Password hash storage.
- Duplicate email rejection.
- Authentication using stored user information.
- Authorization using the current database role.
- Rejection of tokens associated with deleted users.

Persistence of products, carts, orders, reviews, discounts, and payments requires further verification when the relevant implementations are available.

## 10. Production Reliability Limitations

The following production-level requirements have not been verified:

- Production uptime.
- Mean Time Between Failures (MTBF).
- Long-term production error rate.
- Concurrent user capacity.
- Production load performance.
- Production recovery and availability.

A successful local test involving 100 requests is insufficient to establish these production-level metrics.

Production monitoring and additional load and reliability testing are required.

## 11. Verification Summary

| Requirement | Verification Status |
|---|---|
| Password Hashing | Verified Locally |
| Authentication | Verified Locally |
| Role-Based Authorization | Verified for Available Endpoints |
| Sensitive Data Protection in Tested Logs | Verified Locally |
| Automated Testing | 37/37 Passed |
| Local Health Endpoint Reliability | 300/300 Passed across three local runs |
| Error Handling | Verified for Tested Scenarios |
| Registration Database Persistence | Verified Locally |
| Product Search Performance – NF01 | Blocked |
| Payment Data Security | Blocked |
| Production Uptime | Not Verified |
| Production MTBF | Not Verified |
| Production Error Rate | Not Verified |

## 12. Evidence and Modified Files

The verification evidence includes:

- Automated unit and server test results.
- Automated integration test results.
- Security regression test results.
- Local reliability measurements.
- Test environment version information.
- Source code inspection.

Modified and added files:

```text
backend/server.js
backend/tests/security.unit.test.js
backend/scripts/verify-reliability.js
docs/NFR-verification.md
```

No environment files, passwords, database credentials, JWT secrets, or real payment details should be committed.

## 13. Remaining Actions

- [x] Verify password hashing.
- [x] Verify authentication.
- [x] Verify role-based authorization for available endpoints.
- [x] Identify sensitive logging vulnerability.
- [x] Implement secure error logging.
- [x] Add security regression test.
- [x] Execute all 37 automated tests.
- [x] Execute three local reliability runs (300 requests).
- [x] Add and verify a reproducible reliability script.
- [x] Verify registration database persistence.
- [x] Document available verification evidence.
- [ ] Measure product search performance against NF01.
- [ ] Verify simulated payment data security.
- [ ] Verify production-level reliability requirements.
- [ ] Submit changes for team review.
- [x] Record current security fix evidence in KAN-38, PR #13, commit 316a954.
- [ ] Update the RTM with final verification evidence.

## 14. Conclusion

The available ShopEase functionality demonstrated successful local security and reliability verification.

All 37 automated tests passed after synchronization with main. All 300 requests across three local runs passed. The reusable script recorded an average response time of 1.67 ms.

A sensitive data logging vulnerability was identified, corrected, and covered by an automated regression test.

At the original baseline, product search performance, payment security, and production-level reliability remained unverified. See Section 15 for updated evidence.

KAN-39 should remain in progress until the outstanding acceptance criteria are verified and the results are reviewed by the team.

## 15. KAN-28 Integration Baseline Verification

Verification date: 2026-12-30.

Application baseline: 316e7f7.

Branch: feature/KAN-28-rest-api-integration.

### Automated Test Results

| Test Category | Total | Passed | Failed |
|---|---:|---:|---:|
| Unit and Server Tests | 135 | 135 | 0 |
| Integration Tests | 44 | 44 | 0 |
| Total | 179 | 179 | 0 |

- Pass rate: 100%.
- Skipped tests: 0.
- Cancelled tests: 0.
- Unit and server duration: 5626.6405 ms.
- Integration duration: 9328.151 ms.

### NF01 Product Search Performance

Status: Passed under tested local conditions.

| Metric | Result |
|---|---:|
| Active Product Dataset | 3 |
| Total Search Requests | 100 |
| Successful Requests | 100 |
| Failed Requests | 0 |
| Requests Above 2000 ms | 0 |
| Minimum Response Time | 3.48 ms |
| Average Response Time | 4.42 ms |
| Maximum Response Time | 8.64 ms |
| P95 Response Time | 7.51 ms |
| P99 Response Time | 8.60 ms |
| Required Threshold | 2000 ms |

Test environment:

- Windows local development environment.
- Docker Compose backend.
- PostgreSQL database.
- HTTP requests through 127.0.0.1:3000.
- 100 sequential search requests.
- Five search query variations.
- Response measurement includes JSON parsing.

Reproduce from the repository root after the backend is ready:

    node backend/scripts/verify-search-performance.js

The initial attempt failed before backend readiness was
confirmed. After successful health and product API checks,
the repeated execution passed all 100 requests.

The measured search response times satisfy the NF01
threshold under these limited local test conditions.

This test does not establish performance under concurrent
load, large datasets, or production conditions.

### Remaining Verification

- Representative large-dataset search performance.
- Concurrent user performance.
- Complete simulated payment security verification.
- Product ownership enforcement.
- Inventory consistency during checkout.
- Production reliability.
- Team review and final acceptance.

The historical results above remain valid for their
original repository baselines.

## 16. Latest NF01 and Docker Verification

Application baseline: 9e1fdf4.
Enhanced search verification script: d207b1a.

### NF01 Search Results

| Metric | Result |
|---|---:|
| Active Products | 3 |
| Total Requests | 100 |
| Successful Requests | 100 |
| Failed Requests | 0 |
| Incorrect Search Results | 0 |
| Requests Above 2000 ms | 0 |
| Minimum | 3.51 ms |
| Average | 4.88 ms |
| Maximum | 8.71 ms |
| P95 | 7.56 ms |
| P99 | 8.38 ms |
| Threshold | 2000 ms |

The enhanced script compares returned product IDs
against expected case-insensitive search matches.

The test uses five query variations, including
matching and non-matching queries.

Reproduce from the repository root:

    node backend/scripts/verify-search-performance.js

The test assumes a stable product dataset and measures
100 sequential local requests. Large datasets, concurrent
load and production performance remain unverified.

### Graceful Shutdown Verification

| Metric | Before Fix | After Fix |
|---|---:|---:|
| Docker Stop Duration | 15.3 seconds | 0.3 seconds |
| Exit Code | 137 | 0 |
| Graceful Shutdown | Failed | Passed |

Node.js now receives termination signals directly
through the corrected Docker startup command.

Database disconnection, backend restart and health
check were confirmed.

Automated tests: 136 unit and server tests plus
44 integration tests passed before the Docker fix.

Shutdown during active requests and production-level
reliability have not been verified.

KAN-39 remains In Progress pending remaining
verification and team acceptance.

## 17. Checkout Reliability and Data Consistency

Date: 2026-12-30.
Tested baseline: f0ce99f.

### Automated Regression Results

| Metric | Result |
|---|---:|
| Unit and Server Tests | 136 |
| Integration Tests | 46 |
| Total Passed | 182 |
| Failed | 0 |
| Skipped | 0 |
| Cancelled | 0 |
| Pass Rate | 100% |
| Combined Duration | 14.45 seconds |

### Data Consistency Verification

| Scenario | Result |
|---|---|
| Atomic stock deduction | PASS |
| Insufficient stock rejection | PASS |
| Duplicate concurrent checkout prevention | PASS |
| Two customers competing for the last item | PASS |
| Stock preservation after declined payment | PASS |
| Stock rollback after payment persistence failure | PASS |
| Cart clearing after successful checkout | PASS |

The order, inventory update, payment persistence and cart
clearing operations execute within a database transaction.

Simulated card payments do not charge real money.

### Local Deployment Verification

- Docker image build completed successfully.
- PostgreSQL container healthy.
- Backend health endpoint returned status ok.
- No pending database migrations.
- Product search returned the expected Wireless Mouse record.

### Limitations

The earlier NF01 performance results remain valid only
for their original local test conditions.

The concurrency tests establish correctness for the tested
checkout scenarios, not general load capacity.

Complete browser checkout verification, production
reliability, large-dataset performance, product ownership,
complete security verification and team acceptance
remain pending.

KAN-39 remains In Progress.

## 18. Admin Security and Final Local Regression

Date: 2026-12-30.
Tested baseline: 62475f9.

| Metric | Result |
|---|---:|
| Unit and Server Tests | 166 |
| Integration Tests | 69 |
| Total Passed | 235 |
| Failed | 0 |
| Skipped | 0 |
| Cancelled | 0 |
| Pass Rate | 100% |
| Combined Duration | 16.55 seconds |

### Authorization Verification

- Product ownership assigned by the authenticated administrator.
- Client-supplied ownership cannot override the authenticated owner.
- Administrators can modify their own products.
- Unauthorized product updates and deletions are rejected.
- Unauthorized discount creation, updates and deletions are rejected.
- Customer access to administrator order and discount APIs is rejected.
- Administrator order responses exclude sensitive user data.

### Reliability Verification

- Shared cart and order pricing.
- Atomic inventory deduction.
- Concurrent checkout protection.
- Payment failure and transaction rollback.
- Successful local Docker build and health check.

### Limitations

The results establish correctness for the tested scenarios.
They do not establish complete security, production reliability
or large-scale performance.

Browser verification, full order lifecycle support,
updated code coverage and team acceptance remain pending.

KAN-39 remains In Progress.

## 19. Final Integration Security and Reliability Update

Date: 2026-12-30.

Integration branch:
fix/KAN-28-frontend-api-integration

### Security Controls

| Requirement | Implementation | Status |
|---|---|---|
| Password protection | bcrypt password hashing | Implemented |
| Authentication | JWT authentication | Implemented |
| Role-based authorization | Server-side middleware | Implemented |
| Product ownership | Administrator ownership validation | Implemented |
| Order ownership | Filtered administrator order access | Implemented |
| Discount ownership | Filtered administrator discount access | Final verification pending |
| Shared order protection | Read-only access for partial owners | Implemented |
| Payment data protection | Simulated payments only | Implemented |
| Sensitive error logging | Sanitized server error handling | Implemented |

### Reliability Controls

- Atomic inventory deduction.
- Transactional order and payment persistence.
- Duplicate checkout protection.
- Transaction rollback on payment persistence failure.
- Valid order status transitions.
- Concurrent order update protection.
- Independent payment and delivery states.

### Database and UI Integration

- Product ownership migration applied to the local
  development database.
- Prisma Client generated successfully.
- Administrator dashboard connected to the backend.
- Product, category, order and discount summaries
  loaded successfully.

### Final Verification

- Complete unit test execution: Pending.
- Complete integration test execution: Pending.
- Browser workflow verification: Pending.
- Docker verification after final integration: Pending.
- Product search performance verification: Pending
  on the final baseline.

### Limitations

Previous test results and performance measurements
apply only to their recorded repository baselines.

Production uptime, MTBF and large-scale concurrent
performance have not been verified.

No real payment card credentials are required,
processed or stored.

## Final System Verification - 2026-12-30

### Automated Testing

| Test Suite | Total | Passed | Failed |
|---|---:|---:|---:|
| Unit and Server Tests | 179 | 179 | 0 |
| Integration Tests | 90 | 90 | 0 |
| Total | 269 | 269 | 0 |

### NF01 - Search Performance

- Total requests: 100
- Successful requests: 100
- Failed requests: 0
- Average response time: 1.64 ms
- Maximum response time: 6.95 ms
- Required threshold: 2000 ms
- Active product dataset: 3
- Result: PASS

### NF04 - Local Reliability Verification

- Total requests: 100
- Successful requests: 100
- Failed requests: 0
- Success rate: 100%
- Error rate: 0%
- Average response time: 0.79 ms
- Maximum response time: 30.42 ms
- Result: PASS (local environment)

Production uptime and MTBF require long-term monitoring
and have not been verified by this test.

### Docker Integration Verification

- Docker Engine: 29.10.2
- Docker Compose: 5.8.1
- Backend container: Running
- PostgreSQL container: Healthy
- Health endpoint: PASS
- Database seeding: PASS
- Product retrieval API: PASS
- Application port: 3001

### Verification Summary

All 269 automated tests passed successfully.
Local search performance and reliability tests passed.
Docker backend and database integration passed.

Final browser-based frontend and migration status
verification should be recorded separately.