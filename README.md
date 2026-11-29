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
email notifications, WhatsApp, Google Drive and deployment are outside this
version.
