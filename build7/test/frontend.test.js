import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createBooking, listEvents } from '../public/js/api.js';
import { formatMoney } from '../public/js/ui.js';
import { clearSession, saveSession } from '../public/js/session.js';

describe('Build 7 connected frontend', () => {
  const originalFetch = globalThis.fetch;
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const values = new Map();

  function setStorage(storage) {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  }

  after(() => {
    globalThis.fetch = originalFetch;
    if (originalStorage) Object.defineProperty(globalThis, 'localStorage', originalStorage);
    else delete globalThis.localStorage;
  });

  it('sends the bearer token and API query parameters with fetch', async () => {
    setStorage({
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
      removeItem: (key) => values.delete(key)
    });
    saveSession({ token: 'signed-token', user: { id: 'user-1', role: 'attendee' } });
    let request;
    globalThis.fetch = async (url, options) => {
      request = { url, options };
      return new Response(JSON.stringify({ events: [] }), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      });
    };

    await listEvents({ city: 'Banjul', sort: 'price' });
    assert.equal(request.options.headers.get('authorization'), 'Bearer signed-token');
    assert.match(request.url, /city=Banjul/);
    assert.match(request.url, /sortBy=price/);
    clearSession();
  });

  it('normalizes booking totals from the API and formats whole bututs', async () => {
    setStorage({
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {}
    });
    globalThis.fetch = async (_url, options) => {
      assert.equal(options.method, 'POST');
      assert.deepEqual(JSON.parse(options.body), { tierId: 'tier-1', quantity: 2 });
      return new Response(JSON.stringify({
        booking: { reference: 'ABCD', totalPriceCents: 500, status: 'pending' }
      }), { status: 201, headers: { 'content-type': 'application/json' } });
    };

    const booking = await createBooking({ tierId: 'tier-1', quantity: 2 });
    assert.equal(booking.amountCents, 500);
    assert.equal(formatMoney(250050), 'D2,500.50');
    assert.throws(() => formatMoney(1.5), RangeError);
  });
});
