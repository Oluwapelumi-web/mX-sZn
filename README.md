# mX sZn

A premium fashion storefront for the mX sZn label, built with React and Vite. Shopping requests are prepared for WhatsApp; the site does not take payments or claim an order is confirmed.

## Current capabilities

- Editorial storefront, brand story, men’s, women’s and all-product routes.
- Category filters, responsive product cards, product details, size and quantity controls, and a size-preserving shopping bag.
- WhatsApp order request with item names, sizes, quantities, unit and line prices, subtotal, and a generated order reference.
- Optional Supabase catalogue and private owner area at /owner for products, collections, campaigns and image galleries.
- Demo catalogue is clearly marked and cannot be ordered. Its images, descriptions and prices are placeholders, not confirmed stock or business information.

The GitHub repository currently has only its initial README commit. The working storefront and implementation in this Codespace are local, uncommitted files. No deployment or push has been made.

## Architecture

- Frontend: React 19, React Router, Vite 6, and Lucide icons.
- Catalogue and owner access: Supabase Auth, Postgres and Storage, enabled only after local environment configuration and the migration are applied.
- Authorisation: Postgres Row Level Security allows anonymous visitors to read published products, published collections and active campaigns. Only users assigned the owner role can manage store data. Product and campaign images use a private storage bucket.
- Ordering: WhatsApp deep link to +234 916 238 1834. No payment gateway or order database is included.
- Hosting preparation: netlify.toml contains build, SPA route fallback and basic response headers. The site has not been deployed.

## Project structure

    src/
      admin/AdminPage.jsx       Owner sign-in and management UI
      data/products.js          Demonstration products
      lib/commerce.js           Cart validation, totals and WhatsApp messages
      lib/catalog.js            Demo/live catalogue adapter
      lib/supabase.js           Supabase browser client
      lib/supabaseConfig.js     Environment validation without loading the client
      lib/useCatalog.js         Storefront catalogue state
      App.jsx                   Storefront routes and cart
      styles.css                Storefront and owner dashboard styles
    supabase/migrations/        Database, RLS and private storage setup
    tests/                      Node built-in unit tests

## Run locally

Use the existing npm lockfile and a supported Node.js release:

    npm install
    npm run dev

Vite listens on 0.0.0.0:5173 in this project, which works with Codespaces port forwarding. If the port is already in use, stop that dev server before starting another.

    npm test
    npm run build
    npm run preview

The development server does not publish the site. npm run preview serves the local production build for review.

## Supabase setup

No project URL, key, owner account or credentials are included in this repository. Supabase is not connected until you complete these steps:

1. Create a Supabase project in the owner’s account.
2. Copy .env.example to .env.local. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY from the project’s API settings, then restart Vite. The anon key is intended for browser use; database RLS is the security boundary.
3. Run supabase/migrations/20261212000000_initial_schema.sql in the Supabase SQL editor (or apply it with the Supabase CLI). Review the SQL before applying it to any existing project.
4. In Supabase Auth, invite or create the owner account. Public sign-up is not implemented.
5. In the SQL editor, replace the email below with the exact owner email and run the one-time role assignment:

        insert into public.user_roles (user_id, role)
        select id, 'owner'
        from auth.users
        where email = 'YOUR_OWNER_EMAIL'
        on conflict (user_id) do update set role = 'owner';

   Confirm that exactly one owner row was created. Do not put a password or service-role key in this query, the browser, or Git.
6. Sign in at /owner. The dashboard verifies the owner role before showing management tools. If configuration is missing, the route explains the setup steps instead of showing a fake dashboard.

The migration creates products, product_images, collections, campaigns and user_roles, enables RLS, and creates a private product-images bucket. Only published products and collections and currently active campaigns are readable anonymously. Drafts and management actions require the owner role. Images are limited to JPG, PNG, WebP or AVIF files up to 8 MB in the dashboard.

### Environment variables

Only these browser-safe values are used:

- VITE_SUPABASE_URL
- VITE_SUPABASE_ANON_KEY

Never add a Supabase service-role key or other secret to a VITE_* variable. If you later add server-side functions, store privileged secrets only in the server’s protected environment.

## Manage the store

Open /owner, sign in with the Supabase owner account, and use the dashboard sections:

- Products: create and edit names, URL slugs, categories, gender, price in naira, descriptions, colours, sizes, availability, featured state and publication state. Save a product before uploading its gallery. The dashboard previews draft details and requires confirmation before deletion.
- Collections: create and manage collection names, slugs, audience, descriptions and publication state. Assign products to a collection from the product editor.
- Campaigns: create and schedule announcement content, add an optional HTTPS or local link, activate or deactivate it, and upload an image after saving the campaign.

Publishing a product controls catalogue visibility; the separate availability setting controls whether it can be added to the bag. Review the public preview and confirm the real price, stock, sizes, image rights and description before publishing. Sample content remains unavailable for ordering.

## WhatsApp ordering

When a published product is marked available and a size is selected, it can be added to the bag. The WhatsApp button opens a prefilled request to https://wa.me/2349162381834 with each item, selected size, quantity, price, subtotal and a generated MX- reference. The customer must review and send that message. The team must confirm stock, delivery and any next steps; opening WhatsApp does not complete an order. No customer details or payment information are collected by the site.

## Netlify preparation

No Netlify site has been created or deployed. When the owner approves deployment:

1. Ensure the approved source is committed and pushed to the intended private GitHub repository.
2. Create a Netlify site connected to that repository, with build command npm run build and publish directory dist (already recorded in netlify.toml).
3. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY as Netlify environment variables and trigger a fresh build.
4. Keep access restricted for private owner review using access controls available in the selected Netlify plan. Verify access from a signed-out browser before inviting reviewers.
5. Check SPA routes, image loading, RLS, owner sign-in and WhatsApp links in the deployed preview.
6. Do not attach a public domain or remove access controls until the owner explicitly approves a public launch.

Netlify account features and plan limits may change; confirm the current private-access option in the owner’s account before using it. No deployment, domain purchase, or public launch was performed.

## Known limits

- Supabase must be created and configured by the owner before live catalogue and dashboard data work.
- No migration has been run against a live database; auth and RLS behavior need owner-project verification.
- Real inventory, prices, images, campaign content, brand contact details beyond the supplied WhatsApp number, and availability still need owner confirmation.
- There is no online payment, customer account, order-management system, stock-per-size tracking, email contact, verified Instagram URL, or delivery promise.
- The existing preview uses stock imagery as placeholder editorial assets. Replace it with licensed brand imagery before public launch.
