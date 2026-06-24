# SHOP-COMPUTER-back

NestJS + Prisma (PostgreSQL) API for the SHOP-COMPUTER PC shop.

## Setup

```bash
npm install
cp .env.example .env   # then point DATABASE_URL at your Postgres instance
npx prisma migrate dev --name init
npm run prisma:seed
npm run dev            # http://localhost:4000/api
```

Seed creates the same catalog (CPUs, GPUs, prebuilt sets, ...) used by
`SHOP-COMPUTER-front`'s mock data, plus an admin account:
`admin@shopcomputer.local` / `Admin123!`.

## API overview

- `POST /api/auth/register`, `/login`, `/refresh`, `/logout`, `GET /auth/me`
- `GET /api/catalog/categories`, `/components?category=cpu`, `/prebuilt-sets`, `/prebuilt-sets/:id`
- `POST /api/orders` (guest or logged-in checkout), `GET /orders/mine`, `GET /orders/:orderNo`
- `GET /api/payments/:orderNo/status`, `POST /payments/:orderNo/confirm` (mock PromptPay confirmation)
- `GET /api/dashboard/stats`, `/orders`, `/users` (admin only)

Auth: send `Authorization: Bearer <accessToken>`. Access tokens expire in 15m;
call `/auth/refresh` with the refresh token to rotate both tokens.
