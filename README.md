# PhuleraFlix — Private OTT Streaming Platform

A complete, private streaming platform for the owner and invited friends: Next.js 16 (App Router) + TypeScript + Tailwind 4 + shadcn/ui + Prisma + Auth.js (NextAuth v4) + Mux Video with **signed playback**.

> Only host videos you own or have permission to distribute.

## Features

- **Private by default** — no public signup; members register through single-use, expiring admin invitation links.
- **Email + password auth** (bcrypt, 12 rounds), JWT sessions, secure httpOnly cookies, login rate limiting (10 attempts / 10 min / IP).
- **Roles** — `ADMIN` / `USER`. Admins are created only by the server-side bootstrap script or an existing admin. Invites can never mint admins; no endpoint accepts a role from the client.
- **Disabled users** are blocked at login and on every server-side request (pages + APIs re-check the DB, so it takes effect instantly even with a valid JWT).
- **Cinematic UI** — hero carousel, rails (Continue Watching / Recently Added / My List / Movies / Series), poster cards, browse with search + genre filters, fully responsive.
- **Titles, seasons & episodes** — series support with per-episode video assets; episodes deep-link and appear in “Up next”.
- **Mux signed playback** — short-lived RS256 JWTs minted server-side from `MUX_SIGNING_PRIVATE_KEY_BASE64`; playback IDs are read from PostgreSQL at request time, so swapping one in the dashboard applies instantly without a redeploy.
- **Premium player** — Mux Player with resume, watch-progress saving (10s throttle, on pause/ended/hide/unmount), keyboard shortcuts (`Space/K`, `J/L`, `←/→`, `↑/↓`, `M`, `F`, `P`, `?`), playback-speed presets, loading + error states with “retry with a fresh token”.
- **Admin dashboard** — overview stats, content CRUD (publish toggle, genres, poster/backdrop), video-asset registry with Mux verification, user management (invite / disable / reactivate / promote / delete), Mux configuration report (env validation, never exposes secrets).
- **Favorites + watch history** — persisted in Postgres/SQLite with unique constraints; progress references the concrete `VideoAsset`.

## Quick start (local / sandbox preview)

```bash
npm install
cp env.example .env            # fill AUTH_SECRET etc.
npm run db:push                 # create local SQLite tables
npm run dev                     # http://localhost:3000
```

`npm run build` runs the production build (`next build`).

## Deploying with Neon PostgreSQL + Mux

1. **Database** — create a Neon PostgreSQL project and copy its pooled connection string. Set it as `DATABASE_URL` in Vercel and locally when running production database commands.
2. **Schema** — `prisma/schema.prisma` is the PostgreSQL schema used by Vercel. `prisma/schema.sqlite.prisma` keeps local SQLite development working. Run `DATABASE_URL="<Neon pooled URL>" npm run db:push:prod` once to initialize the empty Neon database. Do not use local `db:push` for Neon.
3. **Mux credentials** — add `MUX_TOKEN_ID`, `MUX_TOKEN_SECRET`, `MUX_SIGNING_KEY_ID`, and `MUX_SIGNING_PRIVATE_KEY_BASE64` in Vercel Project Settings → Environment Variables. Keep the signing private key server-side.
4. **Auth** — configure a fresh random `AUTH_SECRET`, `ADMIN_EMAIL`, and a strong unique `ADMIN_PASSWORD` in Vercel. Pull the Production environment locally with the Vercel CLI, generate the PostgreSQL Prisma Client, then run `npm run bootstrap:once` one time. The script creates the admin only if that account does not already exist and never resets its password.
5. **Deploy** — import the GitHub repository into Vercel, add the environment variables for Production and Preview as appropriate, then deploy. Vercel runs `npm run build`, which generates Prisma Client from the PostgreSQL schema and builds Next.js. Run the one-time bootstrap locally against Neon after the first successful deployment.
6. **Catalog** — add the series and episodes through Admin after database initialization. Enter the existing Mux playback IDs and metadata there; no playback ID is hardcoded in frontend code.

The local SQLite database is intentionally not copied to production: it contains local accounts and watch history. Recreate the series catalog in the production Admin dashboard after deployment.

## Playback security model

```
Browser ──GET /api/playback/{videoAssetId}──▶ Next.js server
            ✓ session cookie + ACTIVE user check
            ✓ content must be PUBLISHED (admins may preview drafts)
            ▼
        signPlaybackToken(): RS256 JWT { sub: playbackId, aud: "v", exp: now+TTL, kid }
            key = base64decode(MUX_SIGNING_PRIVATE_KEY_BASE64)
            ▼
Browser ──stream.mux.com/{playbackId}.m3u8?token=JWT──▶ Mux (validates sig + exp)
```

- Tokens live `PLAYBACK_TOKEN_TTL_SECONDS` (default 900 s = 15 min); the player can re-mint via *Retry*.
- Mux assets must use **signed playback policy** for full protection; the token flow works regardless, but unsigned assets remain technically playable by ID.
- Secrets are only in server env vars; nothing is logged or sent to the client. If signing keys are missing, playback APIs return `503 SIGNING_NOT_CONFIGURED` with a clear message instead of failing silently.

## Project structure

```
src/
  app/                        routes (route groups: (main), (auth); /admin)
    api/                      auth, content, my-list, progress, playback, admin/*
  components/
    ui/                       shadcn/ui
    layout/                   logo, navbar
    movie/                    hero, rails, cards, filters, my list
    player/                   watch-player (Mux Player wrapper)
    admin/                    nav, tables, forms, asset/seasons/users managers
    auth/                     login/register forms
  lib/
    auth.ts authOptions       prisma.ts db client (src/lib/db.ts)
    mux.ts (client + signing) env.ts (zod validation)
    permissions.ts (guards)   api.ts (safe responses) rate-limit.ts
    validations/              zod schemas (auth, content, user)
  services/
    movie.service.ts          catalog + admin CRUD + watch resolution
    playback.service.ts       playback sessions + Mux verification
    user.service.ts           users, invites, registration, stats
  types/                      shared types (+ next-auth module augmentation)
prisma/schema.prisma          13 models incl. VideoAsset, WatchProgress
scripts/bootstrap-admin.ts    initial ADMIN (env-driven)
scripts/seed-demo.ts          optional demo catalog
```

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Dev server (port 3000) |
| `npm run build` | Production build |
| `bun run lint` | ESLint |
| `npm run db:push` | Sync local SQLite schema |
| `npm run db:push:prod` | Sync PostgreSQL schema to Neon (set production `DATABASE_URL`) |
| `npm run bootstrap` | Create/reset the ADMIN account (env-driven) |
| `npm run seed` | Optional demo titles |

## Security checklist

- Server-side authorization on every page and API (`lib/permissions.ts`), role checks for `/admin/*` in middleware **and** in each admin route.
- Zod validation on all inputs; domain errors mapped to safe 4xx messages; unexpected errors logged server-side and returned as generic 500s.
- Secure httpOnly session cookies (Auth.js), `robots: noindex`, no secrets in the client bundle (`env.ts` is server-only).
- Login + registration rate limiting; self-lockout guards (admin can’t disable/demote/delete themselves).
- Webhooks: not implemented — when you add one, validate the `Mux-Signature` header with the webhook signing secret before trusting the payload.

## Notes

- The sandbox preview runs SQLite (`db/custom.db`); Vercel builds against PostgreSQL using `prisma/schema.prisma`.
- Demo titles created by `npm run seed` have placeholder playback IDs — the player shows its error state until you replace them with real IDs from your Mux account.
