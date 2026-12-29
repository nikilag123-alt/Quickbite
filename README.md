# QuickBite v3.0 — Live Cloud, Multi-Item Cart & Scalable Admin

Derived from the supplied Week 2 QuickBite project. Original branding, pages, hero slider, six dishes, ES modules, theme, details URLs, modal, toast, search, sorting and browser-local newsletter remain. The catalog and order history now use Supabase only; no simulated cloud data or protected service key is included.

## 1. Configure Supabase (required)

Use a NEW project or an empty QuickBite schema in your own existing project. Back up existing data first. These migrations create tables and intentionally fail rather than overwriting existing tables; if your Week 11–15 database already has these names, inspect and adapt the migrations instead of dropping data.

1. At https://supabase.com/dashboard, open/create your project.
2. In SQL Editor, paste **one** file at a time, click Run and wait for success:
   - `sql/01_catalog.sql`: catalog, public active-item SELECT policy and six original menu items.
   - `sql/02_checkout.sql`: orders, order_items, constraints, owner RLS and transactional place_order RPC.
   - `sql/03_admin.sql`: locked admin membership, EXISTS RLS, search column and indexes.
3. Find the project URL and **public anon key** (or current public publishable key) under Connect / Project Settings → API Keys. The public key is intentionally client-side and protected by RLS. Never put a secret key or service_role key in a website. Edit `js/config.js`:
   - SUPABASE_URL = your https://project-ref.supabase.co URL.
   - ANON_KEY = your anon public JWT or sb_publishable_ key.
4. In Authentication → URL Configuration, set Site URL to your eventual Pages URL and add redirect URLs for your exact local and deployed login pages, e.g.:
   - http://127.0.0.1:5500/login.html
   - http://localhost:5500/login.html
   - https://nikilag123-alt.github.io/Quickbite/login.html (check actual repo name/case).
   If Live Server uses another port, add that exact URL. Keep email/password enabled. Confirm registration email if required.
5. Make two DIFFERENT accounts via login.html (or Authentication → Users → Add user, using confirmed accounts if appropriate). Use a separate email for admin. In Authentication → Users copy the admin account UUID. In SQL Editor run, replacing the placeholder:

   ```sql
   insert into public.admin_users(id) values ('PASTE-ADMIN-USER-UUID');
   ```

   Only the project owner may create admin membership. No browser privilege-escalation path exists.

## 2. Run in VS Code

Open the **site** folder containing index.html. Install Live Server extension if needed. Right-click `login.html` → Open with Live Server, or run `python -m http.server 5500` in that folder and open http://localhost:5500/login.html. Do not double-click HTML using file://.

After entering credentials, log in as customer. Use `login.html?admin=1` to sign in as an admin. If already signed in, sign out first. Admins also see a dashboard link in customer navigation.

Requires internet for Supabase and the SDK (pinned Supabase JS v2 via jsDelivr). Existing Week 2 images are remote Unsplash URLs, so they also require internet. No npm installation is needed to run the static app. Optional: Node.js 20+ and `npm test` for automated utility tests.

## 3. What each part does — understand before submitting

| File / feature | What it does | Why it matters |
|---|---|---|
| js/config.js, js/supabaseClient.js | Initialize one cloud client using public browser credentials | No secret keys in GitHub; Supabase RLS is the security boundary |
| js/auth.js, js/login.js | Sign up/in/out; getUser guards customer pages and onAuthStateChange listens for sign-out; requireAdmin checks admin membership | Blocks unauthenticated pages and syncs logout across tabs |
| sql/01_catalog.sql, js/api.js | SELECT named columns with is_archived=false | Cloud catalog and lean responses; out-of-stock items remain visible but cannot be ordered |
| js/utils.js, js/ui.js | el() uses document.createElement + textContent; delegated buttons have data-action/id; details links encode IDs | Database/user text cannot execute HTML; shared behavior remains modular |
| js/cart.js | Stores active draft in localStorage under cart, tied to account UUID, with request ID; reload restores it | F5 persistence and same-draft retry safety |
| js/main.js | reduce calculates quantity and bill; validation errors below each field; lock set before await, restored in finally | Clear UI and prevention of double-click duplicate saves |
| sql/02_checkout.sql | place_order RPC checks auth.uid(), item quantities/current availability, expected price and computes server total; inserts parent + snapshots atomically | No partial order, no client price tampering; request ID + unique constraint/advisory lock handles duplicate retry |
| sql/03_admin.sql, js/admin.js | RLS EXISTS admin check, status eq, trimmed 300ms ilike search, exact count/order/range pages, stock updates and soft archives | Customers cannot manage orders or catalog; stable data retrieval with explicit indexes |
| js/csv.js | Quotes every CSV cell, doubles literal quotes, prevents formula injection | Spreadsheet-friendly download of every matching row, not only current page |
| receipt.html, js/receipt.js | Loads receipt by ID and owner; displays server snapshot lines and total | Past receipts do not change if catalog prices change |
| css/style.css | Existing :root theme, responsive styling and print-only rules | Dark mode works; printing hides .no-print controls |
| 404.html | Branded static error and Back to Home | GitHub Pages serves it for unknown URLs |
| .gitignore, .nojekyll | Exclude secrets/build noise; publish plain static files | Clean repository and reliable Pages deployment |

### Security and architecture decisions

- The public browser key is not a secret; user access is determined by Supabase Auth and the RLS policies. Never add "admin" via client metadata or localStorage.
- Instead of separate browser inserts into orders and order_items, a SECURITY DEFINER function with empty search_path, restricted EXECUTE privilege, authenticated caller check and validated price/quantity saves both in one transaction. Direct browser inserts are revoked. This is intentional and safer than sequential inserts.
- Cart prices are display estimates until the RPC verifies the latest catalog price. Reload if prices changed; unavailable/archived entries must be removed from the bag before retry. A single account-owned cart draft is active per browser; switching accounts never displays another account's draft, but creating a new draft replaces the old one. Checkout clears storage only on a successful response for the matching draft.
- An admin can archive/restore and set in-stock/out-of-stock, and update status only. Archived items still exist and past snapshot receipts are independent of the catalog. There is no hard-delete UI.
- The order search uses a generated search_text column (order ID + customer name) and five rows per page, with status filter. CSV export pages through all results; concurrent changes during export may change the live result set.
- The newsletter is the original Week 2 local demo; everything concerning catalog/auth/orders/admin uses Supabase. Images retained from Week 2 are remote. No payment processing is implemented.

## 4. QA / demo (complete before submission)

Automated local utility tests and JavaScript syntax checks can be run with:
```
npm test
```
Real browser and Supabase tests require the configured project and two accounts. Follow QA-CHECKLIST.md. A real HTTPS deployment, real network tests, console checks and 4 GitHub merged PRs are not claimed until you actually perform them.

GitHub Pages instructions: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
Supabase RLS: https://supabase.com/docs/guides/database/postgres/row-level-security
Supabase auth state: https://supabase.com/docs/reference/javascript/auth-onauthstatechange
Supabase database RPC: https://supabase.com/docs/guides/database/functions

Keep company rule 1: review the modules and SQL line by line, run the tests, and explain the behavior in your own words before submitting. The code is an assisted implementation, not proof you authored or tested it yourself.
