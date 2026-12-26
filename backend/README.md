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
