# Quick Ticket

A small Next.js app for registering an account and managing support tickets.

## Setup

Install dependencies with pnpm (the lockfile is `pnpm-lock.yaml`):

```bash
pnpm install
```

Copy the environment example and fill in real values. Do not commit `.env`.

```bash
cp .env.example .env
```

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes, to use tickets | PostgreSQL connection string |
| `AUTH_SECRET` | Yes, to sign in | Long random string used to sign the session cookie |
| `SENTRY_AUTH_TOKEN` | No | Uploads source maps during `next build`. The app still builds without it |

Create the tables (there is no migration history in this repo yet):

```bash
pnpm exec prisma db push
```

Start the app:

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Checks

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```
