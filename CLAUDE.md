# Yesly: project guide for Claude

Open-source event invitations with yes/no/maybe RSVP. The host creates an invitation at `/admin` and gets one link (`/i/<slug>`) to share on WhatsApp. Guests reply without an account. Repo: `vamshisonnathi/yesly`, MIT. The local folder is still named `cinvite`.

User-facing docs live in `README.md` (features, config table, design notes, known limits). Keep it in step with any behaviour change. This file covers what a contributor needs beyond that.

## Stack (pinned, don't upgrade casually)
- Next.js 15.5 App Router, React 19.1, TypeScript strict. Route handlers take `params: Promise<…>`. `after()` is used for fire-and-forget work.
- Prisma 7 with the `prisma-client` generator → `src/generated/prisma` (gitignored, built by `postinstall`). Driver adapter `@prisma/adapter-pg`. Datasource URL lives in `prisma.config.ts`, not the schema. Prisma 8 is rc: stay on 7.
- Postgres only (Neon on Vercel, `postgres:17` in Docker).
- Tailwind v4 + shadcn/ui "base-nova" (built on Base UI, not Radix: `render={<a/>}` plus `nativeButton={false}` for link buttons). Motion from `motion/react`. Zod 4. jose (HS256 cookie). Vitest 4.

## Commands
```bash
npm run dev            # localhost:3000/admin
npm run typecheck
npm run lint
npm test               # needs TEST_DATABASE_URL pointing at a migrated throwaway DB (tests TRUNCATE it)
npm run db:migrate     # prisma migrate deploy
npm run build          # works without a DB: every route is dynamic
```
CI (`.github/workflows/ci.yml`) runs lint, typecheck, migrate, tests and `npm audit --omit=dev --audit-level=high` on every PR and push to main. The required check is named `test`.

## Layout
- `src/lib/` holds all logic. Route handlers stay thin.
  - `invites.ts`: service layer (`ApiError`, upsert, counts, admin queries)
  - `http.ts`: `handle()`, `requireAdmin()`, `readJson()`
  - `validation.ts`: every Zod schema
  - `env.ts`: lazy cached Zod env
  - `auth.ts`: session key and JWT
  - `rate-limit.ts`: Postgres counters, `clientIp`, auth lockout
  - `themes.ts`, `constants.ts`, `event-time.ts`, `calendar.ts`, `dates.ts`, `whatsapp.ts`, `notify.ts`
- `src/app/api/…`: public `invites/[slug]` (GET, image, rsvp, rsvp/[token]); admin `admin/…` (cookie or `Authorization: Bearer <ADMIN_PASSWORD>`); `cron/digest` (Bearer `CRON_SECRET`)
- `src/components/invite/*`: guest card, which uses inline styles only so admin CSS can't leak in. Fonts come in as CSS variables from `layout.tsx` (`--font-display` Fraunces, `--font-script` Dancing Script).
- `src/components/kokonutui/*`: Kokonut UI registry output (Background Paths behind plain themes). Treat like `ui/`.
- `src/components/admin/*`: admin UI (shadcn)
- `src/components/ui/*`: shadcn-generated, don't hand-edit
- `tests/`
  - Unit: `event-time`, `utils`, `themes` (contrast), `calendar`
  - DB integration: `api`, `security`
  - `setup.ts` mocks `after`

## Invariants: don't break these
- **Counts are computed from replies, never stored.** Headcount includes the guest, and a `no` reply is always headcount 0.
- **Reply dedup:**
  - The unique expression index is `(invitation_id, lower(guest_name), coalesce(guest_phone,''))`.
  - A colliding reply only updates when it carries that row's `edit_token`. Otherwise the API returns 409.
  - The browser generates the token on a guest's first reply and stores it in localStorage under `yesly:rsvp:<slug>`.
- **Public invite JSON never exposes `hostPhone` or the guest list.** A draft returns 404.
- **Dates:** `event_date` and `rsvp_deadline` are DATE columns, read and written through `dates.ts` (UTC parts, no `new Date("YYYY-MM-DD")`). `APP_TIMEZONE` decides "today", and Add to calendar reads the event time as wall-clock time in that zone (sent as UTC). The countdown counts to the same instant, and its "Today" is the host's today. Both use `zonedTimeToUtc` in `dates.ts`. The reply-by date must be ≤ the event date, checked both in Zod and on edit against the stored date.
- **The time field is free text.** `parseEventTime` refuses a bare `6:30` (AM or PM is ambiguous). The countdown and calendar fall back to "no time" or all-day rather than guessing.
- **Photos:**
  - Stored as bytea, max 4 MiB, MIME checked by magic bytes.
  - The browser resizes uploads to 1600 px because Vercel caps request bodies at 4.5 MB.
  - Served with an md5 `ETag` and `no-cache`.
- **Session key:**
  - Uses `AUTH_SECRET` if set.
  - Otherwise uses a random secret stored in `app_settings` (row `auth_secret`), HMAC-mixed with `ADMIN_PASSWORD`.
  - Sessions last 7 days.
- **Failed logins:**
  - Capped at 10 per IP and 100 globally per 10 minutes.
  - Only failures are counted, but a locked IP is refused even with the right password.
  - Anyone can trip the global cap and block password logins for the rest of the window. Existing sessions survive. The README lists this under Known limits.
- **Client IP:**
  - On Vercel: `x-vercel-forwarded-for`.
  - Elsewhere: the `x-forwarded-for` entry `TRUSTED_PROXY_HOPS` from the right. Next fills `x-forwarded-for` with the socket address only when it is absent, so a directly exposed server should use `1`. `0` makes every client "unknown" and share one limit: never recommend it.
- `sendWhatsApp` never throws. A failed notification must never fail a guest's reply.
- DB `CHECK` constraints cover `status`, `response` and `headcount ≥ 0`. `theme` is deliberately unconstrained, so adding a theme needs no migration.

## Adding a theme
1. Add the id to `THEMES` in `src/lib/constants.ts`.
2. Add a palette to `PALETTES` in `src/lib/themes.ts`.
   - `tests/themes.test.ts` enforces ≥ 4.5:1 contrast on ink/card, muted/card, accent/card, button, chip, ink/page and ink, muted and accent on chip.
   - A dark page therefore needs a dark card.
   - `swatch` can be any CSS background, gradients included.
   - `art` is required: pick a header scene from the `Art` union, or add one to `ThemeArt` in `src/components/invite/theme-art.tsx` (inline SVG, `viewBox` 400 wide, Motion only through `useReducedMotion`-aware helpers). Plain themes use `flourish`.
3. For an animated theme:
   - Set `effect` on the palette.
   - Add the effect name to the `Effect` union.
   - Add a scene in `src/components/invite/theme-effects.tsx`.
4. Rules for scenes:
   - CSS keyframes on transforms only.
   - Distances in `cqh`/`cqw` units, so the same CSS works fixed on the guest page and absolute in the admin preview.
   - Random values come from the seeded PRNG, so server and client markup match.
   - The layer stays `pointer-events: none` and is hidden under `prefers-reduced-motion`.
5. The admin picker groups themes on its own: palettes with an `effect` appear under "Festive (animated)".
6. Update the theme list and count in README → Features.

## Deploy
- **Vercel:**
  - The README's Deploy Button provisions Neon through the `stores` param.
  - The `vercel-build` script runs `prisma migrate deploy && next build`.
  - Cron `/api/cron/digest` runs daily at 14:00 UTC (`vercel.json`). It sends the WhatsApp digest and purges old `rate_hits`.
  - When a user signs up during the deploy, Vercel's OAuth loses the clone params. That's a Vercel limitation, documented in the README.
- **Docker:**
  - Three-stage `Dockerfile`, pruned to production dependencies, runs as user `node`.
  - `CMD npm run start:migrate`.
  - `docker-compose.yml` bundles Postgres. `ADMIN_PASSWORD` is required.
- **Migrations:**
  - Raw SQL is fine for things Prisma can't express, such as expression indexes and CHECKs.
  - Add new migrations as new folders. Never edit an applied one.

## Git workflow
- `main` is protected by `.github/rulesets/protect-main.json` (once imported on GitHub): PR, 1 code-owner approval (`.github/CODEOWNERS`) and the `test` check. Repo admins can bypass.
- Work on a feature branch. Commit messages are imperative, under 72 characters, with no trailing period.
- The `gh` CLI isn't installed on this machine. Push the branch and give the compare URL: `https://github.com/vamshisonnathi/yesly/compare/main...<branch>?expand=1`.
- The git identity for this repo is the GitHub noreply address of `vamshisonnathi` (set locally). Push over the `github-sonnathi` SSH alias.

## Local testing notes
- Any Postgres works. Create a DB for dev and one for tests, run `DATABASE_URL=… npm run db:migrate` on each, then set `TEST_DATABASE_URL`.
- On macOS with Homebrew Postgres, start it with `LC_ALL=en_US.UTF-8`, or it aborts with "postmaster became multithreaded".
- Don't edit `.env`. Only `.env.example` is tracked.
