# StocksConsolidator

Private dashboard for holdings across several brokerage accounts. Holdings are typed in by hand; the app never asks for brokerage credentials.

## How it works

```
Browser (React)                        Vercel functions            Data sources
 encrypted holdings in localStorage --> /api/login, /api/logout
 ticker symbols only ----------------> /api/quotes (cached) -----> Yahoo, then Finnhub
```

Data model: bucket (brokerage account) > sub-account (with cash) > holding.

Vite was chosen over Next.js: one private page needs no server rendering.

| Path | Contents |
|---|---|
| `api/` | Serverless functions; `_lib/` holds auth, HTTP guards and quote providers |
| `shared/` | Types used by both sides |
| `src/lib/` | Calculations, validation, encryption, formatting |
| `src/hooks/`, `src/components/` | State, polling and UI |

## Run locally

Needs Node 22 or later.

1. `npm install`
2. `cp .env.example .env.local`
3. `npm run hash-password`, then paste both printed lines into `.env.local`.
4. Set `APP_USERNAME` in `.env.local`.
5. `npm run dev` and open http://localhost:5173.

`npm test` runs the unit tests; `npm run build` type-checks and builds.

## Deploy to Vercel (Hobby plan)

1. Push to a private Git repository and import it at vercel.com/new (or run `npx vercel`).
2. Under Settings > Environment Variables add `APP_USERNAME`, `APP_PASSWORD_HASH_B64`, `SESSION_SECRET` and, optionally, `FINNHUB_API_KEY`.
3. Deploy. Redeploy after changing any variable.

To change the password, run `npm run hash-password` again, update the variables and redeploy. At the next sign-in on each device the app asks for the previous password once and re-encrypts the data.

## Choosing accounts

The **Buckets** dropdown selects which buckets and sub-accounts are shown and included in totals. Hidden accounts are still saved and exported.

## Your data

- Holdings and cash are encrypted with AES-GCM, using a key derived from your password (PBKDF2). The key stays in memory, so reloading the page means signing in again.
- **A forgotten password cannot be recovered.** Keep a backup.
- **Clearing browser data deletes your holdings.**
- **Export** writes an encrypted file that opens with the password in use when it was made. **Export plain** writes readable JSON.
- To move to your phone: Export on the laptop, then Import on the phone. There is no sync, and import replaces everything.
- The login protects the price API. Encryption protects the stored data.
- Ticker symbols (not quantities or cash) are sent to the server and the data sources.

## Market data

| Asset | What "live" means | Fallback |
|---|---|---|
| Stocks, ETFs | Polled every 15-60 s; Yahoo may lag | Finnhub, if a key is set |
| Mutual funds | Once a day (NAV) | None |
| Options | Often delayed; thinly traded contracts can be old | None |

## Known limitations

- Yahoo's interface is unofficial. It can change or block requests, including from Vercel's addresses.
- The mutual fund "NAV as of" date is Yahoo's timestamp and may not match the fund's official NAV date.
- Server cache and rate limits live in each serverless instance, so they are best-effort.
- Signing out clears the cookie; a copied session token stays valid until it expires (12 hours).
- US dollar quotes only. Short positions are not supported.
- Stock splits and expired options are adjusted by hand.
- Day P&L ignores shares sold during the day.

## Possible next steps

Combined view of one ticker across accounts, CSV import, price alerts.
