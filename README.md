# Rivano Realty

Rivano Realty provides property discovery, seller submissions, site visit
requests and reviews, with separate admin, broker and vendor workspaces.

## Run locally

Use Node.js 24 and install dependencies with `npm ci`. Copy `.env.example` to `.env`, set a private admin email, a
password of at least 10 characters, and a random session secret of at least 32
characters. Generate a secret with `openssl rand -hex 32`. Run:

```sh
node --env-file=.env local-server.js
npm test
```

Open `http://127.0.0.1:3000`. `npm start` also runs the public site and uses
variables already exported in the shell. The first successful admin login
creates the admin account. Remove the bootstrap password from configuration
afterward. Keep the session secret stable across deployments. Changing it
invalidates all current sessions. Set `RIVANO_SHOW_SAMPLE_LISTINGS=true` to show
labelled samples when there are no published listings.

## Use the workspaces

- **Admin** signs in at `/admin/login`. Approve partner accounts, assign leads,
  confirm proposed site visits, track commissions and export leads. Seller
  leads can become property drafts. Add area and a description before publishing
  seller drafts. Use Properties to review, feature, publish or archive listings
  and Reviews to moderate testimonials. Use Content to update homepage copy,
  contact information, WhatsApp and the About page.
- **Partners** apply at `/partner/register` and sign in at `/partner/login`.
  New vendors can sign in immediately and open **My Properties** to manage
  listings, media, buyer enquiries and visit activity. Approved brokers see **My Leads** to manage
  assigned leads, follow-ups, visits and commissions. Partners with both roles
  see both tabs under the same account. Customer contact details stay with
  authorized Rivano staff and assigned brokers.
- **Public** visitors can filter and sort listings, view category pages, send a
  property enquiry, request a visit, submit a property or share a review.
  Requested visits require staff confirmation.

Pending partners can sign in to update their own profile and upload verification
documents. In **Admin → Vendors**, an administrator can filter accounts,
review documents and previously pending applications, and suspend or restore
vendor portal access. Changing a vendor’s access leaves published listings
available to guests. Listing publication is managed separately under
**Admin → Properties**. Active
brokers can claim opportunities that the administrator puts in the lead pool.
Set a city or neighbourhood and category in the lead editor to open an
unassigned new lead to the pool. Use the vendor listing feedback field and
Corrections requested status to return a submission for changes.

## Manage the public website

Admin → Content controls the homepage without code changes:

- hero headline, introduction, photograph, region labels and logo
- section visibility and order (statistics, search, services, featured and
  latest listings, advantage, locations, videos, reviews, resources,
  consultation)
- business statistics; each one is hidden, automatic (from listings) or set to an
  approved value. Values that are hidden or zero are not shown
- services; only enable the ones Rivano Realty provides
- service locations (`Name | image | description`, one per line)
- phone, WhatsApp, email, address, social links and approved videos
- extra official links, footer text, registration disclosures, privacy policy
  and terms

With Drive configured, Admin → Content also uploads website images to Drive.
They are served from `/asset/<id>`. Admin → Activity lists administrator changes.
Listings accept a structured location (district, taluka, village), a numeric
area and unit, and category-specific details such as irrigation, BHK or land
use. These fields drive search filters, the rate per acre or square foot, and the
detail page. Public forms use a honeypot field and a per-instance rate limit.
Add a platform firewall rule for a global limit.

## Email notifications

With `RESEND_API_KEY` set, staff receive an email for each new enquiry, site
visit request, seller submission, consultation, review and partner application.
Set `RIVANO_NOTIFY_EMAIL` to one or more comma-separated recipients. Without it,
email goes to the public contact email from Admin → Content, then to
`RIVANO_ADMIN_EMAIL`. Set `RIVANO_MAIL_FROM`, e.g. `Rivano Realty <partners@rivanorealty.in>`,
after verifying the domain in Resend. Until then Resend only delivers from
`onboarding@resend.dev` to the Resend account owner's address. Failed emails are
logged and never block a submission.

When an administrator approves a vendor, Rivano sends the vendor an approval
email with the Partner Login link. Vendor emails require both `RESEND_API_KEY`
and a verified `RIVANO_MAIL_FROM` in Vercel. The admin workspace reports whether
sending succeeded. Approval remains saved if email delivery fails.

## AI chat assistant

The website chat answers questions about buying, selling, home loans, EMI,
documents, stamp duty and the published listings, in the visitor's chosen
language. Replies come from an OpenAI-compatible API called from the server, so
the key is never sent to browsers. Set one of these in Vercel and redeploy:

- `XAI_API_KEY`: xAI Grok (api.x.ai). Default model `grok-3-mini`.
- `GROQ_API_KEY`: Groq (api.groq.com, free tier). Default model
  `openai/gpt-oss-120b`, falling back to `openai/gpt-oss-20b`.

`CHAT_MODEL` overrides the model. Without a key, or if the provider fails, the
chat falls back to its built-in answers. Each visitor can send 20 messages
every 10 minutes per server instance.

## Deploy on Vercel

Use the repository root, the Other preset and Node.js 24.x. Apply the SQL
migrations in order in a Supabase project. Enter the admin, session and Supabase
variables from `.env.example` in Vercel's server-side environment settings.
Set `SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_URL` to the Supabase project URL.
`SUPABASE_SERVICE_ROLE_KEY` accepts the project's server-only secret API key
or legacy service-role key. The publishable key cannot access the private
operations table. Rivano's HTTP-only portal sessions are handled by its Node
server.
Set `RIVANO_PUBLIC_URL` to the HTTPS origin without a trailing slash to enable
`/sitemap.xml`. Deploy to a preview and check all four workflows before
promoting. Where Vercel deploys directly from `main`, disable automatic production
promotion during acceptance testing. Confirm current hosting commercial-use
terms, plan costs and quotas before using the site commercially.

For Drive uploads, enable the Drive API and give a Google service account
permission to create files in a folder on a Shared Drive. Set
`GOOGLE_DRIVE_FOLDER_ID` and the server-only
`GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON` to the folder ID and service account
credentials. Keep the folder private. Uploaded JPEG, PNG and WebP images are
served through the app only while the listing is published. PDFs are available
only through authorized property workspaces. The current upload limit is 3 MB
and 20 attachments per property. Verify a real upload and download on staging.

### Cloudinary photos

Set the server-only `CLOUDINARY_URL` in Vercel and redeploy to enable Cloudinary
for JPEG, PNG and WebP uploads. Rivano prefers Cloudinary when configured and
keeps the existing approval checks for listing and review photos. Google Drive
continues to serve existing Drive files and remains required for private PDFs
and account verification documents. Video walkthrough and drone video fields
accept public HTTPS links. The existing 3 MB upload limit applies to photo
uploads through Rivano.

## Data and backups

```mermaid
flowchart LR
  Browser --> App[Node request handler]
  App --> SQLite[Local SQLite]
  App --> Supabase[Hosted Supabase PostgreSQL]
  App --> Drive[Private Google Shared Drive]
```

SQLite and Supabase store accounts, listings, leads, reviews, view counters and
settings in versioned records. Existing rows in the initial requests table
are imported as leads. Account credentials are salted scrypt hashes. Role
checks run on the server, and Supabase public roles have no access to the
operations table.

For a local backup, stop the process and securely copy `data/rivano.sqlite`.
To restore it, stop the process, keep a copy of the current database, replace it
with the backup and restart. For hosted recovery, back up Supabase and the
Drive folder separately. Restore into staging first and verify listing
attachments and private role access before changing production settings. CSV
exports and database backups contain private contact data.

Partner approval currently includes manual identity verification. Before
collecting live customer information, configure platform rate limits for
authentication and public writes, exercise provider-backed workflows, and
confirm the organisation's privacy, retention, backup and account recovery
procedures.
