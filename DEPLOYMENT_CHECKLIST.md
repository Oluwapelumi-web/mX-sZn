# mX sZn deployment checklist

## Before any private preview

- [ ] Owner has reviewed the local source and decided how to handle the currently untracked files on main.
- [ ] No .env.local, credentials, service-role keys, or private owner data are staged or committed.
- [ ] Real products, prices, sizes, availability, descriptions and image rights are confirmed; demo items remain unpublished.
- [ ] Supabase migration has been reviewed and applied to the intended project.
- [ ] First owner account is created in Supabase Auth and assigned the owner role.
- [ ] Anonymous access can read only published products/collections and active campaigns.
- [ ] Draft records and owner writes are denied to anonymous and non-owner accounts.
- [ ] Private image bucket reads work only for published product or active campaign files; owner uploads and deletes work.
- [ ] /owner rejects signed-out and non-owner accounts.
- [ ] Product CRUD, image upload/removal, availability, publication, collection assignment and campaign scheduling work.
- [ ] WhatsApp message content is correct; message remains an unsubmitted request and no payment is collected.
- [ ] npm test and npm run build pass.
- [ ] Storefront routes, keyboard access, mobile/tablet/desktop layouts, browser console, network requests and image fallbacks are checked.
- [ ] Netlify environment values are set without privileged secrets and a restricted private preview is confirmed from a signed-out browser.

## Before public launch

- [ ] Owner explicitly approves public launch.
- [ ] All product, price, availability, campaign, brand contact and delivery details are verified.
- [ ] Demo and placeholder imagery/content have been replaced.
- [ ] Domain and Netlify privacy/access settings are reviewed by the owner.
- [ ] Public RLS and Storage access are retested from an anonymous session.
- [ ] WhatsApp order recipient and message are confirmed with the owner.
- [ ] No payment gateway is enabled unless separately requested and designed.
- [ ] Final production build is reviewed; rollback and monitoring plans are ready.

No deployment or public launch has been performed by this project work.
