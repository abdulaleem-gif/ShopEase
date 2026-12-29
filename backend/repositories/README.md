# Repository Design Pattern

## Overview

ShopEase uses the Repository Pattern to separate
business logic from database access.

Services and authentication middleware communicate
with repositories instead of querying Prisma directly.

## Architecture

Controller -> Service -> Repository -> Prisma -> PostgreSQL

## Current Implementation

The userRepository.js module provides:

| Method | Responsibility |
|---|---|
| createUser(data) | Create a new user |
| findByEmail(email) | Retrieve a user for authentication |
| findById(user_id) | Retrieve a user by ID |

The authService.js module uses createUser and
findByEmail for registration and login.

The authMiddleware.js module uses findById
to retrieve the authenticated user.

## Benefits

- Separation of concerns.
- Improved maintainability.
- Reduced coupling to Prisma.
- Reusable database operations.
- Easier unit testing through mocking.

## SOLID and DRY

SRP: Repositories handle persistence, while
services handle business logic.

DIP: Repository boundaries reduce the dependency
of business logic on database implementation details.

DRY: Database operations are centralized and reused.

## Testing

Unit tests mock repository methods using
the Node.js test runner.

Example:

```javascript
t.mock.method(
    userRepository,
    'findByEmail',
    async () => testUser
);
```

This allows authentication logic to be tested
without executing real database queries.

Integration tests verify the application
against a separate PostgreSQL test database.

## Future Repositories

New modules should follow the same pattern:

- productRepository.js
- categoryRepository.js
- cartRepository.js
- orderRepository.js
- discountRepository.js
- reviewRepository.js

Business services should not execute Prisma
queries directly.