# Project status — mX sZn

Updated: 12 December 2026

## Readiness audit

- Audited the live Codespaces preview at port 5174 from /workspaces/mX-sZn. The forwarded Vite process was serving this repository.
- Port 5173 was not an active forwarded preview or running dev server. Its old browser tab failed to load, so there are not two live previews whose source can be compared; the stale 5173 page is not evidence of a second source tree.
- On a fresh 5174 load, the browser console showed no application errors or warnings. It showed only the informational React DevTools notice. The stale 5173 page had repeated Vite WebSocket connection errors, which were absent from the current preview.
- The 5174 network capture recorded 28 requests, about 379 kB transferred and about 4.2 MB of resources. Reviewed rows returned 200, 304 (cached), or 101 (Vite HMR WebSocket); no failed request was observed in the capture.
- Checked the home page, men, women, and all collections, story page, valid and invalid product pages, unknown route, and the unconfigured owner route. Men’s HOODIES filter reduced four products to one; women’s TOPS filter reduced four to two; ALL restored the full collections.
- On a product page, selected size S, increased quantity from one to two, and opened and closed the empty bag. The product correctly showed its demo notice and disabled ordering. No order was placed.
- WhatsApp draft generation is covered by the commerce tests for item, selected size, quantity, prices, disclaimer, URL encoding, and malformed destinations. The draft was not sent or opened as an external conversation.
- Story and product imagery loaded in the reviewed pages; no broken image was observed.
- The unauthenticated /owner page showed only the Supabase setup screen and a return-to-storefront link. Source review confirmed the dashboard is rendered only after an authenticated session is assigned the owner role; non-owner/error paths deny access. The migration’s owner policies and public-read restrictions were reviewed. A live Supabase sign-in and RLS exercise remains unavailable because no project credentials are configured.
- No storefront code defect was found during this audit, so no application source fix was needed.

## Build and tests

- npm test: 7 passed, 0 failed, including WhatsApp order-message behavior.
- npm run build: passed; Vite transformed 1,642 modules and emitted no oversized-chunk warning. Main JS: 294.84 kB (93.08 kB gzip); Supabase chunk: 232.30 kB (60.68 kB gzip).

## Git review and preservation

- Branch: main. There are 22 pending changes. README.md is the only tracked file and its diff was reviewed; the app source, project setup, tests, migration, and this status file are untracked.
- No files were staged, committed, pushed, reset, or deleted during this audit. The visible project files remained present.
- The earlier note claiming a baseline backup at /tmp/mx-szn-baseline was incorrect: that path was checked and does not exist. Since most project files are untracked, the initial untracked-file state cannot be compared against a backup; this audit confirms no work was removed by the audit actions, but cannot independently prove what existed before the earlier implementation work.
- A temporary unsaved edit to .gitignore during editor navigation was undone; its contents were verified restored.

## Remaining readiness limits

- Supabase is not configured, so database-backed owner sign-in, live RLS, and image storage still need validation against the actual project before integration is considered ready.
- Product details, prices, stock status, and imagery are demonstration content and need owner confirmation and licensed production assets.
- There is no payment processing or persistent order management. WhatsApp creates a customer-reviewed draft only.
- No deployment, publication, commit, push, or payment functionality was introduced or performed.
