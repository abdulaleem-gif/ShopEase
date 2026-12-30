# ShopEase - Requirements Traceability Matrix (RTM)

## 1. Document Information

| Field | Value |
|---|---|
| Project | ShopEase |
| Course | Software Engineering Lab |
| Phase | Phase 2 |
| Jira Task | KAN-38 |
| Version | 1.2 - Working Document |
| Last Updated | 2026-12-29 |
| Repository Baseline | 1fe6d48 |
| Status | In Progress |

## 2. Purpose

This Requirements Traceability Matrix links ShopEase requirements to Jira work items, implementation components, test cases, and verification evidence.

The matrix identifies implementation gaps and supports team review and project assessment.

## 3. Requirements Sources

- SE Phase 2-1.pdf, pages 2-5: Use case specifications.
- SE Phase 2-1.pdf, page 6: System class diagram.
- SE Phase 2-1.pdf, page 7: Sequence diagrams.
- SE Phase 2-1.pdf, page 8: State machine models.
- ShopEase Jira project.
- ShopEase GitHub repository.
- Existing automated test files.

The available Phase 2 document does not contain official requirement identifiers or a complete non-functional requirements specification.

The FR and NFR identifiers below are provisional traceability identifiers. They must be reconciled with the approved SRS before final acceptance.

## 4. Status Definitions

| Status | Meaning |
|---|---|
| Merged | Implementation is present in the main branch. |
| Partial | Some required functionality has been implemented. |
| Branch Only | Implementation exists in a feature branch but is not confirmed merged. |
| Pending | Implementation or verification is outstanding. |
| Unverified | Insufficient evidence is available. |

## 5. Functional Requirements Traceability Matrix

| Provisional ID | Requirement | Source | Jira Tickets | Implementation Evidence | Test References | Status |
|---|---|---|---|---|---|---|
| FR-01 | Customer registration | Phase 2, p.2 | KAN-34, KAN-26 | PR #5, authService.js | TC-01, TC-02, TC-11, TC-12, TC-13 | Merged - backend |
| FR-02 | User login | Phase 2, p.2 | KAN-10, KAN-26 | PR #6, authService.js | TC-03, TC-04, TC-11, TC-12, TC-13 | Merged - backend |
| FR-03 | View customer profile | Phase 2, p.2 | KAN-13 | PR #10 | TC-05 | Merged - Verified |
| FR-04 | Update customer profile | Phase 2, p.2 | Ticket not identified | No verified implementation | PT-01 | Pending |
| FR-05 | Add products to cart | Phase 2, p.2 | KAN-20, KAN-26, KAN-28 | Customer frontend branch | PT-02 | Partial |
| FR-06 | Update and remove cart items | Phase 2, p.2 | KAN-20, KAN-26, KAN-28 | Customer frontend branch | PT-03 | Partial |
| FR-07 | Calculate cart total | Phase 2, p.2 | KAN-20 | Backend verification pending | PT-04 | Pending |
| FR-08 | Create and save orders | Phase 2, pp.3,7,8 | KAN-21, KAN-26, KAN-28 | Checkout frontend branch | PT-05 | Partial |
| FR-09 | Prevent empty-cart orders | Phase 2, pp.3,8 | KAN-21 | Backend verification pending | PT-06 | Pending |
| FR-10 | View discounts and offers | Phase 2, p.3 | KAN-23, KAN-28 | API verification pending | PT-07 | Pending |
| FR-11 | Apply eligible discounts | Phase 2, p.3 | KAN-23 | Backend verification pending | PT-08 | Pending |
| FR-12 | Reject invalid or expired offers | Phase 2, p.3 | KAN-23 | Backend verification pending | PT-09 | Pending |
| FR-13 | Submit product ratings and reviews | Phase 2, p.4 | KAN-22, KAN-26, KAN-28 | Customer frontend branch | PT-10 | Partial |
| FR-14 | Validate review eligibility and comments | Phase 2, p.4 | KAN-22 | Backend verification pending | PT-11 | Pending |
| FR-15 | Admin product management | Phase 2, p.4 | KAN-16, KAN-27, KAN-28 | Admin dashboard branch | PT-12 | Partial |
| FR-16 | Validate product information | Phase 2, p.4 | KAN-16, KAN-27 | Admin frontend validation | PT-13 | Partial |
| FR-17 | Admin order approval and rejection | Phase 2, pp.5,8 | KAN-21, KAN-27 | Admin dashboard branch | PT-14 | Partial |
| FR-18 | Update delivery status | Phase 2, pp.5,8 | KAN-21, KAN-27 | Admin dashboard branch | PT-15 | Partial |
| FR-19 | Prevent invalid order state transitions | Phase 2, pp.5,8 | KAN-21 | Backend verification pending | PT-16 | Pending |
| FR-20 | Browse products | Phase 2, p.6 | KAN-16, KAN-26, KAN-28 | Customer frontend branch | PT-17 | Partial |

## 6. Additional Jira Scope

These items are tracked separately because their complete requirement specifications are not available in the supplied Phase 2 document.

| Scope | Jira Tickets | Status |
|---|---|---|
| Category management | KAN-17, KAN-27 | Partial |
| Product search and filtering | KAN-36, KAN-26 | Partial |
| Secure admin account creation | KAN-35 | Branch Only - PR #15 Open; commit 7e8f4bf |
| Admin product ownership rules | KAN-37 | Planned: PT-20, PT-21, PT-22, PT-23 |
| Customer frontend | KAN-26 | Branch Only |
| Admin dashboard | KAN-27 | Branch Only |
| REST API integration | KAN-28 | Pending |
| Simulated payment processing | KAN-33 | Planned: PT-18, PT-19, PT-26 |
| Repository pattern | KAN-24 | Branch Only - commit 0a9ebf7 |
| Singleton pattern | KAN-25 | Branch Only - commit 450c643 |

## 7. Non-Functional Requirements Traceability

The following are provisional quality and technical verification areas derived from Jira scope and repository evidence. They are not confirmed official SRS requirements.

| Provisional ID | Quality Area | Jira Tickets | Evidence | Verification Status |
|---|---|---|---|---|
| NFR-01 | Secure authentication | KAN-10, KAN-34, KAN-39 | PR #5 and PR #6 | Partial verification |
| NFR-02 | Role-based authorization | KAN-13, KAN-39 | PR #10, authorization tests | Merged – Tests Passed |
| NFR-03 | Password protection | KAN-34, KAN-39 | Registration service and tests | Backend verified |
| NFR-04 | Database persistence | KAN-5, KAN-6, KAN-7 | PR #2, #3, #4 | Partial verification |
| NFR-05 | Deployment portability | KAN-32 | PR #9, Docker Compose | Local verification completed |
| NFR-06 | Maintainability | KAN-39 | Layered architecture documentation | Review pending |
| NFR-07 | Automated testability | KAN-30, KAN-31 | PR #11, PR #12; 63/63 tests passed | Partial coverage - verified available tests |
| NFR-08 | Usability and accessibility | KAN-26, KAN-27, KAN-39 | Customer and admin frontend branches | Verification pending |
| NFR-09 | Product search latency - SRS NF01 | KAN-36, KAN-39 | Required response time: 2 seconds | Pending search API verification |
| NFR-10 | Secure configuration | KAN-32, KAN-39 | Environment configuration and Git exclusions | Partial verification |
| NFR-11 | Safe error handling | KAN-31, KAN-39 | PR #14, TC-13, TC-14 | Merged - Verified |

## 8. Existing Automated Test References

TC identifiers are local RTM references, not official test identifiers.

| Test ID | Test File | Existing Test Cases |
|---|---|---|
| TC-01 | auth.unit.test.js | Register a valid user; Reject empty full name; Reject invalid email; Reject short password; Reject duplicate email |
| TC-02 | auth.integration.test.js | Register user and save to database; Reject duplicate email through API; Reject invalid email through API; Reject short password through API |
| TC-03 | auth.login.unit.test.js | Login with valid credentials; Reject incorrect password; Reject unregistered email; Reject invalid login input |
| TC-04 | auth.login.integration.test.js | Customer login through API; Admin login through API; Reject incorrect password through API; Reject unregistered email through API; Reject invalid login input through API |
| TC-05 | authorization.integration.test.js | Customer can access own profile |
| TC-06 | authorization.integration.test.js | Reject missing token through API; Reject invalid token through API; Reject expired token through API |
| TC-07 | authorization.integration.test.js | Reject customer access to admin API; Allow admin access through API |
| TC-08 | authorization.integration.test.js | Use current database role instead of old token role; Reject token belonging to deleted user |
| TC-09 | authorization.unit.test.js | Authentication, token validation, current database role and role-based access tests |
| TC-10 | server.test.js | starter serves HTML, CSS and JSON; rejects missing routes |
| TC-11 | auth.edge-cases.unit.test.js | 14 authentication edge-case tests |
| TC-12 | userRepository.unit.test.js | 6 repository tests |
| TC-13 | auth.flow.integration.test.js | 6 authentication flow integration tests |
| TC-14 | security.unit.test.js | Sensitive data logging regression test |

All files listed above are present in the repository baseline.

The current baseline contains 63 tests: 39 unit and security tests, 23 integration tests and one server smoke test.

All 63 available baseline tests passed in the latest local execution. See Section 16.

## 9. Planned Test Cases

The following test cases are planned and must not be reported as passed until implemented and executed.

| Test ID | Test Description | Expected Result |
|---|---|---|
| PT-01 | Update customer profile | Valid changes are persisted |
| PT-02 | Add available product to cart | Product is added successfully |
| PT-03 | Update quantity and remove item | Cart contents are updated |
| PT-04 | Calculate cart total | Total matches item prices and quantities |
| PT-05 | Place valid order | Order is saved and confirmed |
| PT-06 | Place order with empty cart | Request is rejected |
| PT-07 | View available offers | Eligible offers are displayed |
| PT-08 | Apply valid discount | Purchase total is updated correctly |
| PT-09 | Apply expired or invalid offer | Discount is rejected |
| PT-10 | Submit valid product review | Review is saved |
| PT-11 | Submit empty comment or ineligible review | Request is rejected |
| PT-12 | Admin creates, updates and deletes products | Authorized changes are persisted |
| PT-13 | Submit incomplete product information | Validation error is returned |
| PT-14 | Admin approves or rejects order | Valid order status is persisted |
| PT-15 | Update approved order delivery status | Valid transition succeeds |
| PT-16 | Attempt invalid order state transition | Invalid transition is rejected |
| PT-17 | Browse available products | Database-backed products are displayed |
| PT-18 | Process valid simulated payment | Expected payment result is recorded |
| PT-19 | Reject invalid simulated payment | Request is safely rejected |
| PT-20 | Admin updates an owned product | Authorized update succeeds |
| PT-21 | Admin updates another admin product | Unauthorized update is rejected |
| PT-22 | Admin deletes another admin product | Unauthorized deletion is rejected |
| PT-23 | Customer attempts protected product modification | Access is denied |
| PT-24 | Verify product search latency | Response meets NF01 two-second target |
| PT-25 | Verify secure admin bootstrap | Admin creation follows approved security rules |
| PT-26 | Verify safe simulated payment handling | Sensitive payment data is not exposed |

## 10. KAN-34 Registration Implementation Evidence

| Evidence | Reference |
|---|---|
| Jira Ticket | https://shopeaselap.atlassian.net/browse/KAN-34 |
| Pull Request | https://github.com/abdulaleem-gif/ShopEase/pull/5 |
| Implementation Commit | 9631c7d |
| Merge Commit | a08671f |
| Implementation Status | Merged into main |
| Unit Test File | backend/tests/auth.unit.test.js |
| Integration Test File | backend/tests/auth.integration.test.js |

### Implementation Components

- backend/routes/authRoutes.js
- backend/controllers/authController.js
- backend/services/authService.js
- backend/repositories/userRepository.js

### Registration Verification Scope

- Valid customer registration.
- Invalid email rejection.
- Empty full name rejection.
- Short password rejection.
- Duplicate email rejection.
- Database persistence.

Registration unit and integration tests passed on baseline 27ecfe4.

## 11. Merged Pull Request Evidence

| Jira Ticket | Pull Request | Merge Commit | Scope |
|---|---|---|---|
| KAN-5 | #2 | 4ba8e77 | Database schema |
| KAN-6 | #3 | 931c536 | Prisma ORM |
| KAN-7 | #4 | 5e43953 | Migrations and seeding |
| KAN-34 | #5 | a08671f | User registration |
| KAN-10 | #6 | 11dbe04 | User login |
| KAN-32 | #9 | b2aa2cf | Docker Compose |
| KAN-13 | #10 | 27ecfe4 | Role-based authorization |
| KAN-39 | #14 | fc9931a | Security fix and NFR verification |
| KAN-30 | #11 | 156f41a | Authentication and repository unit tests |
| KAN-31 | #12 | 1fe6d48 | Authentication integration tests |

Repository: https://github.com/abdulaleem-gif/ShopEase

## 12. Additional Feature Branch Evidence

| Jira Ticket | Branch | Evidence |
|---|---|---|
| KAN-26 | feature/KAN-26-customer-frontend | PR #7 |
| KAN-27 | feature/KAN-27-admin-dashboard | PR #8 |
| KAN-30 | feature/KAN-30-unit-tests | PR #11 - Merged; 40/40 unit and server tests passed; commit e1193ab |
| KAN-31 | feature/KAN-31-integration-tests | PR #12 - Merged; 63/63 combined tests passed; commit 0256235 |
| KAN-35 | feature/KAN-35-secure-admin-creation | PR #15 (Open); commit 7e8f4bf; secure admin bootstrap and protected POST /api/admin/accounts; 9 unit and 8 integration tests added; merge and test results unverified |
| KAN-24 | feature/KAN-24-repository-pattern | Commit 0a9ebf7; architecture boundaries |
| KAN-25 | feature/KAN-25-singleton-pattern | Commit 450c643; singleton documentation and graceful shutdown |
| KAN-39 | feature/KAN-39-verify-nfr | PR #14 - Merged; security regression passed; commit 89c689e; 300/300 historical local health requests passed |

Historical branch results are retained as evidence. The current combined baseline results are recorded separately in Section 16.

## 13. Implementation Gaps

| Gap ID | Description | Related Jira | Required Action |
|---|---|---|---|
| GAP-01 | Official SRS requirement IDs are unavailable | KAN-38 | Obtain approved SRS and reconcile identifiers |
| GAP-02 | Customer profile update is not verified | Ticket not identified | Confirm implementation scope with team |
| GAP-03 | Customer and admin API integration is incomplete | KAN-28 | Integrate and verify actual REST endpoints |
| GAP-04 | Business feature test coverage is incomplete | KAN-30, KAN-31 | Complete feature-specific tests |
| GAP-05 | Order state definitions require reconciliation | KAN-21, KAN-27 | Compare implementation with Phase 2 state models |
| GAP-06 | Sensitive request logging | KAN-31, KAN-39 | Resolved - PR #14 merged and regression test passed |
| GAP-07 | NF01 target is known; remaining SRS thresholds require confirmation | KAN-39 | Obtain approved quality requirements |
| GAP-08 | Docker verification by all team members is outstanding | KAN-32 | Record team verification |
| GAP-09 | Product ownership enforcement is unverified | KAN-37 | Verify server-side ownership rules |
| GAP-10 | Current merged baseline tests | KAN-30, KAN-31 | Resolved for baseline 1fe6d48; 63/63 tests passed |
| GAP-11 | Simulated payment verification outstanding | KAN-33, KAN-39 | Confirm payment requirements and execute PT-18, PT-19 and PT-26 |
| GAP-12 | Secure admin creation not merged | KAN-35 | PR #15 confirmed open; verify test results and merge status |

## 14. RTM Maintenance Process

1. Update the matrix whenever a relevant Jira ticket changes.
2. Record actual pull request and commit references.
3. Link implemented test cases to requirements.
4. Record test execution results and their repository baseline.
5. Distinguish merged implementations from feature branch work.
6. Document implementation gaps and unresolved requirements.
7. Reconcile provisional IDs with the approved SRS.
8. Review the RTM with the team before assessment.

## 15. Final Acceptance Checklist

- [ ] Official functional requirement IDs confirmed.
- [ ] Official non-functional requirement IDs confirmed.
- [ ] All requirements mapped to actual Jira tickets.
- [ ] All applicable test cases linked.
- [x] KAN-34 merged pull request documented.
- [x] Implementation gaps identified.
- [x] RTM maintenance process documented.
- [x] Current baseline test results recorded.
- [ ] Team review completed.
- [ ] Final RTM approved for assessment.

## 16. Current Baseline Verification Results

Verification Date: 2026-12-29

Repository Baseline: `1fe6d48`

### Automated Test Results

| Test Category | Total | Passed | Failed |
|---|---:|---:|---:|
| Registration Unit Tests | 5 | 5 | 0 |
| Registration Integration Tests | 4 | 4 | 0 |
| Login Unit Tests | 4 | 4 | 0 |
| Login Integration Tests | 5 | 5 | 0 |
| Authorization Unit Tests | 9 | 9 | 0 |
| Authorization Integration Tests | 8 | 8 | 0 |
| Server Test | 1 | 1 | 0 |
| Authentication Edge Cases | 14 | 14 | 0 |
| User Repository Unit Tests | 6 | 6 | 0 |
| Authentication Flow Integration | 6 | 6 | 0 |
| Security Regression Test | 1 | 1 | 0 |
| **Total** | **63** | **63** | **0** |

### Execution Commands

```bash
npm test
npm run test:prepare
npm run test:integration
```

### Database Verification

- Database: shopease_test
- Database engine: PostgreSQL
- Prisma migrations: Up to date
- Pending migrations: 0

### Execution Summary

- Unit and server tests: 40/40 passed.
- Integration tests: 23/23 passed.
- Failed tests: 0.
- Skipped tests: 0.
- Pass rate: 100%.
- Unit and server duration: 3714.09 ms.
- Integration duration: 7662.50 ms.
- Combined execution duration: approximately 11.38 seconds.
- Security regression: Passed.
- Malformed JSON returned HTTP 400 with sanitized logging.
- Previous KAN-31 post-run database verification confirmed zero remaining users.

### Code Coverage Evidence

Recorded under KAN-30, PR #11, commit e1193ab.

| Metric | Coverage |
|---|---:|
| Lines | 79.73% |
| Branches | 86.67% |
| Functions | 47.62% |

These historical coverage results apply to the
files included in the KAN-30 coverage report.
They do not establish full application coverage.

References:

- backend/tests/README.md
- backend/tests/INTEGRATION.md
- docs/NFR-verification.md

### Traceability Status Updates

- FR-01: Backend registration verified.
- FR-02: Backend login verified.
- FR-03: Customer profile access verified.
- NFR-01: Authentication tests passed.
- NFR-02: Role-based authorization tests passed.
- NFR-03: Registration password protection tests passed.
- NFR-11: Sensitive data logging fix merged and verified.
- GAP-06: Resolved for the identified logging vulnerability.
- GAP-10: Resolved for repository baseline 1fe6d48.

Current baseline verification is complete for the available automated tests.

These results do not establish full system coverage. Remaining business features, frontend integration, non-functional acceptance criteria, official SRS identifiers, and team approval remain outstanding.

## 17. Conclusion

The RTM records available requirements, Jira mappings,
implementation evidence and automated test results.

All 63 available baseline tests passed. PR #11, PR #12 and PR #14 are merged into main. The current RTM records their implementation and verification evidence.

Payment and product ownership test cases remain planned.
Their exact acceptance criteria require confirmation.

NF01 requires a two-second product search response time,
but search performance verification remains pending.

Official SRS identifiers, remaining business features,
integration testing and team approval are outstanding.

KAN-38 remains In Progress until final traceability
and team verification are completed.

## 18. KAN-28 Integration Verification Update

Verification date: 2026-12-30.

Application baseline: 316e7f7.

Branch: feature/KAN-28-rest-api-integration.

### Latest Automated Verification

| Test Category | Total | Passed | Failed |
|---|---:|---:|---:|
| Unit and Server Tests | 135 | 135 | 0 |
| Integration Tests | 44 | 44 | 0 |
| Total | 179 | 179 | 0 |

Pass rate: 100%.

Skipped and cancelled tests: 0.

### Feature Verification Evidence

| Feature | Jira | Verification Status |
|---|---|---|
| Customer Frontend | KAN-26 | Available REST APIs integrated |
| Admin Dashboard | KAN-27 | Partial API integration |
| REST API Integration | KAN-28 | In Progress |
| Unit Testing | KAN-30 | 135 tests passed |
| Integration Testing | KAN-31 | 44 tests passed |
| Docker Compose | KAN-32 | Local build and health verified |
| Simulated Payments | KAN-33 | Available automated tests passed |
| Secure Admin Creation | KAN-35 | Available automated tests passed |
| Repository Pattern | KAN-24 | Architecture test passed |
| Product Search | KAN-36 | Local search API verified |
| Product Ownership | KAN-37 | Pending verification |
| NFR Verification | KAN-39 | NF01 local test passed |

### NF01 Performance Evidence

- Search requests: 100.
- Successful requests: 100.
- Failed requests: 0.
- Active product dataset: 3.
- Average response time: 4.42 ms.
- Maximum response time: 8.64 ms.
- Required threshold: 2000 ms.
- Requests exceeding threshold: 0.
- Verification script commit: c109ac2.

NF01 passed under the tested local conditions.

### Updated Gap Status

| Gap | Updated Status |
|---|---|
| GAP-03 | Partial API integration completed |
| GAP-04 | 179 automated tests passed; remaining coverage gaps exist |
| GAP-05 | Order lifecycle reconciliation pending |
| GAP-07 | NF01 local verification passed; remaining SRS criteria pending |
| GAP-08 | Team-wide Docker verification pending |
| GAP-09 | Product ownership verification pending |
| GAP-10 | 179 tests passed at integration baseline 316e7f7 |
| GAP-11 | Simulated payment tests passed; complete security verification pending |
| GAP-12 | Secure admin creation integrated locally and tested |

### Remaining Acceptance Criteria

- Complete admin order management integration.
- Verify inventory validation during checkout.
- Verify product ownership enforcement.
- Complete discount and review integration coverage.
- Verify all frontend workflows.
- Confirm official SRS identifiers.
- Complete team review and approval.

The historical baseline results remain valid.

These results apply to the local integration branch
and do not establish full system acceptance.

KAN-38 remains In Progress.

## 19. Latest Integration Verification Evidence

Automated test baseline: b6a3851 (merged application code).
Docker fix: 9e1fdf4.
Search verification script: d207b1a.

| Requirement Area | Evidence | Status |
|---|---|---|
| KAN-24 Repository Pattern | Architecture test passed | Locally verified |
| KAN-25 Singleton Pattern | Shared Prisma instance test passed | Locally verified |
| KAN-30 Unit and Server Tests | 136/136 passed | Locally verified |
| KAN-31 Integration Tests | 44/44 passed | Locally verified |
| KAN-32 Docker | Graceful shutdown and restart passed | Locally verified |
| KAN-36 Search | 100/100 search responses matched expected IDs | Locally verified |
| NF01 Search Performance | Maximum 8.71 ms against 2000 ms | Locally verified |

Total automated tests: 180 passed, zero failed,
zero skipped and zero cancelled.

Remaining gaps include inventory consistency,
administrator order management, product ownership,
complete integration coverage, frontend end-to-end
verification and official SRS traceability.

KAN-28 and KAN-38 remain In Progress pending team review
and completion of outstanding requirements.

## 20. Checkout and Inventory Verification

Date: 2026-12-30.
Tested baseline: f0ce99f.

| Requirement Area | Jira | Evidence | Status |
|---|---|---|---|
| Customer Checkout | KAN-26 | Checkout frontend enabled | Browser verification pending |
| REST Integration | KAN-28 | Customer order and payment APIs connected | Locally integrated |
| Inventory Consistency | KAN-21 | Atomic stock deduction | Automated tests passed |
| Concurrent Checkout | KAN-21 | Overselling prevention | Automated tests passed |
| Payment Processing | KAN-33 | Simulated payment and rollback | Automated tests passed |
| Unit Testing | KAN-30 | 136/136 tests | Passed |
| Integration Testing | KAN-31 | 46/46 tests | Passed |
| Docker Deployment | KAN-32 | Build and health check | Locally verified |
| Product Search | KAN-36 | Search API returns expected product | Locally verified |
| Product Ownership | KAN-37 | Additional authorization evidence required | Pending |

### Updated Gap Status

| Gap | Current Evidence |
|---|---|
| GAP-03 | Customer checkout enabled; remaining admin APIs pending |
| GAP-04 | 182 automated tests passed; coverage gaps remain |
| GAP-05 | Order lifecycle reconciliation pending |
| GAP-07 | Local NF01 verification passed |
| GAP-08 | Local Docker verification passed; team verification pending |
| GAP-09 | Product ownership verification pending |
| GAP-10 | Latest regression: 182 passed, zero failed |
| GAP-11 | Simulated payment and stock rollback tests passed |
| GAP-12 | Secure administrator creation locally verified |

### Acceptance Limitations

Inventory consistency has been verified for the tested
checkout and concurrency scenarios.

Complete browser workflows, administrator order management,
product ownership, official SRS traceability and team
acceptance remain pending.

KAN-28 and KAN-38 remain In Progress.

Historical verification evidence is retained.

## 21. Admin Integration and Ownership Verification

Date: 2026-12-30.
Tested baseline: 62475f9.

| Requirement | Jira | Evidence | Status |
|---|---|---|---|
| Admin Dashboard | KAN-27 | Orders API connected | Integrated |
| REST API Integration | KAN-28 | Admin orders and discounts | Automated verification passed |
| Unit Testing | KAN-30 | 166/166 tests | Passed |
| Integration Testing | KAN-31 | 69/69 tests | Passed |
| Docker Deployment | KAN-32 | Build and health check | Locally verified |
| Product Ownership | KAN-37 | Seven ownership integration tests | Passed |
| Pricing Consistency | KAN-21 | Shared cart and order pricing | Passed |

### Updated Gap Status

| Gap | Latest Evidence |
|---|---|
| GAP-03 | Admin order reads and discount management connected |
| GAP-04 | 235 automated tests passed; coverage gaps remain |
| GAP-05 | Admin order status updates remain pending |
| GAP-08 | Local Docker verification passed |
| GAP-09 | Seven ownership integration tests passed |
| GAP-10 | 235 passed, zero failed |
| GAP-11 | Payment and inventory rollback verified |

### Remaining Acceptance Criteria

- Complete browser end-to-end verification.
- Administrator order status updates.
- Shipping address persistence.
- Official SRS traceability.
- Team review and acceptance.

Existing products without an assigned owner remain read-only
for administrators until ownership is explicitly assigned.

KAN-28 and KAN-38 remain In Progress.

## 22. Final Integration Update

Date: 2026-12-30.

Main baseline: 2d3eb5a.

Integration branch:
fix/KAN-28-frontend-api-integration

This section supersedes earlier implementation
status summaries. Historical test results remain
valid only for their original baselines.

| Requirement | Jira | Implementation Evidence | Status |
|---|---|---|---|
| Repository Pattern | KAN-24 | PR #16 merged | Implemented |
| Singleton Pattern | KAN-25 | PR #17 merged | Implemented |
| Secure Admin Creation | KAN-35 | PR #15 merged | Implemented |
| Product and Category Management | KAN-16, KAN-17 | PR #21 merged | Implemented |
| Shopping Cart | KAN-20 | cartService.js | Implemented |
| Customer Order Management | KAN-21 | PR #18 merged | Implemented |
| Simulated Payments | KAN-33 | PR #18 merged | Implemented |
| Admin Order Ownership | KAN-21, KAN-37 | adminOrderRepository.js | Implemented |
| Order Status Transitions | KAN-21 | adminOrderService.js | Implemented |
| Discount Ownership | KAN-23, KAN-37 | discountRepository.js | Final verification pending |
| Frontend API Integration | KAN-28 | Customer and admin frontend | Final verification pending |
| Docker Deployment | KAN-32 | Docker Compose configuration | Final verification pending |

### Remaining Requirements and Limitations

- Customer profile update requires scope confirmation.
- Order cancellation and refunds are deferred.
- Shared orders are read-only for administrators.
- Payment status is independent of delivery status.
- Shipping address persistence is not implemented.
- Official SRS requirement identifiers require reconciliation.
- Final automated and browser verification is pending.
- Team review and acceptance are pending.

### Final Test Results

Pending execution on the final integration baseline.

## 23. Official SRS Requirements Traceability

Source: Software Eng Lab Phase 2-1.pdf,
Sections 1.3 and 1.4.

The following identifiers supersede the provisional
functional requirement identifiers used earlier.

| SRS ID | Requirement | Jira |
|---|---|---|
| G01 | Browse prices | KAN-16, KAN-26 |
| G02 | Browse products | KAN-16, KAN-26 |
| G03 | View discounts | KAN-23 |
| G04 | View ratings and offers | KAN-22, KAN-23 |
| C01 | Customer registration | KAN-34 |
| C02 | Add products to cart | KAN-20 |
| C03 | Submit purchase requests | KAN-21 |
| C04 | Rate and review products | KAN-22 |
| C05 | Search products | KAN-36 |
| C06 | Remove products from cart | KAN-20 |
| A01 | Create administrator accounts | KAN-35 |
| A02 | Insert products | KAN-16 |
| A03 | Manage categories | KAN-17 |
| A04 | Update prices | KAN-16 |
| A05 | Create discounts | KAN-23 |
| A06 | Manage customer orders | KAN-21, KAN-37 |
| A07 | Update product quantities | KAN-16 |
| A08 | Update discounts | KAN-23 |
| A09 | Delete discounts | KAN-23 |
| P01 | Simulated card payment | KAN-33 |
| P02 | Cash on delivery | KAN-33 |

### Official Non-Functional Requirements

| ID | Requirement | Verification |
|---|---|---|
| NF01 | Search response within 2 seconds | Final measurement pending |
| NF02 | Secure password hashing | bcrypt implemented |
| NF03 | Encrypted external card transmission | Not applicable to simulated payments |
| NF04 | Production reliability targets | Not verified in local environment |

### Additional Business Rules

- Admin access to orders, discounts and administrative
  reviews is restricted by product ownership.
- Inventory is deducted at checkout rather than when
  adding products to the cart. Team approval required.
- Payment status remains independent of delivery status.

Final test execution and team acceptance are pending.