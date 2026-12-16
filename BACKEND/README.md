# Huyco Travel API

Express and MongoDB API for the Huyco Travel booking demo.

## Run locally

1. Copy `.env.example` to `.env` and set `MONGODB_URI`.
2. Run `npm install` once, then `npm start`.
3. The API listens on port `4000` by default.

## Routes

- `GET /api/health`
- `GET /api/flights?fromCode=HAN&toCode=SGN`, `GET /api/flights/:id`
- `POST /api/flights`, `PUT /api/flights/:id`, `DELETE /api/flights/:id` (admin authentication required)
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`
- `POST /api/account/avatar` (authentication required; uploads the signed-in user's avatar)
- `POST /api/bookings`, `GET /api/bookings`, `GET /api/bookings/:bookingId`, `PUT /api/bookings/:bookingId`, `DELETE /api/bookings/:bookingId` (authentication required; changes are limited to the booking owner)
- `GET /api/admin/bookings`, `PATCH /api/admin/bookings/:bookingId/status` (admin authentication required; approve pending demo bookings, cancel them, or restore cancelled bookings to pending)
- `GET /api/tours`, `GET /api/tours/:id`
- `POST /api/tour-bookings`, `GET /api/tour-bookings`, `GET /api/tour-bookings/:bookingId` (authentication required; tour requests are saved to the customer's account and start pending approval)
- `GET /api/admin/tour-bookings`, `PATCH /api/admin/tour-bookings/:bookingId/status` (admin authentication required)
- `POST /api/tours`, `PUT /api/tours/:id`, `DELETE /api/tours/:id` (admin authentication required)
- `GET /api/catalog-items?type=hotel` (public, active entries only; supports destination entries with airport codes)
- `GET /api/admin/catalog-items`, `POST /api/admin/catalog-items`, `PUT /api/admin/catalog-items/:id`, `DELETE /api/admin/catalog-items/:id` (admin authentication required)

## Grant tour admin access

1. Create a normal account from the app's **Tài khoản** tab.
2. From this folder, run `npm run admin:grant` and enter that account's email.
3. Sign out and sign back in in the app. The account will then show **Quản lý tour**.

Only accounts granted the `admin` role can add, edit, or delete flights, tours, and catalogue content. Catalogue content includes hotels, activities, transport options, offers, banners, and destinations with airport codes. The command updates the existing account in MongoDB; it does not create or change a password.

Run `npm run seed:catalog` to insert the app's initial service, offer, banner, and destination content. The seed is idempotent and does not overwrite items that already exist.

The flight and tour catalogues and booking amounts are demo data. New account bookings wait for admin approval, but approval does not reserve seats with an airline or tour operator; payment details are never collected or charged.
