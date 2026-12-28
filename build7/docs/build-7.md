# Build 7: Login, roles and a connected app

This snapshot adds account signup/login, role-based authorization and a
connected browser frontend to the Build 6 SQLite API.

## Run it

Use Node.js 22.13 or newer. Run the server in one terminal:

```bash
export AUTH_TOKEN_SECRET="$(node -p "require('node:crypto').randomBytes(32).toString('hex')")"
npm start
```

Run the tests in another terminal:

```bash
npm test
```

Open `http://localhost:3000/login.html` to sign up. Create an organizer account
to create an event, add ticket tiers and publish it. Create an attendee account
to book tickets and view or cancel your pending bookings at `/tickets.html`.
Passwords are stored only as scrypt hashes. Never place the token secret in
source control.

## API and access rules

- `POST /api/auth/signup`, `POST /api/auth/login`, and `GET /api/auth/me`.
- Protected routes require `Authorization: Bearer <token>`.
- Signup accepts attendee, organizer or staff roles; omitted role defaults to
  attendee.
- Only organizers may create/manage events. Event ownership is enforced by the
  event service.
- Only attendees may book, pay, cancel and list bookings. Booking lists are
  scoped to the authenticated user; another attendee's booking is `NOT_FOUND`.
- Tokens use HS256 and expire after one hour.

See [API examples](api-examples.md) for request and response examples.
