# Yesly

Event invitations with **yes / no / maybe** RSVP. Make an invitation, get one link, post it in a WhatsApp group. Guests open it without signing up or installing anything, answer in two taps, and you watch the replies come in.

It does RSVP only. There is no card designer.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fvamshisonnathi%2Fyesly&project-name=yesly&repository-name=yesly&env=ADMIN_PASSWORD,APP_TIMEZONE&envDefaults=%7B%22APP_TIMEZONE%22%3A%22UTC%22%7D&envDescription=ADMIN_PASSWORD%3A%20password%20for%20%2Fadmin%20%288%2B%20characters%29.%20APP_TIMEZONE%3A%20your%20time%20zone%2C%20e.g.%20America%2FChicago%2C%20Europe%2FLondon%20or%20Asia%2FKolkata.%20It%20sets%20the%20time%20of%20the%20countdown%20and%20calendar%20entries.&envLink=https%3A%2F%2Fgithub.com%2Fvamshisonnathi%2Fyesly%23configuration&stores=%5B%7B%22type%22%3A%22integration%22%2C%22integrationSlug%22%3A%22neon%22%2C%22productSlug%22%3A%22neon%22%2C%22protocol%22%3A%22storage%22%7D%5D)

<sub>Tip: <b>Cmd-click</b> (Mac) or <b>Ctrl-click</b> (Windows/Linux) the button to open Vercel in a new tab and keep this page open.</sub>

## Deploy in 3 clicks (free)

1. Click **Deploy with Vercel** above and sign in with GitHub. Vercel copies this repo into your account.
2. On the **Neon Postgres** step, click **Create**. That's your database, on Neon's free tier. Vercel adds the connection string for you.
3. Type an **ADMIN_PASSWORD**, change **APP_TIMEZONE** from `UTC` to your own zone (for example `America/Chicago`), and click **Deploy**.

> **Admin sessions need no setup.** The first time the app starts it generates a random signing key for admin sessions and keeps it in your database (the `app_settings` table). If you would rather use your own key, set `AUTH_SECRET`. See [Admin session key](#admin-session-key).

The build creates the tables on its own (`prisma migrate deploy`). When it finishes, open `https://<your-project>.vercel.app/admin`, sign in, and make your first invitation.

> **Vercel asks "Import Git Repository" after you sign in?** That's Vercel's sign-in flow forgetting where you came from, usually the first time you create an account. Come back to this page and click **Deploy with Vercel** again. Now that you're signed in, it goes straight to the yesly setup.

> Forking? Replace `vamshisonnathi/yesly` in the button link above with your own repo.

### Or self-host with Docker (one command)

```bash
git clone https://github.com/vamshisonnathi/yesly && cd yesly
ADMIN_PASSWORD=choose-a-password docker compose up -d
```

Then open http://localhost:3000/admin. Postgres runs in the same compose file, and migrations run when the container starts.

## Features

- Invitations have a title, date, time, venue, address, message, host name and phone, and an optional photo. Each one is a *draft* (hidden), *live* or *closed*, and a live invitation closes by itself after its reply-by date.
- There are 15 themes. Six are plain colours (Marigold, Rose, Indigo, Emerald, Midnight, Cream) and nine are festive with animated effects (Christmas, Diwali, Holiday, Birthday, Wedding, Halloween, Holi, Pooja, Aarti). Each festive theme has its own drawn header (a holly garland, a marigold toran, temple bells, string lights and so on). The plain ones get a printed-card frame with flowing lines behind it. All of them meet WCAG AA contrast.
- Guests answer yes, no or maybe (you can turn maybe off) and can add a headcount and a note. They can change their reply later from the same phone.
- The guest card shows a ticket-style date block, a flip-tile countdown to the event, an "Open in Maps" link and footer links to your Instagram, Facebook and website. Guests can add the event to Google Calendar, or download a `.ics` file for Apple Calendar and Outlook. Shared links show a WhatsApp preview with the photo.
- The host dashboard shows live counts, how many guests are coming and the full guest list. From there you can close or hide an invitation, edit its details (the link stays the same), delete replies, and replace or remove the photo.
- WhatsApp alerts are optional. The host gets a ping for each of the first 10 replies, then a daily digest.
- You can deploy with one click to Vercel (with Neon), or run Docker Compose with its own Postgres.

## How it works

- **Host:** `/admin` → *New invitation* → title, date, time, venue, message, theme, photo → **Create**. You get a link like `/i/k7mpq3xa9z`, with buttons for **Copy link** and **Share on WhatsApp**.
- **Guest:** opens the link → *I'll be there / Can't make it / Maybe* → name (and optional phone, headcount, note) → **Send my reply**. Their phone remembers the reply, so they can come back and **Change my reply**.
- **Host:** the detail page shows guests coming, yes / maybe / no counts, and the full guest list. From there you can close replies, hide the link, edit details (the link never changes), or delete replies.

## Configuration

Only two variables are required. See [`.env.example`](.env.example) for the full list.

| Variable | Required | What it does |
|---|---|---|
| `DATABASE_URL` | yes | Postgres URL. Set automatically by the Neon integration on Vercel. |
| `ADMIN_PASSWORD` | yes | Password for `/admin` (8+ chars). Changing it signs everyone out. |
| `SITE_NAME` | | Business name in the card footer. |
| `INSTAGRAM_URL`, `FACEBOOK_URL`, `WEBSITE_URL` | | Footer links. |
| `APP_TIMEZONE` | | e.g. `America/Chicago`. Decides when a reply-by date has passed, and which time zone the event time is in for the countdown and **Add to calendar**. Default `UTC`. |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` | | Turns on a WhatsApp ping to the host for the first 10 replies ([Cloud API](https://developers.facebook.com/docs/whatsapp/cloud-api)). |
| `DEFAULT_COUNTRY_CODE` | | Country code added to host phone numbers entered without one. Default `1`. |
| `WHATSAPP_TEMPLATE` | | An approved template with 4 body params (title, guest, answer, headcount). Without one, WhatsApp only delivers to hosts who messaged your number in the last 24 h. |
| `AUTH_SECRET` | | Your own admin session signing key (32+ random characters, `openssl rand -base64 32`). Optional: if it's unset, the app generates one and stores it in the database. See [Admin session key](#admin-session-key). |
| `TRUSTED_PROXY_HOPS` | | Self-hosting only. Rate limits use the client IP this many entries from the right of `x-forwarded-for`. Default `1`, which is right both for an app exposed directly and for one reverse proxy in front. Use `2`+ for that many proxies. Don't use `0`: it ignores the header, so every guest shares one limit (40 replies / 10 min). Vercel needs nothing. |
| `CRON_SECRET` | | Turns on the daily digest (`vercel.json` cron) that covers replies after the first 10. |

To change a variable on Vercel, go to Project → Settings → Environment Variables, then redeploy.

### Admin session key

Admin sessions are signed cookies, so the app needs a secret key to sign them. You don't have to provide one.

| Setup | Key used | Signs everyone out when |
|---|---|---|
| `AUTH_SECRET` **not set** (default) | A random 48-byte secret generated on first start and stored in the `app_settings` table, mixed with `ADMIN_PASSWORD`. | You change `ADMIN_PASSWORD`, or delete the `auth_secret` row. |
| `AUTH_SECRET` **set** | A hash of your value. The database is not used. | You change `AUTH_SECRET`. |

When to set your own `AUTH_SECRET`:
- you want the key kept outside the database, for example so a database backup or read-only database access can't be used to forge a login;
- you run several environments (preview and production) and want each to have its own key;
- you want one command that signs every admin out: change the value and redeploy.

To set it, generate a value with `openssl rand -base64 32`, add it as `AUTH_SECRET` (Vercel: Project → Settings → Environment Variables, then redeploy; Docker: `AUTH_SECRET=... docker compose up -d`). The generated key stays in the database unused, which does no harm.

## Local development

```bash
npm install
cp .env.example .env          # point DATABASE_URL at a local Postgres
npm run db:migrate
npm run dev                   # http://localhost:3000/admin
```

The tests need a running Postgres. Point `TEST_DATABASE_URL` at a throwaway database (the tests truncate its tables), apply the migrations to it, then run:

```bash
export TEST_DATABASE_URL=postgresql://localhost:5432/yesly_test
DATABASE_URL=$TEST_DATABASE_URL npm run db:migrate
npm test
```

GitHub Actions runs lint, typecheck, migrations, the tests and `npm audit` on every push and pull request (`.github/workflows/ci.yml`).

## Design notes

- The app runs on Next.js 15 (App Router) and Postgres through Prisma 7, with Tailwind v4 and shadcn/ui. Servers keep no state. Admin sessions are a signed httpOnly cookie.
- Anyone with the link can open the invitation, so the link has to be hard to guess. The slug is 10 random characters from `abcdefghjkmnpqrstuvwxyz23456789` (about 49 bits). Characters that look alike, such as 0/O and 1/l, are left out because people read links aloud. Drafts return 404, so a draft looks the same as a mistyped link.
- Anyone with the link can also reply, so replies have these guards:
  - Replies dedup on normalised name + phone.
  - The public write has a per-IP rate limit of 40 writes / 10 min. The counter lives in Postgres, so every serverless instance shares it.
  - A second reply under an existing guest's name is refused (409) unless it carries that reply's edit token. Typing someone's name doesn't let you read or overwrite their reply.
  - A unique expression index on `(invitation_id, lower(guest_name), coalesce(guest_phone,''))` settles two taps that land in the same millisecond.
- Wrong admin passwords (cookie login and `Authorization: Bearer` alike) are capped at 10 per IP and 100 in total per 10 minutes. Only wrong passwords count toward the cap. Once it's reached, though, password logins from that IP (or from everyone, for the global cap) are refused until the window ends, even with the right password. Existing sessions keep working. Sessions last 7 days, and [Admin session key](#admin-session-key) explains the signing key.
- The reply-by date must be on or before the event date, and a host phone needs 7 to 15 digits. Postgres `CHECK` constraints also limit `status` and `response` to known values and keep `headcount` at 0 or more.
- Every response sends `X-Frame-Options: DENY`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS and a minimal CSP that blocks framing, plugins and `<base>` changes. It isn't a script CSP, because Next injects inline scripts.
- Rate limits need the client's IP. On Vercel it comes from the platform. Elsewhere it's the `x-forwarded-for` entry `TRUSTED_PROXY_HOPS` from the right. Next.js fills that header with the connecting address when the request has none, so `1` works with no proxy too. Without a proxy, though, a client can send a fake header and weaken the per-IP limits. The failed-login cap also has a global counter, so it holds either way.
- A failed WhatsApp send never fails the guest's reply. WhatsApp rejects template parameters with newlines, tabs or empty values, so the app cleans them first. The daily cron (`/api/cron/digest`, needs `CRON_SECRET`) sends in small batches and also deletes old rate-limit counters.
- The Docker image contains only production dependencies and runs as the unprivileged `node` user. Migrations run at start. Prisma takes a database lock, so several replicas can start together safely.
- Counts are always computed from the replies and never stored as counters. Headcount includes the guest, and a *no* always has headcount 0.
- Photos live in the database (bytea). The browser resizes them to 1600 px before upload because Vercel caps request bodies at 4.5 MB. Each photo is served with an `ETag` (md5 computed in Postgres) and `Cache-Control: no-cache`, so a swapped photo shows up right away at the same URL and an unchanged one costs an empty 304.
- The browser builds the calendar entry itself, without a server call. If it can read the time field (`6:30 PM`), the event lasts 2 hours, starting at that time in `APP_TIMEZONE`. The calendar gets it in UTC, so a guest in another time zone sees it at the right moment in their own time. If it can't (empty, `6:30` without AM/PM, "Evening"), it makes an all-day event instead of guessing. The button disappears once the event day has passed.
- The time field is free text, so the countdown reads it with a regex that handles `6: 30 PM`, `7:15 p.m.`, `18:30`, `6:30 PM - 9 PM`, and text in other scripts. It refuses a bare `6:30`, which could be morning or evening. The time is taken in `APP_TIMEZONE`, so a guest in another country counts down to the real start, and "Today" or "Tomorrow" follow the host's calendar. The countdown is recomputed from the clock every second.
- The guest card uses inline styles so admin CSS can't leak into it. Every theme passes WCAG AA contrast, and `tests/themes.test.ts` checks it.
- Header art is inline SVG in `theme-art.tsx`, animated with Motion and still under reduced motion. Titles use Fraunces and the "invites you" line uses Dancing Script, both loaded through `next/font`. The flowing lines behind plain themes are Kokonut UI's Background Paths.

## Contributing

`main` is protected: changes arrive by pull request, need one approval from a code owner (`.github/CODEOWNERS`) and a passing `test` check. Repository admins can push directly. To recreate the rule on a fork or new repo, import `.github/rulesets/protect-main.json` under Settings → Rules → Rulesets → New ruleset → Import a ruleset.

## Known limits

- Photos are stored in Postgres, so each load queries the database. This is fine for a few hundred invitations. Moving to object storage (for example Vercel Blob) is a planned later step.
- Because failed logins lock out, someone who fails 100 times in 10 minutes blocks password logins for the rest of that window. Existing admin sessions keep working.
- A guest who clears their browser data and replies again under the same name gets a "reply already exists" message, and can ask the host to delete the old reply.

## License

MIT
