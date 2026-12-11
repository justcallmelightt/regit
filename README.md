# re:git

An interactive GitHub year-in-review prototype by Lightframe.

## Run

```sh
npm install
npm run dev
```

Open http://localhost:3000. Choose **샘플 결산 먼저 보기** for the complete landing-to-ending flow. All story numbers are sample data; entering a username currently changes only the greeting. Shared links and exported images are explicitly marked as demos. No GitHub token or user data is collected.

## Architecture

- `lib/demo.ts`: typed sample recap. Replace with a normalized `Recap` from a server-side GitHub data pipeline.
- `app/page.tsx`: scene composition and interaction. Motion handles interruptible scene transitions; GSAP handles the landing intro; NumberFlow animates counters.
- `app/globals.css`: art direction and responsive layout.

There is intentionally no database, login, or AI API. A production release still needs GitHub API collection, accuracy checks, rate limiting, caching, and real user-specific sharing.
