import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createBooking, getEvent, listEvents, pay } from '../public/js/api.js';
import { mockEvents } from '../public/js/mockData.js';
import { formatCountdown, formatMoney } from '../public/js/ui.js';

describe('Build 6 mock frontend', () => {
  it('uses only Gambian cities in its published event fixtures', () => {
    const gambianCities = new Set(['Banjul', 'Bakau', 'Brikama', 'Farafenni', 'Serrekunda']);
    assert.ok(mockEvents.length > 0);
    for (const event of mockEvents) assert.ok(gambianCities.has(event.city), `${event.city} is not in The Gambia`);
  });

  it('formats whole bututs as dalasis and preserves fractional dalasis', () => {
    assert.equal(formatMoney(250000), 'D2,500');
    assert.equal(formatMoney(250050), 'D2,500.50');
    assert.throws(() => formatMoney(1.5), RangeError);
  });

  it('formats a bounded countdown', () => {
    assert.equal(formatCountdown(600), '10:00');
    assert.equal(formatCountdown(9), '00:09');
    assert.equal(formatCountdown(-1), '00:00');
  });

  it('filters events by Gambian city and maximum price', async () => {
    const { events } = await listEvents({ city: 'Banjul', maxPriceCents: 250000, sort: 'price' });
    assert.equal(events.length, 1);
    assert.equal(events[0].city, 'Banjul');
    assert.equal(events[0].title, 'Banjul Tech Meetup');
  });

  it('rejects sold-out tiers, caps quantities, and allows a declined payment retry', async () => {
    const soldOutEvent = await getEvent('evt-farafenni-sold-out');
    await assert.rejects(
      createBooking({ tierId: soldOutEvent.tiers[0].id, quantity: 1 }),
      { code: 'SOLD_OUT' },
    );

    await assert.rejects(
      createBooking({ tierId: 'tier-banjul-general', quantity: 11 }),
      { code: 'VALIDATION' },
    );
    const booking = await createBooking({ tierId: 'tier-banjul-general', quantity: 2 });
    assert.equal(booking.amountCents, 500000);
    assert.equal(booking.status, 'pending');
    assert.ok(Date.parse(booking.holdUntil) > Date.now());
    await assert.rejects(pay(booking.reference, 'tok_declined'), { code: 'PAYMENT_DECLINED' });
    assert.equal((await pay(booking.reference, 'tok_success')).status, 'paid');
  });
});
