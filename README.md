# GameStore

A mock game store built to showcase a modern, end-to-end type-safe stack. Games are sourced from [RAWG.io](https://rawg.io/), sold through [Polar](https://polar.sh/) (mock checkout), and access is gated behind [Better-Auth](https://better-auth.com/) with **magic links** and an **admin plugin**.

This project was scaffolded with [Better-T-Stack](https://github.com/AmanVarshney01/create-better-t-stack) and extends it with a domain-driven architecture, public storefront, buyer account area, and admin back-office.

> **Status:** Work in progress — intended as a portfolio / skills demonstration.

---

## Table of Contents

- [Features](#features)
- [Architecture](#architecture)
- [User Roles & Interfaces](#user-roles--interfaces)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Install](#install)
  - [Environment Configuration](#environment-configuration)
  - [Database Setup](#database-setup)
  - [Run the Apps](#run-the-apps)
- [RAWG Integration](#rawg-integration)
- [Polar Integration](#polar-integration)
- [Authentication](#authentication)
- [Email (Mock)](#email-mock)
- [UI Customization](#ui-customization)
- [Deployment](#deployment)
- [Available Scripts](#available-scripts)
- [Roadmap](#roadmap)
- [License](#license)

---

## Features

### Public Storefront (No account required)
- Browse games fetched from RAWG.io, cached through the API layer.
- Search, filter by genre / platform / release year.
- Game detail pages with screenshots, metadata, and store price.
- Add to cart (guest cart persisted client-side, merged on login).

### Buyer Account (Registration required to purchase)
- Passwordless sign-in via **Magic Link** (Better-Auth `magicLink` plugin).
- Account dashboard: orders, purchased library, profile.
- Cart → checkout flow via **Polar** (sandboxed test mode).
- Mock transactional emails for magic links and order receipts.

### Admin Back-Office (`/admin`)
- Access gated by the Better-Auth **Admin plugin** (`role: "admin"`).
- Manage the game catalog: promote RAWG titles into sellable "products".
- Set prices, attach Polar product IDs, toggle visibility.
- View orders, buyers, and basic revenue stats.
- Impersonate buyers for support.

### Platform
- **TypeScript** end-to-end — types flow from Drizzle schema → tRPC router → TanStack Start routes.
- **TanStack Start** (SSR + file-based routing) frontend using a **Feature-Driven Architecture**.
- **Hono** + **tRPC** backend running on **Cloudflare Workers**, organized by **Domains**.
- **Cloudflare D1** (SQLite) with **Drizzle ORM**.
- **Alchemy** for infrastructure-as-code deploys (web + server on Cloudflare).
- **Biome** + **Ultracite** for lint/format, **Lefthook** for git hooks.
- **Turborepo** monorepo.

---

## Architecture

```text
┌────────────────────────────────────────────────────────────┐
│                     Cloudflare (Alchemy)                   │
│                                                            │
│  ┌────────────────────┐         ┌──────────────────────┐   │
│  │ apps/web           │  tRPC   │ apps/server          │   │
│  │ TanStack Start     │ ──────► │ Hono + tRPC          │   │
│  │ Feature-Driven     │         │ Worker               │   │
│  └─────────┬──────────┘         └──────────┬───────────┘   │
│            │                               │               │
│            │ imports                       │ uses          │
│            ▼                               ▼               │
│  ┌────────────────────┐         ┌──────────────────────┐   │
│  │ packages/ui        │         │ packages/api         │   │
│  │ shadcn primitives  │         │ Domain Routers       │   │
│  └────────────────────┘         ├──────────────────────┤   │
│                                 │ packages/auth        │   │
│                                 │ Better-Auth config   │   │
│                                 ├──────────────────────┤   │
│                                 │ packages/db          │   │
│                                 │ Drizzle + Queries    │   │
│                                 └──────────┬───────────┘   │
│                                            │               │
│                                    ┌───────▼────────┐      │
│                                    │ Cloudflare D1  │      │
│                                    └────────────────┘      │
└────────────────────────────────────────────────────────────┘
              │                              │
              ▼                              ▼
      RAWG.io API                    Polar (sandbox)
      (games catalog)                (products / checkout)
```

---

## User Roles & Interfaces

| Role        | Route         | Auth required | Can do                                              |
| ----------- | ------------- | ------------- | --------------------------------------------------- |
| **Guest**   | `/`           | No            | Browse, search, add to cart                         |
| **Buyer**   | `/account/*`  | Yes (magic link) | Checkout, view orders/library, manage profile    |
| **Admin**   | `/admin/*`    | Yes + `role=admin` | Manage catalog, orders, buyers, impersonate     |

Roles are enforced in two places:
1. **tRPC middleware** (`protectedProcedure`, `adminProcedure`) — server-side source of truth.
2. **TanStack Router `beforeLoad` guards** — UX redirects for unauthenticated/unauthorized users.

---

## Tech Stack

| Layer            | Choice                                  |
| ---------------- | --------------------------------------- |
| Language         | TypeScript                              |
| Frontend         | React 19, TanStack Start, TailwindCSS   |
| UI primitives    | shadcn/ui (shared in `packages/ui`)     |
| Backend          | Hono on Cloudflare Workers              |
| API              | tRPC v11 (Domain-driven)                |
| Database         | Cloudflare D1 (SQLite)                  |
| ORM              | Drizzle                                 |
| Auth             | Better-Auth (magic-link + admin plugins)|
| Payments         | Polar (sandbox)                         |
| Game data        | RAWG.io                                 |
| Email            | Mock/console transport                  |
| Lint/Format      | Biome + Ultracite                       |
| Git hooks        | Lefthook                                |
| Monorepo         | Turborepo (bun workspaces)              |
| IaC / Deploy     | Alchemy                                 |

---

## Project Structure

### Frontend (`apps/web`)
The frontend uses a **Feature-Driven Architecture**. Routes are kept extremely thin; they simply import the page component from the corresponding feature.

```text
apps/web/src/
├── api/              # tRPC client setup
├── constant/         # Global constants
├── components/       # Shared components (used across multiple features)
├── features/         # Domain-specific logic
│   └── [domain]/
│       └── [feature]/
│           ├── api/         # Feature-specific tRPC/API calls
│           ├── components/  # Feature-specific UI components
│           ├── hooks/       # Feature-specific hooks
│           ├── pages/       # Feature-specific pages
│           ├── utils/       # Feature-specific utils
│           ├── types/       # Feature-specific types
│           └── index.ts     # Public API (exports what routes need)
├── routes/           # TanStack Router file-based routes (thin wrappers)
├── hooks/            # Global hooks
├── utils/            # Global utils
└── types/            # Global types
```

*Example Route (`src/routes/games/$slug.tsx`):*
```tsx
import { createFileRoute } from '@tanstack/react-router'
import { GameDetailPage } from '@/features/games/game-detail'

export const Route = createFileRoute('/games/$slug')({
  component: GameDetailPage,
})
```

### Backend API (`packages/api`)
The tRPC API is organized by domain. Each domain has its own folder containing the router, service (business logic), and types.

```text
packages/api/src/
├── config/
├── context/
├── middleware/
├── routers/
│   ├── games/            # Games Domain
│   │   ├── games.router.ts
│   │   ├── games.service.ts
│   │   └── games.types.ts
│   ├── cart/             # Cart Domain
│   ├── orders/           # Orders & Polar Domain
│   └── admin/            # Admin Domain
├── index.ts
└── root.ts               # Merges all domain routers into appRouter
```

### Database (`packages/db`)
The database package contains the Drizzle schema, migrations, and domain-split queries that the API consumes. The API layer never touches the raw Drizzle client directly; it imports typed query functions from this package.

```text
packages/db/
├── src/
│   ├── client/
│   │   └── index.ts          # Drizzle client initialization
│   ├── constants/
│   │   └── columns.ts        # Shared column definitions/helpers
│   ├── migrations/           # Generated SQL migrations
│   ├── queries/              # Domain-split query functions
│   │   ├── [domain]/
│   │   │   └── index.ts
│   │   └── index.ts          # Re-exports all domain queries
│   ├── schema/
│   │   └── index.ts          # Drizzle table definitions
│   └── index.ts              # Package entrypoint
├── .gitignore
├── drizzle.config.ts
├── drizzle.studio.config.ts
├── package.json
└── tsconfig.json
```

### Other Packages
```text
packages/
├── ui/                   # Shared shadcn/ui components & styles
├── auth/                 # Better-Auth config + plugins
└── infra/                # Alchemy IaC (alchemy.run.ts)
```

---

## Getting Started

### Prerequisites
- [Bun](https://bun.sh/) ≥ 1.1
- A [Cloudflare](https://dash.cloudflare.com/) account (for deploy; not required for local dev)
- A [RAWG.io](https://rawg.io/apidocs) API key (free tier)
- A [Polar](https://polar.sh/) sandbox account + access token

### Install
```bash
bun install
```

### Environment Configuration
Each app owns its `.env.schema` (via **Varlock**). After editing a schema, regenerate types:
```bash
bun run env:generate
```

Required variables (see `.env.schema` in each app):
```dotenv
# apps/server
DATABASE_URL=              # local D1/HTTP tooling only
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=http://localhost:3000
CORS_ORIGIN=http://localhost:3001

RAWG_API_KEY=
POLAR_ACCESS_TOKEN=
POLAR_WEBHOOK_SECRET=
POLAR_SUCCESS_URL=http://localhost:3001/account/orders

# apps/web (public)
VITE_SERVER_URL=http://localhost:3000
```

### Database Setup
Cloudflare D1 (SQLite) + Drizzle ORM. Migrations are applied by Alchemy during `deploy`.

```bash
# generate migration SQL from schema
bun run db:generate

# apply locally
bunx wrangler d1 migrations apply gameStore-db --local
```

Seed the initial admin user with the included script:
```bash
bun run --cwd packages/db seed:admin -- --email you@example.com
```

### Run the Apps
```bash
bun run dev
```
- Web: <http://localhost:3001>
- API: <http://localhost:3000>

---

## RAWG Integration
- A thin client lives in `packages/api/src/routers/games/games.service.ts`.
- Requests go through a **tRPC query** (`games.list`, `games.bySlug`, `games.search`) so the browser never sees your RAWG key.
- The Worker caches RAWG responses in **D1** (`rawg_cache` table, TTL-based) to stay under the free tier and make repeat page loads instant.

## Polar Integration
- `packages/api/src/routers/orders/` wraps the Polar SDK.
- Each sellable game is backed by a Polar **product**; the admin UI stores the resulting `polarProductId` on the local product row.
- Checkout uses Polar's hosted checkout. On success, the buyer returns to `POLAR_SUCCESS_URL`.
- **Webhooks** (`POST /webhooks/polar`) are verified and used to mark orders `paid` and grant library entitlements.

## Authentication
Better-Auth is configured in `packages/auth/src/index.ts` with the **`magicLink`** and **`admin`** plugins. Magic links are printed to the server console in development and stored in the `verification` table.

## Email (Mock)
`packages/api/src/routers/communications/` exposes a tiny `sendEmail()` interface with a **console transport** by default. Swap it for Resend/Postmark later by changing one file.

---

## UI Customization

Shared shadcn/ui primitives live in `packages/ui`.

- Design tokens & globals → `packages/ui/src/styles/globals.css`
- Primitives → `packages/ui/src/components/*`
- shadcn aliases → `packages/ui/components.json`, `apps/web/components.json`

Add more shared primitives:
```bash
npx shadcn@latest add accordion dialog popover sheet table -c packages/ui
```

Import:
```tsx
import { Button } from "@gameStore/ui/components/button";
```

App-specific blocks belong in `apps/web` — run the shadcn CLI from there.

---

## Deployment

### Alchemy
- **Target:** web + server on Cloudflare Workers
- Configure provider accounts: `cd packages/infra && bunx alchemy profile edit`
- **Dev:** `bun run dev`
- **Deploy:** `bun run deploy`
- **Destroy:** `bun run destroy`

Deploys are staged and default to `dev_<username>`. For production:
```bash
cd packages/infra && bunx alchemy deploy --stage production
```

### Post-deploy checklist
- [ ] Set `RAWG_API_KEY`, `POLAR_ACCESS_TOKEN`, `POLAR_WEBHOOK_SECRET`, `BETTER_AUTH_SECRET` in production env
- [ ] Register the deployed `/webhooks/polar` URL in the Polar dashboard
- [ ] Run the admin seed against the production D1 database
- [ ] Update `BETTER_AUTH_URL` and `POLAR_SUCCESS_URL` to production origins

---

## Available Scripts

| Command                    | Description                                   |
| -------------------------- | --------------------------------------------- |
| `bun run dev`              | Start all apps (web + server)                 |
| `bun run build`            | Build all apps                                |
| `bun run check`            | Biome lint + format                           |
| `bun run check-types`      | TypeScript across the monorepo                |
| `bun run db:generate`      | Generate Drizzle migrations from schema       |
| `bun run env:generate`     | Regenerate `src/env.ts` from `.env.schema`    |
| `bun run deploy`           | Deploy via Alchemy                            |
| `bun run destroy`          | Tear down Alchemy-managed infra               |

---

## Roadmap
- [x] Scaffold Better-T-Stack monorepo
- [x] Draft project README
- [x] Establish Domain-Driven frontend and API structure
- [x] Split database package into domain queries
- [ ] RAWG client + D1 cache table
- [ ] Games domain (tRPC router + feature UI)
- [ ] Magic-link auth + `/login` page
- [ ] Cart domain (guest cart → merged on login)
- [ ] Polar checkout + webhook handler (Orders domain)
- [ ] Admin catalog UI
- [ ] Mock email transport + order receipt
- [ ] Deploy to Cloudflare (staging)
- [ ] Deploy to Cloudflare (production)

---

## License

Personal portfolio project. Not for redistribution of RAWG or Polar terms — see their respective ToS.