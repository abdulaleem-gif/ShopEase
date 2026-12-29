# Singleton Design Pattern

## Overview

ShopEase uses the Singleton Pattern to share
one PrismaClient instance within each Node.js process.

## Implementation

File: repositories/prismaClient.js

```javascript
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

module.exports = prisma;
```

Node.js module caching ensures that importing
the same module returns the shared instance.

## Benefits

- Avoids unnecessary PrismaClient instances.
- Reduces resource consumption.
- Reuses the database connection pool.
- Centralizes database client management.
- Improves maintainability.

## Connection Lifecycle

The server implements graceful shutdown
by handling SIGINT and SIGTERM signals.

During shutdown:

1. Stop accepting new HTTP connections.
2. Allow active requests to finish.
3. Disconnect PrismaClient.
4. Complete the shutdown process.

A 10-second timeout prevents indefinite shutdown.

## Testing

The prisma.singleton.unit.test.js file verifies
that repeated imports return the same object
using assert.strictEqual().

## Scope

The singleton instance is shared within a single
Node.js process. Separate processes and containers
maintain their own PrismaClient instances.

## Related Jira Issue

KAN-25 - Implement Singleton Pattern.
