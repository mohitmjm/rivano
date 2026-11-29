# Rivano Realty

A basic real estate web app with sample listings for the Indian market. Browse by
location, category and budget, view listing details, send an enquiry or submit
a property for follow-up.

## Run locally

Use Node.js 24 or later. From this directory, run `npm start` and open
`http://127.0.0.1:3000`. There are no dependencies to install. Set `PORT` or
`HOST` to override the default listener.

Forms save to `data/rivano.sqlite` in the `requests` table. The database is
ignored by Git because it contains contact details. Seller submissions are
stored privately and do not become public listings. Public listings are
illustrative and defined in `listings.js`.

This version is intended for local evaluation. Admin and partner accounts,
email notifications, WhatsApp and Google Drive are outside this version.

## Deploy on Vercel

Use the repository root with the Other framework preset and Node.js 24.x.
The Vercel function renders public pages and serves the site with static assets
from `public/`.

To enable forms, run the SQL in
`supabase/migrations/202611290001_create_requests.sql` in a Supabase project.
Set `SUPABASE_URL` to the project HTTPS URL and `SUPABASE_SERVICE_ROLE_KEY`
to a server-side service-role key in Vercel, then redeploy. View received
submissions in the Supabase dashboard. Until storage is configured, the
site remains browsable and submissions show an unavailable message.
