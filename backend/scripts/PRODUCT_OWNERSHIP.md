
# Product Ownership Backfill

## Overview

KAN-37 introduces the owner_admin_id field
to the products table.

Each newly created product is assigned to
the authenticated administrator who creates it.

Existing products may have a NULL owner
after applying the migration.

## Legacy Products

Products without an owner cannot be modified
or deleted by ordinary administrators.

The team must explicitly identify the
correct administrator for each legacy product.

Automatic or arbitrary ownership assignment
is not permitted.

## Backfill Script

File:

scripts/backfill-product-owner.js

The script validates:

- Product existence.
- Administrator existence and role.
- Current product ownership.
- Transaction consistency.

It does not overwrite existing ownership.

## Preview Mode

Before assigning ownership, preview the change
using the test database:

```powershell
node --env-file=.env.test scripts/backfill-product-owner.js PRODUCT_ID ADMIN_ID
```

Replace PRODUCT_ID and ADMIN_ID with valid
identifiers from the test database.

Preview mode does not modify any data.

## Apply Mode

After verifying the proposed assignment:

```powershell
node --env-file=.env.test scripts/backfill-product-owner.js PRODUCT_ID ADMIN_ID --apply
```

This assigns the specified administrator
only if the product has no existing owner.

## Safety Rules

- Test using shopease_test first.
- Obtain team agreement on actual ownership.
- Back up important data before applying changes
  to the main database.
- Never assign ownership to a customer account.
- Never overwrite an existing product owner.
- Review existing seeded products as well.

## Testing

```powershell
node --env-file=.env.test --test tests/ownership.integration.test.js
```

Coverage includes:

- Product ownership enforcement.
- Discount ownership enforcement.
- Legacy products without owners.
- Public product search and filtering.
- Safe ownership backfill.
- Rejection of non-admin ownership.

## Remaining Work

- Admin order ownership enforcement.
- Admin review management permissions.
- Final assignment of existing product owners.

## Related Jira Issue

KAN-37 - Implement Admin Product Ownership Rules.

