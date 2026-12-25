# Build 6 AI log

## Prompt: Frontend on mock data

- **What I asked:** Build the no-framework HTML/CSS/JavaScript frontend for browsing and filtering events, viewing ticket tiers, booking up to the allowed quantity, showing a checkout hold countdown, and paying with a mock card. Keep pages behind an API module and build DOM nodes with text rather than HTML injection. Localize the interface and sample events for The Gambia, using GMD.
- **What came back right:** The existing draft already had the required page modules, an `el(tag, props, children)` helper using `textContent`, promise-based mock API functions, labeled controls, sold-out tier handling, quantity limits, a countdown, and a retry path after declined payment.
- **What was wrong and what changed:** It displayed Nigerian naira and used Nigerian cities/venues. I changed the formatter to Gambian dalasi (GMD), replaced the sample event catalogue with Gambian cities, updated the maximum-price label/conversion, and changed its step from 100 to 0.01 so cent-level dalasi values can be entered. I also localized the API example and linked this log from the main AI log.

## Rules I was unsure about

- The prompt requires whole cents but localizes currency to GMD. I kept the API's integer-cent representation and display amounts in GMD, with two fractional digits only when needed.
- The prompt did not specify event names, venues, or dates. I used sample events in Banjul, Serekunda, Brikama, Bakau, and Farafenni, dated after the current date.
- I was not unsure about the 10-ticket limit, sold-out behavior, countdown, or retry after a declined card; those remain explicit and unchanged.
