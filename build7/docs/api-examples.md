# Build 7 API examples

Set `AUTH_TOKEN_SECRET` to a unique random value of at least 32 characters, then
run `npm start`. Signup and login return a bearer token; use it for protected
routes. Do not store the secret in source control.

## Sign up as an organizer

```bash
curl -X POST http://localhost:3000/api/auth/signup \
  -H 'content-type: application/json' \
  -d '{"email":"organizer@example.test","password":"safe-password-1","role":"organizer"}'
```

Save the returned `token` and `user.id`. Signup without a role creates an
attendee account. Roles are `attendee`, `organizer` and `staff`.

```bash
TOKEN=paste-the-returned-token-here
```

## Log in

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H 'content-type: application/json' \
  -d '{"email":"organizer@example.test","password":"safe-password-1"}'
```

Wrong passwords and unknown email addresses both return `INVALID_CREDENTIALS`.
The password is never returned.

## Create an event

```bash
curl -X POST http://localhost:3000/api/events \
  -H 'content-type: application/json' \
  -H "authorization: Bearer $TOKEN" \
  -d '{"title":"Banjul Tech Meetup","city":"Banjul","venue":"Arch 22 Hall","startsAt":"2026-12-05T17:00:00.000Z"}'
```

Save the returned `event.id` as `EVENT_ID`.

## Add a ticket tier

```bash
curl -X POST "http://localhost:3000/api/events/$EVENT_ID/tiers" \
  -H 'content-type: application/json' \
  -H "authorization: Bearer $TOKEN" \
  -d '{"name":"General","priceCents":2500,"capacity":100}'
```

Save the returned `tier.id` as `TIER_ID`.

## Publish the event

```bash
curl -X POST "http://localhost:3000/api/events/$EVENT_ID/publish" \
  -H "authorization: Bearer $TOKEN"
```

## Unpublish the event

```bash
curl -X POST "http://localhost:3000/api/events/$EVENT_ID/unpublish" \
  -H "authorization: Bearer $TOKEN"
```

Publish it again before continuing with the search and booking examples.

## Search, filter and sort published events

```bash
curl 'http://localhost:3000/api/events?q=tech&city=banjul&from=2026-12-01&to=2026-12-05&maxPriceCents=3000&onlyAvailable=true&sortBy=price'
```

Run the publish example again before booking if you just ran the unpublish call.

## Book tickets

Sign up or log in as an attendee and save that account's token as `ATTENDEE_TOKEN`.

```bash
curl -X POST http://localhost:3000/api/bookings \
  -H 'content-type: application/json' \
  -H "authorization: Bearer $ATTENDEE_TOKEN" \
  -d "{\"tierId\":\"$TIER_ID\",\"quantity\":2}"
```

Save the returned `booking.reference` as `BOOKING_REFERENCE`.

## Pay for a booking

Mock success:

```bash
curl -X POST "http://localhost:3000/api/bookings/$BOOKING_REFERENCE/pay" \
  -H 'content-type: application/json' \
  -H "authorization: Bearer $ATTENDEE_TOKEN" \
  -d '{"decline":false}'
```

To simulate a decline and leave the booking pending, send `{"decline":true}`.
The gateway receives only the amount and decline flag, never card details.

## Cancel an unpaid booking

Create another booking first, then cancel its reference before paying:

```bash
curl -X POST "http://localhost:3000/api/bookings/$UNPAID_BOOKING_REFERENCE/cancel" \
  -H "authorization: Bearer $ATTENDEE_TOKEN"
```

## My bookings

`GET /api/bookings` returns only the signed-in attendee's bookings. A request to
read or cancel another attendee's booking returns `NOT_FOUND`.
