# re:git

An interactive GitHub year-in-review prototype by Lightframe.

## Run

```sh
npm install
npm run dev
```

Open http://localhost:3000 and choose **샘플 결산 먼저 보기** for the complete landing-to-ending flow. The separate English page is at `/en`.

Visitors only enter a GitHub username and year; they do not sign in or provide a token. To enable real GitHub recaps, copy `.env.example` to `.env.local` and set `GITHUB_TOKEN` to a dedicated fine-grained service token with public-repository read access only. Keep it server-side; never use a `NEXT_PUBLIC_` variable. Restart the server after setting the token. On Vercel, add `GITHUB_TOKEN` as a **Secret** project environment variable for Production and deploy again. Without a token, sample mode remains available and real-data requests return 503.

## Hosted service

The production site is https://regit-theta.vercel.app/. The private `justcallmelightt/regit` repository is connected to the Lightframe Vercel project; pushes to `main` trigger Production deployments. `GITHUB_TOKEN` is a server-only Production Secret. One service token handles requests for public GitHub usernames; visitors never provide credentials. The `/api/recap` route validates the username and year, returns real data or a clear error, and does not fall back to sample values. Result links use the deployed site's URL with `?user=<login>&year=<year>` so another visitor can load the same public recap.

The Production deployment was checked with a real GitHub profile and a profile with no contributions. Before wider promotion, configure Vercel Firewall rate limiting and confirm that the production domain can load a shared result link. The current one-hour cache and per-instance request limit reduce duplicate calls but are not a complete traffic defense across serverless instances.

Real recaps use GitHub's contribution calendar for totals, daily/monthly/weekday activity, best day, and longest streak. Repository rankings use the number of **days with commit activity** in each repository. Language shares weight each repository's primary language by those active days; they are not a measure of code authored by the user. GitHub may omit private activity that the service token cannot access. Sample data is clearly labelled and never substituted for failed real-data requests.

## Architecture

- `lib/demo.ts`: typed sample recap and shared recap shape.
- `lib/github.ts`: server-side GraphQL collection and one-hour cache.
- `lib/recap-analysis.ts`: pure calendar and repository analysis, with date-completeness checks.
- `app/api/recap/route.ts`: validated public endpoint with errors and server-only credentials.
- `app/page.tsx`: scene composition and interaction. Motion handles interruptible scene transitions; GSAP handles the landing intro; per-place digit tracks animate counters.
- `app/globals.css`: art direction and responsive layout.

There is intentionally no database, login, or AI API. Before release, verify GitHub responses with real accounts and monitor API limits under expected traffic.

The API caches successful recaps for one hour and applies a best-effort per-instance request limit.
