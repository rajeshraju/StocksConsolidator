# ROLE
You are a senior full-stack engineer and product-minded UI designer with deep experience in React, Node.js, financial market data APIs, and secure web app design. You write production-quality, well-commented, maintainable code and explain your decisions clearly.

# TASK
Build a private, responsive portfolio-tracking web app that consolidates all of my trade tickers from multiple brokerage accounts into one dashboard, with near-real-time prices, per-bucket and overall totals, and daily/total gain-loss. The app must NEVER log in to my brokerage accounts or collect brokerage credentials. I enter holdings manually.

# BACKGROUND AND CONTEXT
- I hold US stocks, ETFs, mutual funds, and options across several brokerage accounts and want a single place to see everything.
- A "bucket" represents one brokerage account. Each bucket can contain sub-accounts (e.g., Individual, IRA, Roth IRA, Joint), and each sub-account contains holdings.
- Each holding stores: ticker symbol, number of shares (or contracts for options), and average buy price. Each sub-account also has a cash balance. Locally stored data is encrypted. For options, store the full contract details (underlying, expiration, strike, call/put) and treat 1 contract = 100 shares multiplier in value calculations.
- Primary goals: see total value per bucket and overall, plus daily P&L. Gain/loss per holding (vs. average buy price) is also required.
- Primary users: just me. It is used mainly on a laptop and a phone.

# FUNCTIONAL REQUIREMENTS
1. **Buckets and sub-accounts**
   - Create, rename, and delete buckets (one per brokerage account).
   - Create, rename, and delete sub-accounts inside a bucket.
   - Confirm every delete (bucket, sub-account, holding). The dialog names the item, where it is, and what else goes with it. Import, which replaces everything, lists the buckets removed and added.
   - Buckets are listed alphabetically by name (ignoring case), both on the dashboard and in the Buckets dropdown.
   - A "Buckets" dropdown in the toolbar lists every bucket with its sub-accounts, each with a checkbox. It chooses what is shown and what the top summary and bucket summaries include.
   - A bucket checkbox is checked when all its sub-accounts are checked, unchecked when none are, and half-selected (indeterminate) otherwise. Clicking it checks all, or unchecks all when already fully checked.
   - The selection is remembered in the browser; new buckets and sub-accounts start checked. Say when totals cover only part of the portfolio.
2. **Holdings (manual entry)**
   - Add, edit, and delete holdings within a sub-account via a simple form: asset type (stock/ETF, mutual fund, option), ticker, shares/contracts, average buy price. For options, additional fields for expiration, strike, and call/put.
   - Validate input (positive numbers, valid ticker format) and show friendly inline errors.
3. **Live pricing**
   - Show current price, daily change ($ and %), market value, and unrealized gain/loss ($ and %) per holding.
   - Auto-refresh quotes every 15-60 seconds (configurable, default 30s) while the tab is visible; pause polling when the tab is hidden; include a manual refresh button and a "last updated" timestamp.
   - Batch all unique tickers into as few API calls as possible and cache responses on the server to respect rate limits. A ticker held in multiple accounts must be fetched once.
   - Handle market-closed periods by showing last close and a "Market closed" indicator.
   - Mutual funds update once per day (NAV); display that clearly (e.g., "NAV as of <date>") rather than implying live prices.
   - Gracefully handle API failures, rate limits, and unknown tickers (show stale price with a warning badge instead of breaking).
4. **Totals and summary**
   - Summary bar at the top: total portfolio value, total daily P&L ($ and %), total unrealized gain/loss ($ and %).
   - Each bucket card header shows: bucket total value, bucket daily P&L, and bucket total gain/loss. Sub-accounts show the same subtotals.
   - The bucket summary sits in its own panel at the top of the bucket card, stays visible when the card is collapsed, and covers only the checked sub-accounts.
5. **Authentication (app-level only)**
   - Simple userid + password login to protect the app, since the data is very private. This is NOT a brokerage login.
   - Hash passwords with bcrypt or argon2; use secure, httpOnly, sameSite cookies (or short-lived JWT in httpOnly cookie); add login rate limiting, session expiry, and a logout button.
   - Explain how to set the initial credentials (e.g., environment variables or a one-time setup screen) without hardcoding secrets.
6. **Data storage**
   - Holdings data is stored locally only (browser localStorage or IndexedDB), with no external database and no cloud sync.
   - Provide Export to JSON and Import from JSON for backup and for moving between my laptop and phone.
   - Warn me clearly that clearing browser data deletes holdings unless I export a backup.
   - Because storage is local, explain how the app-login gate interacts with local data, and encrypt the localStorage payload with a key derived from my password (call out the tradeoffs briefly).

# MARKET DATA CONSTRAINTS
- NO monthly payments: use only free-tier data sources. Evaluate and recommend the best free option(s) for US stocks, ETFs, mutual funds, and options (e.g., Finnhub, Alpha Vantage, Twelve Data, Yahoo Finance unofficial endpoints via a library such as yahoo-finance2, Stooq), and be honest about each one's limits: rate limits, delay (real-time vs. 15-min delayed), and options/mutual-fund coverage.
- Build a provider abstraction layer in the Node backend so the data source can be swapped without changing the frontend, and support a fallback provider if the primary one fails.
- Keep all API keys on the server (environment variables), never in client code.
- If true streaming is not available for free, use polling and tell me plainly what "real-time" will realistically mean (delayed vs. live) for each asset type.

# TECH STACK AND HOSTING
- Frontend: React (Vite or Next.js; pick one and justify briefly), functional components and hooks, TypeScript preferred.
- Backend: Node.js. Because hosting is free on Vercel, implement the backend as Vercel serverless functions (or Next.js API routes) rather than a long-running server. Do not use WebSockets or any long-lived process that Vercel's free tier does not support.
- Hosting: Vercel free tier. Provide deployment steps, required environment variables, and the vercel.json config if needed.
- Responsive web app: usable on a laptop and a phone.

# UI/UX REQUIREMENTS
- Clean, modern dashboard design.
- Summary section pinned at the top.
- A text size dropdown (small, medium, large, extra large) in the toolbar; medium is the default and the choice is remembered. On phones the summary is not pinned at large and extra large.
- Each bucket card has its own background colour, and each account inside a bucket has a different one from its neighbours and its bucket. Colours work in light and dark mode and do not change when filtering.
- One collapsible card per bucket (collapsed/expanded state remembered). Inside, sub-accounts are shown as sections that open and collapse (state remembered; name and subtotals stay visible when collapsed), each with a sortable table of holdings.
- Under each stock, ETF and mutual fund ticker, show its company or fund name, looked up from the ticker (never typed). Long names are shortened, with the full name on hover.
- Table columns: Ticker, Shares, Avg Buy Price, Current Price, Day Change ($/%), Market Value, Total Gain/Loss ($/%). Sortable by any column.
- Use green for positive and red for negative values, and also add arrows or +/- signs so it's not color-only (accessibility).
- On mobile, tables must be usable: use a card/stacked layout or horizontal scroll with a sticky ticker column.
- Include loading skeletons, empty states, and clear error messages. A button in the toolbar switches between light and dark mode. The app follows the device setting until a choice is made, then remembers it. The sign-in screen has no display settings but uses the saved ones.
- Format currency and percentages consistently and handle large numbers well.

# CALCULATION RULES (be explicit in code)
- Multiplier = 100 for options, 1 otherwise. Positions are long only (short options are not supported).
- Market value = quantity x multiplier x current price.
- Cost basis = quantity x multiplier x average buy price.
- Day P&L = quantity x multiplier x (current price - baseline). Baseline is the previous close, or the average buy price if bought during the quoted session.
- Total gain/loss = market value - cost basis; % = gain/loss / cost basis.
- Each sub-account has a cash balance. It counts toward total value only, never toward P&L, gain/loss or their percentages.
- Holdings with no price, and expired options, are left out of totals and flagged. Stock splits are adjusted by editing the holding.
- Bucket and overall totals aggregate all holdings; avoid floating-point errors by using a decimal-safe approach or rounding at display time.
- Divide-by-zero and missing-price cases must be handled without crashing.

# NON-FUNCTIONAL REQUIREMENTS
- Security: input sanitization, no secrets in the client, HTTPS-only cookies, CORS locked down, basic rate limiting on API routes.
- Performance: debounce refreshes, cache quotes server-side for a short TTL, minimize re-renders.
- Privacy: no analytics, no third-party trackers, no brokerage credentials ever.
- Code quality: modular structure, clear naming, comments for non-obvious logic, and basic unit tests for the calculation functions.

# OUTPUT FORMAT AND DELIVERABLES
Provide, in this order:
1. **Brief architecture overview**: how the pieces fit together, the data model (bucket > sub-account > holding), and a recommended free data-provider choice with its caveats.
2. **Project folder structure** (tree view).
3. **Complete, copy-paste-ready code** for every file, each in its own labeled code block: frontend components, hooks, utilities, API/serverless functions, auth, the provider abstraction, and config files (package.json, vercel.json, .env.example).
4. **Setup and run instructions** for local development (step by step).
5. **Vercel deployment guide**, including environment variables and how to set my initial login credentials.
6. **Known limitations and next steps**: data delays, options/mutual fund coverage, and local-storage backup risks, plus suggested future enhancements (e.g., aggregate view of the same ticker across accounts, CSV import, price alerts).

# TONE AND STYLE
- Professional, concise, and practical. Explain tradeoffs briefly without long lectures.
- Don't skip code with placeholders like "...rest of code"; deliver working, complete files.
- If any requirement conflicts with a free-tier or Vercel limitation, tell me clearly, propose the best workaround, and proceed with it rather than stopping to ask.
- If a detail is truly ambiguous, make a reasonable assumption, state it, and continue.

# SUCCESS CRITERIA
The finished app lets me log in with a userid and password, create brokerage buckets with sub-accounts, manually add stock/ETF/mutual fund/option holdings with shares and average buy price, and see near-real-time prices, daily P&L, total gain/loss, and totals per bucket and overall, all on a clean, responsive dashboard that runs free on Vercel with no monthly costs and no brokerage logins.