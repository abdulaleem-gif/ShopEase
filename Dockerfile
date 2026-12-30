
FROM node:22-bookworm-slim

# Install system dependencies required by Prisma
RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app/backend

# Install Node.js dependencies
COPY backend/package.json backend/package-lock.json ./

RUN npm ci

# Copy Prisma schema and migrations
COPY backend/prisma ./prisma

# Generate Prisma Client
RUN npx prisma generate

# Copy backend source code
COPY backend/ ./

# Copy frontend source code
COPY frontend/ /app/frontend/

ENV NODE_ENV=development
ENV PORT=3000
ENV HOST=0.0.0.0

EXPOSE 3000

# Apply database migrations and start the server
CMD ["sh", "-c", "npx prisma migrate deploy && exec node server.js"]
