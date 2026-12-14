# Lube Center

## Project layout

- `frontend/`: React, Vite, Tailwind customer storefront and admin dashboard.
- `backend/`: NestJS REST API, PostgreSQL schema, and seed data.

## Requirements

- Node.js 22 or later and npm.
- PostgreSQL 14 or later with a database named `lube_center`.

## Configure and run

From the repository root, install dependencies:

```sh
npm install
```

Create `backend/.env` from `backend/.env.example` and set `DATABASE_URL` and a long random `JWT_SECRET`. Create the PostgreSQL database, then apply the schema and sample catalog:

```sh
createdb -U postgres lube_center
npm run db:migrate
```

Run each service in a separate terminal:

```sh
npm run dev
npm run server:dev
```

Vite proxies `/api` requests to the NestJS service at port 3000. To prepare production builds:

```sh
npm run build
npm run build:backend
```

The frontend uses browser-history routes (for example, `/products/12`, `/account/orders`, and `/admin/reports`). When deploying the production build, configure the frontend host to serve `index.html` for unknown page paths while routing `/api/*` to NestJS and serving assets normally.

To grant admin access, first register a user, then promote that account using PostgreSQL:

```sql
UPDATE users SET role = 'ADMIN' WHERE email = 'admin@example.com';
```

## API overview

- `GET /api/health`
- `POST /api/auth/register`, `POST /api/auth/login`, `GET/PATCH /api/auth/me`, `PATCH /api/auth/me/password`
- `GET /api/products`, `GET /api/products/:id`, `GET /api/categories`
- `GET/POST /api/cart`, `POST/PATCH/DELETE /api/cart/items/:productId`
- `POST/GET /api/orders`, `GET /api/orders/:id`, `POST /api/orders/:id/cancel-request`
- Admin endpoints under `/api/admin` for products, categories, orders, customers, stock movements, dashboard reports, and CSV export (`GET /api/admin/reports/orders.csv`)

Protected routes use `Authorization: Bearer <accessToken>`. Customer registration never grants admin privileges. The database migration is safe to re-run and seeds the sample product catalog.
