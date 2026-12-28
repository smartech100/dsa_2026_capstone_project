# Build 6: Gambian event booking frontend

**You deliver:** a plain HTML, CSS and JavaScript website for finding events in
The Gambia, choosing tickets, and paying through a mock payment flow.

Run the app from this directory:

```bash
npm start
```

Open `http://localhost:3000/`. The public pages use ES modules and mock data;
the browser pages never call `fetch`. Prices are stored as integer bututs and
displayed as Gambian dalasis (GMD), where 100 bututs equal GMD 1.

## Done when

- Events can be searched, filtered by Gambian city/town and maximum GMD price,
  and sorted by date, price or availability.
- An event page shows ticket tiers; quantities cannot exceed ten or seats left.
- Sold-out tiers are marked and cannot be booked.
- Checkout shows the seat-hold countdown.
- A declined mock payment shows an error and can be retried.
- Controls have labels, navigation uses links, and event data is rendered as
  text rather than HTML.
- The frontend and existing Build 5 tests pass.

## AI log

The original course prompt used naira and Nigerian cities. For this localized
Build 6, all fixture locations are Gambian and all displayed amounts are
Gambian dalasis; the API-compatible integer amount fields represent bututs.
