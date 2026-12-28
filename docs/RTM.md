# ShopEase - Requirements Traceability Matrix (RTM)

## 1. Document Information

| Field | Value |
|---|---|
| Project | ShopEase |
| Course | Software Engineering Lab |
| Phase | Phase 2 |
| Jira Task | KAN-38 |
| Version | 1.0 - Working Draft |
| Last Updated | 2026-12-28 |
| Repository Baseline | 27ecfe4 |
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
| FR-01 | Customer registration | Phase 2, p.2 | KAN-34, KAN-26 | PR #5, authService.js | TC-01, TC-02 | Merged - backend |
| FR-02 | User login | Phase 2, p.2 | KAN-10, KAN-26 | PR #6, authService.js | TC-03, TC-04 | Merged - backend |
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
| Secure admin account creation | KAN-35 | Unverified |
| Admin product ownership rules | KAN-37 | Unverified |
| Customer frontend | KAN-26 | Branch Only |
| Admin dashboard | KAN-27 | Branch Only |
| REST API integration | KAN-28 | Pending |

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
| NFR-07 | Automated testability | KAN-30, KAN-31 | Unit and integration tests | Partial coverage |
| NFR-08 | Usability and accessibility | KAN-26, KAN-27, KAN-39 | Customer and admin frontend branches | Verification pending |
| NFR-09 | Performance | KAN-39 | No approved threshold or benchmark available | Unverified |
| NFR-10 | Secure configuration | KAN-32, KAN-39 | Environment configuration and Git exclusions | Partial verification |
| NFR-11 | Safe error handling | KAN-31, KAN-39 | Malformed JSON integration test | Security gap identified |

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

All files listed above are present in the repository baseline.

The baseline contains 36 named tests: 18 unit tests, 17 integration tests and one server test.

The presence of a test does not establish that it passes on the current baseline. A fresh execution is required.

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

Registration unit and integration tests exist in the merged repository. Earlier local executions passed. Current baseline verification must be recorded separately.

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

Repository: https://github.com/abdulaleem-gif/ShopEase

## 12. Additional Feature Branch Evidence

| Jira Ticket | Branch | Evidence |
|---|---|---|
| KAN-26 | feature/KAN-26-customer-frontend | PR #7 |
| KAN-27 | feature/KAN-27-admin-dashboard | PR #8 |
| KAN-30 | feature/KAN-30-unit-tests | 30/30 tests passed in earlier local branch execution |
| KAN-31 | feature/KAN-31-integration-tests | Commit 2f3e0d0; 15/15 integration tests passed in earlier local branch execution |

These results relate to separate feature branches and must not be combined into a single current-baseline test result.

## 13. Implementation Gaps

| Gap ID | Description | Related Jira | Required Action |
|---|---|---|---|
| GAP-01 | Official SRS requirement IDs are unavailable | KAN-38 | Obtain approved SRS and reconcile identifiers |
| GAP-02 | Customer profile update is not verified | Ticket not identified | Confirm implementation scope with team |
| GAP-03 | Customer and admin API integration is incomplete | KAN-28 | Integrate and verify actual REST endpoints |
| GAP-04 | Business feature test coverage is incomplete | KAN-30, KAN-31 | Complete feature-specific tests |
| GAP-05 | Order state definitions require reconciliation | KAN-21, KAN-27 | Compare implementation with Phase 2 state models |
| GAP-06 | Sensitive request bodies may appear in error logs | KAN-31, KAN-39 | Sanitize server error logging and retest |
| GAP-07 | Non-functional acceptance thresholds are unavailable | KAN-39 | Obtain approved quality requirements |
| GAP-08 | Docker verification by all team members is outstanding | KAN-32 | Record team verification |
| GAP-09 | Product ownership enforcement is unverified | KAN-37 | Verify server-side ownership rules |
| GAP-10 | Current merged baseline tests | KAN-30, KAN-31 | Resolved for baseline 27ecfe4 |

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

## 16. Conclusion

This working RTM establishes traceability between the available Phase 2 use cases, Jira tickets, repository implementation, and existing automated tests.

Final acceptance requires the approved SRS, verification of remaining features, current baseline test results, and team review.
## 17. Current Baseline Verification Results

Verification Date: 2026-12-28

Repository Baseline: `27ecfe4`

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
| **Total** | **36** | **36** | **0** |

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

- Unit and server tests: 19/19 passed.
- Integration tests: 17/17 passed.
- Failed tests: 0.
- Skipped tests: 0.
- Pass rate: 100%.
- Combined execution duration: approximately 7.74 seconds.

### Traceability Status Updates

- FR-01: Backend registration verified.
- FR-02: Backend login verified.
- FR-03: Customer profile access verified.
- NFR-01: Authentication tests passed.
- NFR-02: Role-based authorization tests passed.
- NFR-03: Registration password protection tests passed.
- GAP-10: Resolved for repository baseline 27ecfe4.

Current baseline verification is complete for the available automated tests.

These results do not establish full system coverage. Remaining business features, frontend integration, non-functional acceptance criteria, official SRS identifiers, and team approval remain outstanding.
