# NovaBank — Digital Banking Platform

> **Portfolio Simulation Notice:** NovaBank is a simulated digital banking web application built for software engineering portfolio and technical interview purposes. It uses **fictional customers, test balances, and simulated transactions only** and does not connect to real banking systems or payment networks.

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Bootstrap 5, React Router, Axios, Recharts, React Icons
- **Backend:** Node.js, Express, TypeScript, Prisma ORM, Zod, JWT, bcrypt, Swagger (OpenAPI 3.0)
- **Database:** PostgreSQL

## Repository Structure

- `client/` — React + TypeScript + Vite frontend
- `server/` — Express + TypeScript + Prisma REST API backend
- `docker-compose.yml` — Optional local PostgreSQL 16 database container

## Quick Start (Phase 0 Foundation)

### 1. Database Setup
Choose one option:
- **Docker Compose:** `docker compose up -d`
- **Local PostgreSQL:** Create a database (e.g., `novabank_db`)
- **Cloud PostgreSQL:** Copy your connection string from Neon, Supabase, or Railway

### 2. Backend Setup
```bash
cd server
cp .env.example .env
# Update DATABASE_URL, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET in .env
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
npm run dev
```

Swagger API docs will be available at `http://localhost:5000/api/docs` and the health endpoint at `http://localhost:5000/api/health`.

### 3. Frontend Setup
```bash
cd client
cp .env.example .env
npm install
npm run dev
```

The frontend dev server runs at `http://localhost:5173`.
