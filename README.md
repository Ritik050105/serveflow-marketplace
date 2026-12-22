# ServeFlow — On-Demand Home Service Marketplace MVP

A full-stack on-demand home service marketplace monorepo where **Customers** browse and book slot-based home services, **Service Providers** accept and complete jobs, and **Admins** manage services, providers, and bookings.

---

## Monorepo Structure

```text
├── backend/   # Node.js + Express + TypeScript + Prisma + PostgreSQL API
├── admin/     # Next.js (App Router) + Tailwind CSS Admin Dashboard
├── mobile/    # React Native (Expo / Expo Go) Customer & Provider App
├── .env.example
├── NOTES.md
└── README.md
```

---

## Prerequisites

- **Node.js** v20+ (tested on Node v22)
- **PostgreSQL** 14+ (local instance or hosted Postgres such as Neon / Supabase)
- **Expo Go** app on iOS/Android (for testing `/mobile` on a physical phone)

---

## Quick Local Setup

### 1. Configure Environment Variables

Copy the environment templates for each package:

- `backend/.env.example` -> `backend/.env` (set `DATABASE_URL`, `JWT_SECRET`, and a separate `ENCRYPTION_KEY`)
- `admin/.env.example` -> `admin/.env.local`
- `mobile/.env.example` -> `mobile/.env` (if testing on a physical phone via Expo Go, set `EXPO_PUBLIC_API_URL` to your computer's LAN IP, e.g. `http://192.168.1.50:4000/api`)

### 2. Setup & Start Backend (`/backend`)

```bash
cd backend
npm install
npx prisma generate
npx prisma migrate deploy
npm run seed
npm run dev
```

Backend API runs at `http://localhost:4000` (health check: `GET /health`).

### 3. Run Automated Tests (`/backend`)

```bash
cd backend
npm test
```

Covers (12 automated tests):
- `403 Forbidden` role & provider-ownership guards
- Invalid booking status transitions (`PENDING -> COMPLETED`, late customer cancel)
- Duplicate customer slot bookings & overlapping provider slot conflict guards (`409 Conflict`)
- Post-completion review rules & single-review-per-booking enforcement
- Service catalog category/search filtering, `sort` options & rating aggregations
- Enriched provider stats in `/bookings/my`, admin metrics/customers, and UTC-west slot date tolerance

### 4. Start Web App & Admin Panel (`/admin`)

```bash
cd admin
npm install
npm run dev
```

Open `http://localhost:3000`:
- `/` — Public Landing Page & Featured Services
- `/signup` & `/login` — Role-aware authentication (`CUSTOMER`, `PROVIDER`, `ADMIN`)
- `/explore` & `/my-bookings` — Customer catalog, slot booking & post-completion reviews
- `/provider` — Service Provider workbench (accept, start, complete jobs)
- `/admin`, `/bookings`, `/providers`, `/customers`, `/services` — Admin Operations Console

### 5. Start Mobile App (`/mobile`)

```bash
cd mobile
npm install
npx expo start
```

For a browser demo, run `npm run web` instead. On a phone, use an SDK 52 compatible build of Expo Go. Scan the QR code with **Expo Go** on your phone (ensure phone and laptop are on the same Wi-Fi network).

---

## Pre-Seeded Demo Credentials

All demo accounts share the password: **`Password123!`**

| Role | Email | Notes |
| --- | --- | --- |
| **Admin** | `admin@demo.com` | Full access to `/admin` dashboard |
| **Customer** | `customer@demo.com` | Pre-approved customer account |
| **Customer 2** | `customer2@demo.com` | Secondary customer for multi-user tests |
| **Provider (Approved)** | `provider@demo.com` | Pre-approved; ready to accept jobs |
| **Provider 2 (Approved)** | `provider2@demo.com` | Secondary approved provider |
| **Provider (Pending)** | `pending.provider@demo.com` | Pending admin approval demo |

---

## Key Features & Business Rules

1. **Role-Based Auth (`CUSTOMER`, `PROVIDER`, `ADMIN`)**: JWT auth with `bcryptjs` password hashing and backend `403` enforcement for role mismatches, unapproved/suspended providers, and cross-user ownership checks.
2. **Service Catalog & Search**: `GET /api/services?category=&q=` filtering across active services.
3. **Slot-Based Booking & Conflict Guard**: Validates dates/time ranges, blocks duplicate active customer bookings for the same service/date/slot, and uses transactional row-locking + interval overlap checks (`slotsOverlap`) to prevent double-booking providers.
4. **Strict Booking Lifecycle**: `PENDING -> ACCEPTED -> IN_PROGRESS -> COMPLETED` (or `CANCELLED` by customer while `PENDING`, or by admin).
5. **Post-Completion Review**: Only the booking's customer can submit a 1–5 star rating and review after `COMPLETED` (max 1 review per booking).
6. **Admin Operations Console**: Summary metrics, service creation/editing/activation, provider approval/suspension, and booking reassignment/cancellation.
