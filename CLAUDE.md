# Saaga Online – Shop Frontend

React + Vite + TypeScript + TailwindCSS + Framer Motion PWA.
Live site: **shop.saagaonline.com** (AWS Amplify app ID: `d3pnp214jcxu68`, branch: `main`).

---

## Current Status (as of 2026-09-28)

- **Live on production (Amplify job 50, SUCCEED):** all three search bugs below are fixed and verified live — see Known Issues #14 and #15.
  - Job 48: cache-stampede race condition fix (`getAllCached()` in-flight-promise dedup).
  - Job 49: cold-cache prefetch + loading spinner (`HomePage.tsx`, `SearchPage.tsx`).
  - Job 50: dropdown-clipping fix — the actual root cause of "search dropdown hidden/behind" (`SearchPage.tsx` restructured so `v3-header`'s `overflow: hidden` no longer clips the dropdown).
- **Live on staging (`shop-staging.saagaonline.com`, Amplify branch `staging`, job 4, SUCCEED)** — see "Staging Environment" section below for how it's set up. Deployed there, on top of the base staging env wiring, four `CategoryProductsPage.tsx` / `HomePage.tsx` / `ProductCard.tsx` changes requested for staging only (not on `main`/production):
  1. Search bar with live autosuggest dropdown added to `CategoryProductsPage.tsx` (same `searchLocal`-backed pattern as `SearchAutosuggest.tsx`, styled for the light (non-`v3-header`) container it lives in).
  2. "Load More" list + scroll position now both survive a product-detail visit + back navigation: `categoryPageCache` (module-level `Map` in `CategoryProductsPage.tsx`, keyed by `category::subcategory`) caches the loaded products/`lastKey`, and now also the `scrollY` at the moment a product card is tapped (via `goToProduct()`), restored via `pendingScrollRef` + `requestAnimationFrame` once the cached list re-renders. (First version only fixed the list restoring, not the scroll position — that was the actual user-visible complaint: the list was there, but reset to the top, making it look like the "Load More" progress was lost.)
  3. Out-of-stock products show a gray "OUT OF STOCK" badge + grayscale image in `ProductCard.tsx`, and "Unavailable" instead of an add-to-cart control.
  4. `HomePage.tsx` quick actions: "Recent" sorts client-side by real `createdAt` (backend `sort` param is a no-op); "Deals" shows an honest "No deals right now — check back soon!" empty state since 0 of ~1,916 catalog products are actually flagged featured/discounted (a data issue, not fixable from the frontend — confirmed with the user rather than faking data).
  - Deploy sequence used: `npm run build:staging` → zip via the Python script → `create-deployment`/upload/`start-deployment` against `--branch-name staging` (same app ID `d3pnp214jcxu68`). See "Staging Environment" section for the full command block.
- **Not yet committed to git** — all of the above (both production-job-50 work and all staging work) was deployed straight to Amplify via zip upload (per this project's no-webhook workflow); nothing has been committed. Current local branch is `staging`. `git status` currently shows the same set of files modified/untracked as before (`CLAUDE.md`, `package.json`, `src/components/LampHero.tsx`, `src/components/ProductCard.tsx`, `src/components/StripeProvider.tsx`, `src/contexts/AuthContext.tsx`, `src/lib/api.ts`, `src/lib/auth.ts`, `src/pages/AuthPage.tsx`, `src/pages/CategoryProductsPage.tsx`, `src/pages/CheckoutPage.tsx`, `src/pages/HomePage.tsx`, `src/pages/OrderDetailPage.tsx`), plus `.env.staging` (gitignored). Commit only if/when explicitly asked.
- **Outstanding, not yet actioned:** `lambda-env-orders.json` in the repo root contains a live plaintext `STRIPE_SECRET_KEY`. Should be removed/relocated outside the repo — flagged but no instruction yet to act on it.
- Untracked cruft in repo root from past sessions (zip bundles, `failedpay.jpg`, etc.) — not cleaned up, not blocking anything.
- **Resuming after a restart:** nothing needs to be redone — the staging site above is already live with all 4 changes. To keep iterating on staging, stay on git branch `staging` (already checked out) and use the "Deploying to staging" command block below. No pending/unfinished deploy or half-applied change as of this status line.

---

## Development

```bash
npm run dev      # local dev server at http://localhost:8080
npm run build    # production build → dist/
npm run lint     # ESLint
```

---

## Deploying to shop.saagaonline.com

There is **no GitHub webhook** connected. Every deploy is a manual zip upload to AWS Amplify.

### Full deploy sequence

```bash
# 1. Build
npm run build

# 2. Create zip (MUST use Python — see pitfalls below)
python -c "
import zipfile, os, pathlib

dist = pathlib.Path('dist')
zip_path = pathlib.Path('deploy.zip')
zip_path.unlink(missing_ok=True)

with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as zf:
    dirs_added = set()
    for file in sorted(dist.rglob('*')):
        rel = file.relative_to(dist)
        if file.is_dir():
            zf.mkdir(str(rel).replace(os.sep, '/') + '/')
            dirs_added.add(rel)
        else:
            for parent in reversed(rel.parents):
                if parent != pathlib.Path('.') and parent not in dirs_added:
                    zf.mkdir(str(parent).replace(os.sep, '/') + '/')
                    dirs_added.add(parent)
            zf.write(file, str(rel).replace(os.sep, '/'))

print('Created deploy.zip, size:', zip_path.stat().st_size)
"

# 3. Upload (run in PowerShell — captures pre-signed URL cleanly)
$url = (aws amplify create-deployment --app-id d3pnp214jcxu68 --branch-name main --output json | ConvertFrom-Json).zipUploadUrl
Invoke-WebRequest -Uri $url -Method Put -InFile "deploy.zip" -ContentType "application/zip" | Select-Object -ExpandProperty StatusCode
# Expected: 200

# 4. Get the new job ID
aws amplify list-jobs --app-id d3pnp214jcxu68 --branch-name main --max-results 1 --query "jobSummaries[0].{jobId:jobId,status:status}" --output json

# 5. Start the deployment (REQUIRED — upload does NOT auto-start it)
aws amplify start-deployment --app-id d3pnp214jcxu68 --branch-name main --job-id <JOB_ID>

# 6. Poll until done
aws amplify list-jobs --app-id d3pnp214jcxu68 --branch-name main --max-results 1 --query "jobSummaries[0].{jobId:jobId,status:status}" --output json
# Status will go: PENDING → RUNNING → SUCCEED
```

---

## Amplify App Map

| App ID | Domain | Notes |
|---|---|---|
| `d3pnp214jcxu68` | shop.saagaonline.com | **Correct deploy target** |
| `d1qoyvvxtblfnt` | saagaonline.com | Marketing site — do NOT deploy here |
| `d10m42cvky31ue` | (no custom domain) | Old/test app — do NOT deploy here |

---

## Staging Environment

Live at **shop-staging.saagaonline.com** — same Amplify app (`d3pnp214jcxu68`), separate branch `staging`, pointing at the staging backend (`https://oya9cp77oa.execute-api.ap-southeast-1.amazonaws.com/staging`).

- **Git branch:** `staging` (local repo). Code is otherwise identical to `main` — staging is purely a config/env difference, not a code fork.
- **Env file:** `.env.staging` (gitignored, like all `.env.*` — same posture as the hardcoded dev values already committed elsewhere in this repo; nothing in it is a true secret). Holds `VITE_API_URL`, `VITE_API_KEY`, `VITE_COGNITO_USER_POOL_ID`, `VITE_COGNITO_CLIENT_ID`, `VITE_AWS_REGION`, `VITE_STRIPE_PUBLISHABLE_KEY`.
- **Config wiring:** `src/lib/api.ts` (`BASE_URL`, `apiKey`), `src/lib/auth.ts` (`COGNITO_CONFIG`), and `src/components/StripeProvider.tsx` (`STRIPE_PUBLISHABLE_KEY`) all read `import.meta.env.VITE_*` first, falling back to the existing hardcoded dev/prod literal if unset — so building without `--mode staging` behaves exactly as before.
- **Stripe key is a placeholder:** `pk_test_STAGING_PLACEHOLDER`. The staging backend's `STRIPE_SECRET_KEY` is also a dummy placeholder — `/payment/intent` and `/payment/confirm` will fail on staging until real Stripe test-mode keys are wired up on both ends. Expected; not a bug.
- **DNS:** `shop-staging.saagaonline.com` CNAME → `d1ivxw9zonujqr.cloudfront.net` (Route53 zone `Z0817140R5I6R7XJE2XW`), added via `aws amplify update-domain-association` + `aws route53 change-resource-record-sets`. Same CloudFront distribution/cert as prod (Amplify's managed cert already covers the added subdomain — no new ACM validation needed).

### Deploying to staging

```bash
git checkout staging
npm run build:staging     # vite build --mode staging → reads .env.staging

# Zip with the same Python script as the prod deploy sequence, then:
$url = (aws amplify create-deployment --app-id d3pnp214jcxu68 --branch-name staging --output json | ConvertFrom-Json).zipUploadUrl
Invoke-WebRequest -Uri $url -Method Put -InFile "deploy-staging.zip" -ContentType "application/zip" | Select-Object -ExpandProperty StatusCode

aws amplify list-jobs --app-id d3pnp214jcxu68 --branch-name staging --max-results 1 --query "jobSummaries[0].{jobId:jobId,status:status}" --output json
aws amplify start-deployment --app-id d3pnp214jcxu68 --branch-name staging --job-id <JOB_ID>
```

Local dev against staging: `npm run dev:staging`.

---

## Payment Lambdas

Two Lambda functions handle payments. Both use a **zero-dependency** Node.js handler — raw `https` module calls to Stripe's REST API, no `node_modules` at all.

| Lambda | Handler | Purpose |
|---|---|---|
| `saaga-online-api-dev-createPaymentIntent` | `src/handlers/payment.createPaymentIntent` | Create card intent OR create+confirm PayNow intent and return QR URL |
| `saaga-online-api-dev-confirmPayment` | `src/handlers/payment.confirmPayment` | Retrieve payment intent status (used for PayNow polling) |

### Lambda source
Staged at `C:\Users\pc\AppData\Local\Temp\lambda-zero\` — two files, no `node_modules`:
- `src/handlers/payment.js`
- `src/utils/cors.js`

### Deploying the Lambda

```python
# Zip (no node_modules needed — zero deps)
python -c "
import zipfile, os, pathlib
src = pathlib.Path(r'C:\Users\pc\AppData\Local\Temp\lambda-zero')
out = pathlib.Path(r'E:\slumber-cart-pro\lambda-zero.zip')
out.unlink(missing_ok=True)
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as zf:
    for f in src.rglob('*'):
        if f.is_file():
            arc = str(f.relative_to(src)).replace(os.sep, '/')
            zf.write(f, arc)
print('Zip:', out.stat().st_size, 'bytes')
"
```

```powershell
# Deploy both Lambdas
aws lambda update-function-code --function-name saaga-online-api-dev-createPaymentIntent --zip-file fileb://E:\slumber-cart-pro\lambda-zero.zip
aws lambda update-function-code --function-name saaga-online-api-dev-confirmPayment --zip-file fileb://E:\slumber-cart-pro\lambda-zero.zip
```

### Lambda environment variables
`STRIPE_SECRET_KEY` is set directly as a Lambda environment variable (NOT via Secrets Manager — that dependency was removed to eliminate broken transitive deps). Set via:
```powershell
# Write env JSON with Python (no BOM)
python -c "import json; open('C:/Users/pc/AppData/Local/Temp/lambda-env.json','w').write(json.dumps({'Variables':{'STRIPE_SECRET_KEY':'sk_live_...','STRIPE_SECRET_ARN':'...','ORDERS_TABLE':'saaga-online-api-orders-dev',...}}))"
aws lambda update-function-configuration --function-name saaga-online-api-dev-createPaymentIntent --environment file://C:/Users/pc/AppData/Local/Temp/lambda-env.json
```

### Why zero-dependency Lambda
Previous deployments bundled `stripe` npm package (v14) which required `qs` → `side-channel` → 17 more transitive deps. The deployment package was always missing some of them, causing recurring `Runtime.ImportModuleError: Cannot find module 'qs'` / `side-channel` 502 errors. Replaced entirely with direct HTTPS calls to Stripe's REST API.

---

## Payment Flow

### Card payments (Stripe Elements)
1. Lambda creates a PaymentIntent → returns `clientSecret`
2. Frontend `PaymentElement` (Stripe iframe) captures card details — card data never touches our servers
3. `stripe.confirmPayment()` called client-side
4. On success: order created via `/orders` API
- **PCI DSS:** SAQ A — card data handled entirely by Stripe's iframe

### PayNow
1. Lambda creates **and confirms** a PayNow PaymentIntent server-side → returns `qrImageUrl` (from `qr.stripe.com`) and `hostedInstructionsUrl`
2. Frontend renders QR image directly — no iframe, fully saveable
3. Download button opens QR in new tab (long-press mobile / right-click desktop to save) — direct `fetch()` blocked by CORS on `qr.stripe.com`
4. Frontend polls `confirmPayment` Lambda every 3 seconds until `status === 'succeeded'`
5. On success: order created with `paymentMethod: 'paynow'` — **must match exactly**, backend rejects `'stripe'`
- **PCI DSS:** Not in scope — no card data involved
- **Money flow:** Customer bank → Stripe's SGD account → business bank account (payout schedule in Stripe Dashboard)
- **Requires:** PayNow enabled in Stripe Dashboard → Settings → Payment methods

---

## Search

The backend `/products/search?q=` API matches on **category name**, not product name — searching "milk" returned "Milk & Cereals & Nuts" category items (coffee, tea, nuts), never actual milk products.

**Fix:** Backend search is bypassed entirely. `productsApi.searchLocal()` in `api.ts`:
1. Fetches all products via paginated `getAll()` (500/page, up to 20 pages)
2. Caches results in memory for 5 minutes — `getAllCached()` also caches the **in-flight promise** (`_allProductsInflight`), not just the resolved value, so concurrent callers (e.g. debounced autosuggest + explicit search submit) share one fetch instead of each triggering a full paginated re-fetch (see Known Issue #14)
3. Returns name matches first, then brand/description/tag matches
Both `SearchPage.tsx` and `SearchAutosuggest.tsx` use `searchLocal` exclusively. `HomePage.tsx` and `SearchPage.tsx` both call `productsApi.getAllCached()` on mount to prefetch/warm the cache, so the first search of a session doesn't hit a cold multi-second fetch (see Known Issue #15).

---

## Known Issues & Fixes

### 1. Deployed to wrong Amplify app
**Symptom:** Changes appear on a different domain or not at all.
**Fix:** Always verify the app ID is `d3pnp214jcxu68` before deploying. Find the right app via:
```bash
aws amplify list-domain-associations --app-id <ID> --query "domainAssociations[*].domainName"
```

### 2. Upload step does NOT auto-start the job
**Symptom:** Job stays in `PENDING` with `startTime: null` indefinitely.
**Fix:** After uploading the zip, you must explicitly call:
```bash
aws amplify start-deployment --app-id d3pnp214jcxu68 --branch-name main --job-id <JOB_ID>
```

### 3. PowerShell Compress-Archive breaks the deploy
**Symptom:** Assets 404 on the live site; `dist/assets/` subdirectory not found after Amplify extracts the zip.
**Root cause:** PowerShell's `Compress-Archive` does not write explicit directory entries into the zip file. Amplify's extractor needs those entries to recreate the directory structure.
**Fix:** Always create the zip with the Python `zipfile` script above, which explicitly calls `zf.mkdir()` for every directory.

### 4. Pre-signed URL corruption
**Symptom:** Upload returns 403 or signature mismatch error.
**Root cause:** Copying the pre-signed URL through multiple shell commands can corrupt it (shell escaping, truncation).
**Fix:** Capture and use the URL in a single pipeline (as shown in step 3 above) without any intermediate variable copying via Bash.

### 5. Blank page on refresh (PWA stale cache)
**Symptom:** After a new deploy, refreshing the site shows a blank page with 404 console errors for JS/CSS assets.
**Root cause:** The PWA service worker (Workbox) was configured with `navigateFallback: "index.html"`, which served a stale cached `index.html` referencing old asset hashes that no longer existed on the server.
**Fix applied in `vite.config.ts`:**
```ts
workbox: {
  navigateFallback: null,   // was "index.html" — never set this
  cleanupOutdatedCaches: true,
  ...
}
```
**Also added to `index.html`:** inline recovery scripts that reload the page when the service worker takes over, and when a script/link asset fails to load.

### 6. CloudFront caching 404 responses
**Symptom:** New assets return 404 on the custom domain for several minutes after a successful deploy.
**Root cause:** CloudFront caches 404 responses at the edge. New asset filenames (content-hashed by Vite) temporarily get cached 404s.
**Fix:** Wait 1–3 minutes after deploy before testing on the custom domain. Poll with:
```bash
until curl -s -o /dev/null -w "%{http_code}" https://shop.saagaonline.com/assets/<filename>.js | grep -q 200; do sleep 15; done
```

### 7. Subcategory showing only 20 products
**Symptom:** Selecting a subcategory only shows 20 products even though more exist.
**Root cause:** The API has a server-side default `limit=20` when no `limit` param is passed.
**Fix in `CategoryProductsPage.tsx`:**
```ts
params.set('limit', selectedSubcategory ? '500' : '50');
```

### 8. Payment Lambda 502 (`Cannot find module 'qs'` / `side-channel`)
**Symptom:** "Payment setup failed: API Error: 502" on checkout.
**Root cause:** Lambda deployment package had incomplete `node_modules` — `stripe` v14 requires `qs` which requires `side-channel` and 17 more transitive deps, all missing.
**Fix:** Replaced with zero-dependency Lambda (see Payment Lambdas section). If 502 returns, check CloudWatch logs for `saaga-online-api-dev-createPaymentIntent` and redeploy `lambda-zero.zip`.

### 9. PayNow QR code blank/broken
**Symptom:** QR image renders as blank white box.
**Root cause:** `crossOrigin="anonymous"` on the `<img>` tag forces a CORS preflight; `qr.stripe.com` does not send `Access-Control-Allow-Origin` headers, so the browser blocks the image.
**Fix:** Remove `crossOrigin` attribute from the QR `<img>` tag. Download works by opening the URL in a new tab instead of fetching it.

### 10. Payment succeeded but order not created (3DS redirect)
**Symptom:** Card payments requiring 3D Secure redirect to bank auth page; on return, order is never created.
**Root cause:** `stripe.confirmPayment()` with a 3DS card redirects the browser away, losing all React state (address, cart, coupon). The old `return_url` pointed to `/orders` which had no order creation logic.
**Fix:**
- Before calling `stripe.confirmPayment()`, `StripeCardForm.tsx` saves full order data to `localStorage` under key `pending_checkout_order`.
- `return_url` now points to `/payment-return`.
- `PaymentReturnPage.tsx` reads the `payment_intent` from URL params + order data from localStorage, creates the order, then navigates to the order confirmation page.

### 11. createOrder Lambda 502 — `Cannot find module 'uuid'`
**Symptom:** Every order creation returns 502 regardless of payment method.
**Root cause:** `orders.js` had `require('uuid')` at the top level but `uuid` was not bundled. Lambda crashed at cold-start before handling any request.
**Fix:** Replaced `uuidv4()` with Node's built-in `crypto.randomUUID()`. Since `paymentIntentId` is always provided by the frontend, `randomUUID()` is only a fallback anyway.

### 12. createOrder Lambda 502 — `Cannot find module '@smithy/core/retry'`
**Symptom:** Orders still 502 after fix #11.
**Root cause:** `email.js` imported `@aws-sdk/client-secrets-manager` to fetch SMTP credentials from Secrets Manager. That SDK had a missing transitive dep (`@smithy/core/retry`), again crashing Lambda at cold-start. The SMTP secret also didn't exist in Secrets Manager.
**Fix:**
- Rewrote `email.js` to read SMTP credentials from env vars `SMTP_USERNAME` / `SMTP_PASSWORD` directly (no Secrets Manager).
- Made the email `require()` in `orders.js` lazy-loaded inside a try/catch so email failures can never crash order creation.
- Set `SMTP_USERNAME=customercare@saagaonline.com` and `SMTP_PASSWORD` directly on the `createOrder` Lambda env vars.
- **Note:** Email is fire-and-forget (not awaited) — orders succeed even if email fails.

### 13. Order Lambda source location
The order Lambdas (`createOrder`, `getOrders`, `getOrderById`, `cancelOrder`, `updateOrderStatus`) all share one deployment package. To redeploy:
```powershell
# Download current package
$url = (aws lambda get-function --function-name saaga-online-api-dev-createOrder --query "Code.Location" --output text)
Invoke-WebRequest -Uri $url -OutFile "E:\slumber-cart-pro\lambda-orders-src.zip"

# Patch and rezip using Python script, then:
$zip = "fileb://E:\slumber-cart-pro\lambda-orders-fixed.zip"
foreach ($fn in @("createOrder","getOrders","getOrderById","cancelOrder","updateOrderStatus")) {
    aws lambda update-function-code --function-name "saaga-online-api-dev-$fn" --zip-file $zip
}
```

### 14. Search race condition — duplicate catalog fetches on quick search
**Symptom:** Searching quickly (typing fast + hitting Enter/Search before autosuggest resolves) roughly doubled network round-trips — each full paginated catalog fetch (4 pages of 500) ran twice.
**Root cause:** `getAllCached()` in `src/lib/api.ts` only cached the *resolved* array, not the in-flight promise. Two concurrent callers (the debounced autosuggest effect and the explicit search-submit handler) each independently started a full paginated fetch before either resolved.
**Fix:** Added `_allProductsInflight` — a module-level in-flight-promise cache alongside the resolved-value cache, so concurrent callers await the same fetch instead of starting their own. Deployed as Amplify job 48. Verified via CDP network capture (one GET+OPTIONS pair per catalog page, no duplicates) both locally and on production.

### 15. Search suggestions dropdown invisible/clipped ("hidden behind" something)
**Symptom:** Typing in the `/search` page search bar — the autosuggest dropdown never appeared to the user, or appeared to be hidden behind the header.
**Two distinct causes found (both fixed together):**
1. **Cold-cache latency + no loading feedback:** `getAllCached()` needs to sequentially fetch 3–4 pages on a cold cache (first search of a session), taking several seconds, and `SearchPage.tsx` had no loading indicator for the suggestion fetch (unlike `SearchAutosuggest.tsx`, which already had a spinner). Users saw nothing happen and assumed it was broken.
   **Fix:** `HomePage.tsx` and `SearchPage.tsx` now call `productsApi.getAllCached()` on mount to prefetch/warm the cache; `SearchPage.tsx` also got a visible spinner next to the search input while suggestions are loading. Deployed as Amplify job 49.
2. **Real clipping bug (the actual "hidden behind" cause):** `.v3-header` (`src/index.css`) has `overflow: hidden` for its decorative gradient. In `SearchPage.tsx` the dropdown was nested *inside* that same `v3-header` element, so it rendered in the DOM (passed DOM-presence checks) but was visually clipped by the header's own box — invisible even though "working." `SearchAutosuggest.tsx` on the homepage never hit this because it isn't placed inside a `v3-header` box there.
   **Fix in `SearchPage.tsx`:** restructured so `v3-header`'s overflow-hidden box wraps only the search form; the dropdown now lives in the outer (non-clipping) `relative` container (which still wraps both so the existing click-outside handler keeps working), positioned `absolute top-full left-4 right-4`. Deployed as Amplify job 50.
**Lesson:** DOM-presence checks (`document.querySelectorAll('.v3-card').length`) are not sufficient to verify a dropdown/overlay is actually visible — always confirm with an actual screenshot when debugging "invisible" UI, since clipping/stacking bugs pass presence checks but fail visually.

### 16. PayNow keeps breaking again after it was already fixed ⚠️ RECURRING
**Symptom:** PayNow checkout shows "Retry" / no QR — repeatedly, weeks after it was "fixed". Appears (misleadingly) to correlate with frontend Amplify deploys.

**Root cause — the frontend deploy is NOT the cause.** The zero-dependency PayNow `payment.js` only ever existed as a hand-uploaded zip (`lambda-zero.zip`). It was **never written back into the backend source repo** at `E:\mobilesaaga\backend` (service `saaga-online-api`). So any `serverless deploy` of the backend redeploys the whole CloudFormation stack and overwrites both payment Lambdas with the stale `src/handlers/payment.js` from that repo, which:
- has **no PayNow branch at all** → `paymentMethodType: 'paynow'` is ignored, a plain card intent is created, no `qrImageUrl` is returned → frontend shows Retry;
- uses the `stripe` npm package + Secrets Manager (`STRIPE_SECRET_ARN`);
- has a `confirmPayment` that expects a **full order payload and creates an order**, instead of returning `{status, amount, currency}` for polling.

`serverless.yml` `provider.environment` also sets `STRIPE_SECRET_ARN` but **not** `STRIPE_SECRET_KEY`, so a stack deploy resets the env vars too.

**Confirmed instance:** CloudTrail `UpdateFunctionCode` events, user `iamadmin`, userAgent `cloudformation.amazonaws.com`, 2026-09-14T19:09 UTC — every `saaga-online-api-dev-*` function redeployed at once. Code size on the payment Lambdas went 1,887 bytes → 20,967,324 bytes.

**Immediate fix (restores PayNow in ~2 min):**
```powershell
aws lambda update-function-code --function-name saaga-online-api-dev-createPaymentIntent --zip-file fileb://E:\slumber-cart-pro\lambda-zero.zip
aws lambda update-function-code --function-name saaga-online-api-dev-confirmPayment      --zip-file fileb://E:\slumber-cart-pro\lambda-zero.zip
```
Then confirm env still has `STRIPE_SECRET_KEY` + `REGION`, and verify with a direct invoke — a healthy PayNow response contains `qrImageUrl`, and `confirmPayment` returns `{"status":"requires_action",...}`.

**Diagnostic tell:** `CodeSize` on the payment Lambdas. `1887` = correct zero-dep build. ~21 MB = clobbered by a backend stack deploy.

**Update 2026-10-21 — it broke again after the consent deploy (Lambdas redeployed 2026-10-20 18:10 UTC).** The backend repo's `payment.js` had grown (min order, consent, pending checkouts, webhook) but still had **no PayNow branch**, and its `confirmPayment` was the old "confirm + create order" version that answers the QR screen's `{ paymentIntentId }`-only poll with `400 items are required`. Hot-fixed by patching the *current* deployed package (not the old `lambda-zero.zip`, which would drop the new features): PayNow branch in `createPaymentIntent` (create + confirm, returns `qrImageUrl`) and a status-check mode in `confirmPayment` (no `items`/`shippingAddress` → returns `{status, amount, currency}`, 403 if the intent belongs to another user). Patched file: `backend-patches/payment.js`.

**Update 2026-11-14 — it broke a third time (a backend stack deploy on 2026-11-02 17:17 UTC reset both payment Lambdas to the repo version, 29.4 MB).** Fixed by taking the *currently deployed* package, replacing only `src/handlers/payment.js` with `backend-patches/payment.js` (verified: the patch is exactly the deployed file + PayNow branch + status-check mode, nothing else differs), and updating both Lambdas (new CodeSize 26,369,341). Verified with direct invokes: `createPaymentIntent` (`paymentMethodType:'paynow'`, amount 90) returned a `qrImageUrl`; `confirmPayment` with `{paymentIntentId}` returned `{"status":"requires_action",...}`. NOTE: the current backend reads the Stripe key from Secrets Manager (`STRIPE_SECRET_ARN` → `saaga-online-api/stripe-secret-key`), so a missing `STRIPE_SECRET_KEY` env var is expected and NOT a symptom. Backup of the clobbered package: `%TEMP%\pi-check\backup-2026-11-02-clobbered.zip`. A throwaway unpaid $90 PayNow intent (user `healthcheck-claude`) was left in live Stripe from the test; it expires on its own.

**Permanent fix (STILL NOT applied in the backend repo):** copy `backend-patches/payment.js` over `src/handlers/payment.js` in `E:\mobilesaaga\backend`. Until that is done, **PayNow will break again on every backend `serverless deploy`.** Quick check after any backend deploy: `createPaymentIntent` with `paymentMethodType: 'paynow'` must return a `qrImageUrl`.

---

## Building the Android APK

The project uses Capacitor 6 to wrap the web app as an Android app.
App ID: `com.saagaonline.app` · App name: `Saaga Online`

### Full build sequence (PowerShell)

```powershell
# 1. Build web app
npm run build

# 2. Sync web assets to Android project
npx cap sync android

# 3. Build debug APK (use Java 17 — see pitfalls below)
$env:JAVA_HOME = "C:\Program Files\Java\jdk-17"
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
Set-Location android
.\gradlew.bat assembleDebug
```

Output APK: `android/app/build/outputs/apk/debug/app-debug.apk` (~5.4 MB)

Install on any Android device with "Install from unknown sources" enabled.

### APK Known Issues & Fixes

#### 1. Gradle `Failed to create Jar file` for `bcprov-jdk18on-1.79.jar`
**Symptom:** Build fails during configuration with `java.lang.IllegalArgumentException: Unsupported class file major version 65`.
**Root cause:** Gradle 8.2.1 cannot instrument Java 21 class files (`META-INF/versions/21/`) inside `bcprov-jdk18on-1.79.jar`.
**Fix applied in `android/gradle/wrapper/gradle-wrapper.properties`:**
```
distributionUrl=https\://services.gradle.org/distributions/gradle-8.11.1-all.zip
```
Gradle 8.11.1 (already in local wrapper cache) handles Java 21 class files correctly.

#### 2. `@capacitor/app` version mismatch requiring Java 21
**Symptom:** `error: invalid source release: 21` during `compileDebugJavaWithJavac`.
**Root cause:** `@capacitor/app@8.x` requires Java 21 but the rest of the stack (core/cli/android) is Capacitor 6 (Java 17).
**Fix:** Downgrade to the matching major version:
```bash
npm install @capacitor/app@6
npx cap sync android
```
Current version locked at `@capacitor/app@^6.0.3`.

#### 3. Stale Gradle daemon lock files
**Symptom:** Build fails immediately with `Failed to create Jar file` even after clearing the cache.
**Root cause:** A `.lock.lock` file left by a crashed Gradle process blocks jar creation.
**Fix:**
```powershell
.\gradlew.bat --stop   # stop all daemons
Get-ChildItem "C:\Users\pc\.gradle\caches\jars-9" -Recurse -Filter "*.lock.lock" | Remove-Item -Force
```

#### 4. Use Java 17, not Java 18
**Symptom:** Various build errors with Java 18.
**Root cause:** Java 18 has compatibility issues with Gradle and Android build tools.
**Fix:** Always set `JAVA_HOME` to the Java 17 installation before running Gradle:
```powershell
$env:JAVA_HOME = "C:\Program Files\Java\jdk-17"
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
```

---

## Publishing to Google Play Store

### Release signing
A release keystore was generated 2026-07-12 for `com.saagaonline.app`. It is **not** in git (gitignored) — losing it permanently blocks future app updates on Play Store.

| What | Where |
|---|---|
| Keystore | `E:\slumber-cart-pro\android\keystore\saaga-release.keystore` |
| Alias | `saaga-release` (PKCS12 — store password = key password) |
| Config | `E:\slumber-cart-pro\android\keystore.properties` (gitignored, holds passwords in plaintext) |
| Signing wiring | `android/app/build.gradle` → `signingConfigs.release`, reads `keystore.properties` |
| Exported public cert (PEM) | `E:\slumber-cart-pro\android\keystore\upload_certificate.pem` |
| **Backup** (private S3, versioned, AES256, no public access) | bucket `saaga-secrets-backup-196766918470` (ap-southeast-1), prefix `android-signing/` — contains keystore, properties, cert, and a README with the password |

If the local keystore is ever missing, restore it from that S3 location — never generate a new one for this app; a new keystore breaks the ability to publish updates.

### Build commands
```powershell
$env:JAVA_HOME = "C:\Program Files\Java\jdk-17"
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
npm run build
npx cap sync android
Set-Location android
.\gradlew.bat bundleRelease   # → app/build/outputs/bundle/release/app-release.aab (upload this to Play Console)
.\gradlew.bat assembleRelease # → app/build/outputs/apk/release/app-release.apk (signed APK, e.g. for key-ownership verification flows)
```
**Gotcha:** if `keystore.properties` is ever rewritten by a script/editor that adds a UTF-8 BOM, Gradle fails with `path may not be null or empty string` because the BOM corrupts the first property key. Always verify with `cat -A keystore.properties` — no `M-oM-;M-?` prefix — after rewriting it.

### Privacy policy
Required by Play Console App content. Live at **https://shop.saagaonline.com/privacy** (`src/pages/PrivacyPolicyPage.tsx`, route added in `src/App.tsx`). Deployed via the normal Amplify deploy sequence above.

### Google's two separate developer-identity systems (source of major confusion — read this first)
Google currently has **two distinct systems** that are easy to conflate:
1. **Android Developer Console** (`android.google.com/developerconsole`) — identity/installability verification only (ties to a Sept 2026 requirement that apps be installable on certified devices only if developer-verified in select regions). Registering here: claim a package name, submit the public key SHA-256 fingerprint, sign a verification APK containing `android/app/src/main/assets/adi-registration.properties` (a Google-issued token) and upload it. Has its own ~$25 (₹2,199) one-time fee. No app-publishing capability lives here — no sidebar/navigation beyond the package list.
2. **Play Console** (`play.google.com/console`) — the actual app-publishing product (store listing, releases, tracks). Separate ~$25 fee, separate signup.

**These can end up as two different Google "developer IDs" even for the same person/organization**, which is exactly what happened on this project:
- Play Console developer ID `5043597217823570968` — empty, no apps
- Android Developer Console developer ID `1183799506305649942` — holds the verified `com.saagaonline.app` package registration

Trying to create the app under the Play Console ID then fails with **"This package name is already in use"**, because the package is claimed under the *other* developer ID. There is no self-service fix — this requires Google support to link/merge the two developer IDs or migrate the package registration. If this recurs (e.g. for a future app), do the Android Developer Console verification and Play Console app creation under **the exact same sign-in session** and double check both consoles report the same developer ID before investing further time, rather than treating them as guaranteed-linked.

### Play Store submission status
As of 2026-07-25: signed AAB and verification APK are built and ready (see paths above), package name registered/verified, privacy policy live, payments profile verified (Organization: VANNIA FOOD EXPORTS INDIA PRIVATE LIMITED, India). Submission is blocked pending Google support resolving the two-developer-ID conflict above. Once resolved: Play Console → Testing → Internal testing → Create new release → upload `app-release.aab`, then proceed to store listing (icon, screenshots, descriptions still needed) and App content declarations (data safety, content rating, ads=none).

---

## Key Files

| File | Purpose |
|---|---|
| `src/pages/HomePage.tsx` | Landing page with hero banners |
| `src/pages/CategoryProductsPage.tsx` | Category/subcategory product listing |
| `src/pages/CartPage.tsx` | Cart with $2 minimum order enforcement |
| `src/pages/CheckoutPage.tsx` | 3-step checkout: Address (tap to select) → Payment method → Review + pay |
| `src/pages/PaymentReturnPage.tsx` | Handles post-3DS Stripe redirect — completes order from localStorage |
| `src/pages/SearchPage.tsx` | Search using client-side `searchLocal()` — backend search bypassed |
| `src/pages/PrivacyPolicyPage.tsx` | Privacy policy at `/privacy` — required for Play Store submission |
| `src/components/StripeCardForm.tsx` | Stripe `PaymentElement` wrapper for card payments |
| `src/components/PayNowQRDisplay.tsx` | PayNow QR display with countdown, polling, and download |
| `src/components/StripeProvider.tsx` | Wraps children with Stripe `Elements` context |
| `src/components/SearchAutosuggest.tsx` | Homepage search bar with autosuggest (uses `searchLocal`) |
| `src/lib/api.ts` | API client — includes `productsApi.searchLocal()` and `getAllCached()` |
| `src/assets/mg.png` | Madurai Ghee banner image |
| `vite.config.ts` | Vite + PWA config (workbox settings critical) |
| `index.html` | Entry HTML with SW recovery scripts |
| `capacitor.config.ts` | Capacitor config (appId, appName, webDir, plugins) |
| `android/` | Android project generated by Capacitor |
| `android/gradle/wrapper/gradle-wrapper.properties` | Gradle version — must stay at 8.11.1+ |
| `android/keystore/saaga-release.keystore` | Release signing keystore (gitignored) — see Publishing section; backed up to S3 `saaga-secrets-backup-196766918470` |
| `android/keystore.properties` | Keystore passwords/alias (gitignored) — read by `android/app/build.gradle` signingConfigs |
| `C:\Users\pc\AppData\Local\Temp\lambda-zero\` | Payment Lambda source (zero deps) — edit here then redeploy |
| `E:\slumber-cart-pro\lambda-orders-fixed.zip` | Latest order Lambda bundle — patched uuid + email fixes |

---

## Business Rules

- **Minimum order:** $2 (constant `MIN_ORDER_AMOUNT` in `CartPage.tsx`)
- **Free delivery** on all orders
- **API base URL:** `https://cfrgxy85j4.execute-api.ap-southeast-1.amazonaws.com/dev`
- **Stripe publishable key:** `pk_live_51TF64Z0ly1TnVyUmL4MfCMlBEZSMc2E4dNxzIBMt5CQz1PO1nJBejOjyJ8aghPSDi7v4Z2X62JE7rWW76rgLE9yO00QZFwYNb5`
- **Stripe secret key:** stored in Lambda env var `STRIPE_SECRET_KEY` (live key)
- **PayNow:** must be enabled in Stripe Dashboard → Settings → Payment methods
- **Stripe payouts:** go to the bank account linked in Stripe Dashboard → Settings → Bank accounts
- **SMTP credentials:** `SMTP_USERNAME=customercare@saagaonline.com`, `SMTP_PASSWORD` set directly on `saaga-online-api-dev-createOrder` Lambda env vars (not Secrets Manager — secret doesn't exist)
- **Order Lambda bundle:** latest fixed zip at `E:\slumber-cart-pro\lambda-orders-fixed.zip` — includes `uuid` → `crypto.randomUUID()` fix and rewritten `email.js`
