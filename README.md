# RideNest

RideNest is a full-stack car and bike rental platform for discovering approved vehicles, checking date availability, creating bookings, and completing Stripe sandbox payments.

The platform serves three primary roles:

- **Customer:** browse and book vehicles and track personal bookings and payments.
- **Owner:** list and manage vehicles and handle bookings for owned vehicles.
- **Admin:** manage users and vehicles, monitor bookings and payments, and view platform statistics.

Users with the `blocked` role lose access to protected APIs; it is a restricted account state rather than a separate dashboard role.

## Live Links

| Resource | URL |
|---|---|
| Live Frontend | https://rent-car-client-steel.vercel.app |
| Live Backend | [ADD_LIVE_BACKEND_URL] |
| Client Repository | https://github.com/kartikDas074/Rent_Car_client.git |
| Server Repository | https://github.com/kartikDas074/Rent_Car_Server.git |

## Test Accounts

These fields are intentionally left as placeholders because dedicated evaluation credentials are not available in the codebase.

| Role | Email | Password |

| Admin | admin@gmail.com | 12345678 |


Do not use production credentials or secrets in a README or test account table.

## Key Features

### Customer

- Email/password sign-up and sign-in.
- Google OAuth sign-in.
- Browse approved cars and bikes with server-side search, filtering, sorting, and pagination.
- View vehicle details, specifications, price, location, and availability.
- Check selected rental dates before creating a booking.
- Create a booking and complete a Stripe Checkout payment in sandbox mode.
- View booking history, booking details, payment status, and booking status.
- Use a personal customer dashboard with booking and spending statistics.

### Owner

- View an owner dashboard with vehicle, booking, and earnings statistics.
- Add vehicles with up to eight Cloudinary-hosted image URLs.
- View only vehicles owned by the authenticated owner.
- Edit or delete vehicles through owner-protected APIs.
- Prevent vehicle deletion while active or unresolved bookings exist.
- View and manage owner bookings.
- Confirm or reject paid bookings and mark confirmed bookings as completed.
- View payment, refund, and booking information.

### Admin

- View platform statistics for users, vehicles, bookings, and payments.
- List and search users.
- Change a user's role between `customer`, `owner`, and `admin`.
- Block and unblock users.
- Monitor and manage vehicle records.
- Monitor bookings and their status transitions.
- View payment transactions and payment details.
- Retry failed refunds for eligible rejected bookings.

## Technology Stack

### Frontend

- Next.js 16
- React 19
- JavaScript
- Tailwind CSS 4
- Better Auth React client
- Zod
- React Hook Form
- Lucide React

### Backend

- Node.js 20+
- Express 5
- MongoDB Native Driver
- Better Auth
- JWT with JWKS verification through `jose-cjs`
- Zod
- Helmet
- CORS
- Stripe Node SDK

### Third-Party Services

- MongoDB Atlas
- Google OAuth
- Stripe Checkout and Stripe Webhooks (sandbox mode)
- Cloudinary unsigned image uploads

## Authentication and Authorization

The Next.js application hosts Better Auth under `/api/auth/*`. Better Auth is configured with email/password authentication, Google OAuth, MongoDB persistence, a JWT plugin, and a seven-day JWT session cookie cache.

Role selection is limited during account creation: OAuth and submitted roles can become `customer` or `owner`; all other role values default to `customer`.

```text
Client
  ↓
Email/Password or Google Authentication
  ↓
Better Auth
  ↓
JWT Issuance
  ↓
Authorization: Bearer <JWT>
  ↓
Express Authentication Middleware
  ↓
Signature, Issuer, Audience, and Subject Validation
  ↓
MongoDB User Lookup
  ↓
Blocked-User and Role Checks
  ↓
Protected API
```

The Express server:

1. Reads the Bearer token.
2. Verifies its signature using the Better Auth JWKS endpoint.
3. Checks issuer and audience values.
4. Uses the JWT subject as a MongoDB `user._id`.
5. Adds the database-backed user, role, name, email, and image to `req.user`.
6. Rejects `blocked` users and applies `requireRole(...)` for role-protected routes.

Owner and admin operations use ownership checks where applicable. Owners may update or delete only vehicles whose `ownerId` matches their user ID, and owners may manage only bookings associated with their vehicles. Customers may only create their own bookings and retrieve or reconcile their own booking records.

## Token Storage and Security

RideNest uses Better Auth session management on the Next.js server and `authClient.token()` to obtain a JWT for protected Express API calls. The project does not read from or write to `localStorage` or `sessionStorage` for authentication tokens. Better Auth session cookies and its JWT cookie-cache configuration are handled by the Better Auth implementation.

The frontend calls `authClient.token()` when it needs a token, then sends it in `Authorization: Bearer <token>` headers through the shared API helpers. Public API calls do not require a token.

This approach keeps session handling with Better Auth while still providing a signed JWT for the separate Express backend. Better Auth cookie and session behavior should be treated according to the hosting platform's cookie/security settings; this README does not assume that every cookie is HttpOnly unless Better Auth confirms it.

- `NEXT_PUBLIC_API_URL` tells the browser where the Express API is hosted.
- `NEXT_PUBLIC_BETTER_AUTH_URL` tells the browser where Better Auth is hosted.
- `NEXT_PUBLIC_CLOUD_NAME` and `NEXT_PUBLIC_UPLOAD_PRESET` are public Cloudinary upload settings.
- Database credentials, Better Auth secrets, Google OAuth secrets, Stripe secret keys, and Stripe webhook secrets remain server environment variables.
- HTTPS is required for deployed authentication and Stripe flows.
- Express verifies JWT signatures against Better Auth JWKS and also performs database-backed user and role checks.

Browser-exposed Cloudinary settings do not provide account credentials or management access. A trade-off is that browser-visible configuration and Bearer token handling require HTTPS and correct CORS/origin restrictions; JWT or session tokens must not be logged or exposed in application responses.

## Booking and Payment Flow

1. A customer browses `/explore` or the available vehicles on the home page.
2. The customer opens a vehicle details page.
3. The frontend validates the selected start and end dates.
4. The backend checks date overlap and calculates the rental price.
5. The backend creates a `pending_payment` booking with an unpaid status and a 30-minute hold.
6. The customer requests a Stripe Checkout Session.
7. Stripe redirects to a hosted checkout screen using the Stripe sandbox account.
8. Stripe webhook events verify and update the booking and payment records.
9. Successful payment reconciliation changes the booking to the owner-approval stage.
10. The customer and owner can view the relevant booking and payment information.

The availability check and booking transaction both reject overlapping active records. The overlapping states are `confirmed`, `pending_owner_approval`, and a non-expired `pending_payment` hold. The booking transaction also locks the vehicle document and rechecks overlap inside a MongoDB transaction. This prevents ordinary concurrent overlap in the implemented flow, but the guarantee depends on MongoDB transaction support and does not by itself replace database constraints or an application-wide distributed lock.

### Booking Statuses

- `pending_payment`
- `pending_owner_approval`
- `confirmed`
- `rejected`
- `expired`
- `completed`

Typical progression is:

```text
pending_payment -> pending_owner_approval -> confirmed -> completed
                   \-> rejected
pending_payment -> expired
```

Paid bookings rejected by an owner or administrator are handled through refund records rather than silently changing payment status.

### Payment Statuses

- `unpaid`
- `paid`
- `failed`
- `refunded`
- `partially_refunded`

The implemented refund flow also records refund status values such as `pending`, `succeeded`, and `failed` inside the booking's `refund` object.

## API Overview

All application APIs are mounted under `/api/v1` unless noted.

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/api/auth/sign-in/email` | Better Auth email/password sign-in | Public |
| POST | `/api/auth/sign-up/email` | Better Auth email/password sign-up | Public |
| POST | `/api/auth/sign-in/social` | Better Auth Google OAuth sign-in | Public |
| GET | `/api/v1/vehicles` | Search and filter approved vehicles | Public |
| GET | `/api/v1/vehicles/:id` | Get vehicle details | Bearer token; additional fields for owner/admin |
| GET | `/api/v1/vehicles/:id/availability` | Check dates and calculate rental price | Public |
| POST | `/api/v1/vehicles` | Create a vehicle | Owner |
| PATCH | `/api/v1/vehicles/:id` | Update an owned vehicle | Owner; admin allowed |
| DELETE | `/api/v1/vehicles/:id` | Delete an eligible vehicle | Owner; admin allowed |
| GET | `/api/v1/vehicles/my-vehicles` | List the owner's or admin's vehicles | Owner/Admin |
| POST | `/api/v1/bookings` | Create a temporary booking hold | Authenticated |
| GET | `/api/v1/bookings` | List role-appropriate bookings | Authenticated |
| GET | `/api/v1/bookings/:id` | Get booking details | Customer/Owner/Admin, as permitted |
| PATCH | `/api/v1/bookings/:id/status` | Confirm, reject, or complete a booking | Owner/Admin |
| POST | `/api/v1/bookings/:id/reconcile-payment` | Reconcile payment with Stripe | Customer/Admin |
| POST | `/api/v1/bookings/:id/refund-retry` | Retry an eligible failed refund | Admin |
| POST | `/api/v1/payments/checkout-session` | Create or retrieve a Stripe Checkout Session | Customer |
| POST | `/api/v1/payments/webhook` | Process signed Stripe webhook events | Stripe signature |
| GET | `/api/v1/owner/dashboard` | Owner dashboard statistics | Owner |
| GET | `/api/v1/customer/dashboard` | Customer dashboard statistics | Customer |
| GET | `/api/v1/admin/dashboard` | Platform statistics | Admin |
| GET | `/api/v1/admin/users` | List and filter users | Admin |
| PATCH | `/api/v1/admin/users/:id/role` | Change user role | Admin |
| PATCH | `/api/v1/admin/users/:id/block` | Block a user | Admin |
| PATCH | `/api/v1/admin/users/:id/unblock` | Unblock a user | Admin |
| GET | `/api/v1/admin/payments` | List payment records | Admin |
| GET | `/api/v1/admin/payments/:bookingId` | Get payment details | Admin |

## Database Design

RideNest uses one MongoDB database configured through `DATABASE`.

| Collection | Purpose |
|---|---|
| `user` | Better Auth and application users, including name, email, image, and `role`. |
| `session` | Better Auth session records. |
| `account` | Better Auth password and social account provider records. |
| `verification` | Better Auth verification records. |
| `jwks` | Better Auth JSON Web Key Set records used for JWT verification. |
| `vehicle` | Vehicle listings, owner ID, approval status, specifications, images, price, and location. |
| `booking` | Customer and vehicle references, date range, price, Stripe IDs, booking status, payment status, hold expiry, and refund data. |

### Relationships

- A `vehicle.ownerId` stores the `_id` of the owner in the `user` collection.
- A `booking.customerId` stores the `_id` of the customer in `user`.
- A `booking.vehicleId` stores the `_id` of the associated `vehicle`.
- Payment information is kept inside the booking record, including `currency`, `totalAmount`, `stripeSessionId`, `stripePaymentIntentId`, `paymentStatus`, `paidAt`, and optional `refund` data.

## Validation and Error Handling

- Vehicle forms use Zod-backed client-side validation for required fields and numeric ranges.
- The backend defines a Zod `vehicleSchema` for vehicle creation and updates.
- Booking dates are validated as `YYYY-MM-DD`, must be in the future, and must satisfy `endDate > startDate`.
- Express validates MongoDB ObjectIds, pagination, filters, status values, and payment identifiers.
- Authentication failures return `401`; role, ownership, blocked-account, and blocked-action failures return `403` or `409` where the state conflicts.
- API responses use structured JSON fields such as `success`, `message`, `data`, `errors`, and pagination metadata.
- Frontend dashboards and marketplace pages include loading, empty, error, retry, and unauthorized states.
- Stripe webhook signature verification and payment reconciliation failures are reported with explicit success or failure responses.

## Local Development Setup

### Prerequisites

- Node.js 20 or newer
- npm
- MongoDB or MongoDB Atlas
- Google OAuth credentials
- Stripe sandbox account
- Cloudinary account and unsigned upload preset

### Frontend Setup

```bash
git clone https://github.com/kartikDas074/Rent_Car_client.git
cd Rent_Car_client
npm install
cp .env.example .env
npm run dev
```

The frontend runs at `http://localhost:3000`.

Copy the placeholders in `.env.example` into `.env` and provide real local values. Keep `DATABASE` and `MONGODB_URI` consistent with the backend database.

### Backend Setup

```bash
git clone https://github.com/kartikDas074/Rent_Car_Server.git
cd Rent_Car_Server
npm install
cp .env.example .env
npm start
```

The backend runs at `http://localhost:5000` by default.
