
# ShopEase

ShopEase is an Online Store Project for Software Engineering Lab.

## Project Overview

ShopEase is an online shopping platform that allows customers
to browse products, manage shopping carts, and submit
purchase requests.

## System Architecture

Layered Architecture:

- Presentation Layer
- REST API
- Business Logic Layer
- Data Access Layer
- ShopEase Database

## Project Structure

- `frontend/`: Website interface.
- `backend/`: REST API and application logic.
- `database/`: Database ERD and schema.
- `docs/`: SRS and system diagrams.
- `Dockerfile`: Backend Docker image configuration.
- `docker-compose.yml`: Development stack configuration.
- `.dockerignore`: Excludes secrets and unnecessary files.
- `.env.example`: Environment configuration template.

## Technology Stack

- HTML, CSS and JavaScript
- Node.js 22
- Express.js
- PostgreSQL 17
- Prisma ORM
- JWT Authentication
- Docker and Docker Compose

## Running ShopEase with Docker

### 1. Prerequisites

- Git
- Docker Desktop or Docker Engine with Docker Compose
- WSL 2 for Windows when using the WSL backend

Verify installation:

```bash
docker --version
docker compose version
```

### 2. Clone the Repository

```bash
git clone https://github.com/abdulaleem-gif/ShopEase.git
cd ShopEase
```

Use a branch containing the Docker configuration.

### 3. Configure Environment Variables

Create a local `.env` file in the repository root.

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Linux or macOS:

```bash
cp .env.example .env
```

Generate two independent secure random secrets.

On Windows PowerShell, run the following command twice:

```powershell
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$bytes = New-Object byte[] 32
$rng.GetBytes($bytes)
-join ($bytes | ForEach-Object { $_.ToString("x2") })
$rng.Dispose()
```

Alternatively, where OpenSSL is available, run twice:

```bash
openssl rand -hex 32
```

Update the local `.env` file:

- Set POSTGRES_PASSWORD to the first generated secret.
- Replace CHANGE_ME in DATABASE_URL with the same database password.
- Set JWT_SECRET to the second generated secret.
- Keep the database hostname as `db`.
- Keep APP_PORT as 3000 or change it if the port is occupied.

Never commit the actual `.env` file.

### 4. Start Docker Compose

From the repository root:

```bash
docker compose up --build -d
```

Docker Compose will:

- Build the Node.js backend image.
- Start PostgreSQL 17.
- Wait for the database health check.
- Apply Prisma database migrations.
- Start the backend server.

### 5. Access the Application

Website:

http://localhost:3000

Health API:

http://localhost:3000/api/health

Expected health response:

```json
{
  "status": "ok",
  "project": "ShopEase"
}
```

If APP_PORT was changed, use the configured port instead.

### 6. Check Container Status

```bash
docker compose ps
```

Expected results:

- Backend: Running
- PostgreSQL: Running and Healthy

View backend logs:

```bash
docker compose logs --tail=60 backend
```

### 7. Database Migrations

Prisma migrations are applied automatically when the
backend container starts.

Check migration status:

```bash
docker compose exec backend npx prisma migrate status
```

Apply pending migrations manually if required:

```bash
docker compose exec backend npx prisma migrate deploy
```

Do not execute database/schema.sql separately against
the Docker database initialized by Prisma migrations.

### 8. Database Seeding

Run the existing seed script:

```bash
docker compose exec backend node prisma/seed.js
```

Expected output:

```text
Database seeded successfully!
```

The seed script creates sample customers, categories,
products, carts, orders, payments, reviews and discounts.

### 9. Verify Database Tables

```bash
docker compose exec db psql -U shopease -d shopease -c "\dt"
```

Verify sample products:

```bash
docker compose exec db psql -U shopease -d shopease -c "SELECT product_id, product_name, price FROM products;"
```

These commands assume the default database name and user.

### 10. Stop and Restart the Application

Stop the containers:

```bash
docker compose down
```

Database records are preserved in the named PostgreSQL
volume.

Restart the application:

```bash
docker compose up -d
```

WARNING: Adding the `-v` option to `docker compose down`
removes the database volume and deletes its stored data.

## Backend Testing

For local automated tests, install Node.js 20 or newer.

```bash
cd backend
npm ci
npx prisma generate
npm test
```

See `backend/README.md` for integration test instructions.

## Security Configuration

- Database credentials use environment variables.
- JWT secrets are stored in local environment files.
- Actual `.env` files are excluded from Git.
- Sensitive environment files are excluded from Docker builds.
- PostgreSQL is not exposed directly to the host network.
- The backend port is published on the local loopback interface.
- Docker uses a separate PostgreSQL database from the local installation.

This configuration is intended for local development,
not production deployment.

## Docker Verification Results (KAN-32)

| Verification | Result |
|---|---|
| Docker Image Build | Passed |
| Docker Compose Startup | Passed |
| PostgreSQL Health Check | Passed |
| Prisma Client Generation | Passed |
| Prisma Database Migrations | Passed |
| Backend Automated Tests | 10/10 Passed |
| Frontend HTTP Access | Passed |
| Health API | Passed |
| Database Tables | 11/11 Created |
| Database Seeding | Passed |
| User Registration | Passed |
| User Login | Passed |
| JWT Token Generation | Passed |
| Database Persistence | Passed |
| Environment File Exclusion | Passed |

Local development verification has been completed.

Verification by all three team members is required
before final acceptance of KAN-32.

## Docker Graceful Shutdown Update (KAN-32)

Fix commit: 9e1fdf4.

The Docker startup command uses exec to replace
the shell with the Node.js server after migrations.

This allows Node.js to receive termination signals
directly and disconnect Prisma during shutdown.

### Reproduce the Verification

Run from the repository root:

    docker compose up -d --build
    docker compose stop -t 15 backend
    docker compose logs --tail 30 backend
    docker inspect shopease-backend-1 --format '{{.State.ExitCode}}'
    docker compose start backend

Wait until the backend is ready and verify:

    http://127.0.0.1:3000/api/health

### Local Results

- Docker build: Passed.
- PostgreSQL health: Passed.
- Graceful shutdown: Passed.
- Database disconnection: Confirmed.
- Stop duration: 0.3 seconds.
- Exit code: 0.
- Backend restart: Passed.
- Health API after restart: Passed.
- Latest automated test baseline: 180/180 passed.

The automated tests were executed before the Docker
startup command fix, which was verified separately.

Team-wide Docker verification remains pending.
