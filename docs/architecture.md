# ShopEase Layered Architecture

The Phase 2 design uses layered architecture to separate responsibilities and simplify maintenance and testing.

| SRS layer | Repository location | Responsibility |
| --- | --- | --- |
| Presentation | `frontend/` | Website interfaces for guests, customers and administrators |
| REST API | `backend/controllers/` | HTTP requests and JSON responses |
| Business Logic | `backend/services/` | Application rules, validation and authorized operations |
| Data Access | `backend/repositories/` | Database queries and persistence |
| Database | `database/` | ERD, schema and SQL scripts |

`backend/models/` contains shared application data models; `backend/tests/` contains planned backend tests.

Request flow: user → presentation → REST API → business logic → data access → database. Responses return through the corresponding layers.

This Phase 2 scaffold uses HTML and CSS for the presentation layer and JavaScript (Node.js) for the backend. The starter serves a static homepage and a technical health endpoint. Business features, database engine selection and integration, and full system testing belong to future development tasks. Preserve the approved SRS and keep Jira ticket and test-case references aligned with the RTM.
