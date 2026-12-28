import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/http/app.js';
import { createMemoryRepository } from '../src/repositories/memory.js';
import { hashPassword, verifyPassword } from '../src/lib/password.js';
import { signToken, verifyToken } from '../src/lib/token.js';

const TOKEN_SECRET = 'test-only-build7-secret-with-more-than-32-characters';
const repository = createMemoryRepository();
let server;
let baseUrl;

async function call(path, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (token !== undefined) headers.authorization = `Bearer ${token}`;
  if (body !== undefined) headers['content-type'] = 'application/json';
  const response = await fetch(new URL(path, baseUrl), {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  return { status: response.status, body: await response.json() };
}

async function signup(email, role = 'attendee') {
  const result = await call('/api/auth/signup', {
    method: 'POST',
    body: { email, password: 'valid-password-123', role }
  });
  assert.equal(result.status, 201);
  return result.body;
}

describe('Build 7 authentication and authorization', () => {
  before(async () => {
    server = createApp({ repository, tokenSecret: TOKEN_SECRET });
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    if (server?.listening) {
      await new Promise((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve());
      });
    }
  });

  it('signs up, stores only a scrypt hash, and rejects a repeated email', async () => {
    const result = await signup('Person@example.test');
    assert.equal(result.user.role, 'attendee');
    assert.equal(Object.hasOwn(result, 'password'), false);
    assert.equal(Object.hasOwn(result.user, 'passwordHash'), false);
    const stored = await repository.getUserByEmail('person@example.test');
    assert.equal(Object.hasOwn(stored, 'password'), false);
    assert.match(stored.passwordHash, /^scrypt\$/);
    const shortPassword = await call('/api/auth/signup', {
      method: 'POST',
      body: { email: 'short@example.test', password: '1234567' }
    });
    assert.equal(shortPassword.status, 400);
    assert.equal(shortPassword.body.error.code, 'VALIDATION');

    const duplicate = await call('/api/auth/signup', {
      method: 'POST',
      body: { email: 'PERSON@example.test', password: 'valid-password-123' }
    });
    assert.equal(duplicate.status, 409);
    assert.equal(duplicate.body.error.code, 'EMAIL_TAKEN');
  });

  it('logs in and gives unknown email and wrong password the same response', async () => {
    await signup('login@example.test');
    const valid = await call('/api/auth/login', {
      method: 'POST',
      body: { email: 'login@example.test', password: 'valid-password-123' }
    });
    assert.equal(valid.status, 200);
    assert.equal(valid.body.user.email, 'login@example.test');
    assert.equal(typeof valid.body.token, 'string');

    const wrongPassword = await call('/api/auth/login', {
      method: 'POST',
      body: { email: 'login@example.test', password: 'incorrect-password' }
    });
    const unknownEmail = await call('/api/auth/login', {
      method: 'POST',
      body: { email: 'missing@example.test', password: 'incorrect-password' }
    });
    assert.equal(wrongPassword.status, 401);
    assert.deepEqual(wrongPassword.body, unknownEmail.body);
    assert.equal(wrongPassword.body.error.code, 'INVALID_CREDENTIALS');
  });

  it('rejects an edited or malformed bearer token', async () => {
    const result = await signup('bad-token@example.test');
    const parts = result.token.split('.');
    parts[2] = `${parts[2][0] === 'A' ? 'B' : 'A'}${parts[2].slice(1)}`;
    const edited = parts.join('.');
    const response = await call('/api/auth/me', { token: edited });
    assert.equal(response.status, 401);
    assert.equal(response.body.error.code, 'UNAUTHENTICATED');

    const legacyHeader = await fetch(new URL('/api/events', baseUrl), {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-user-id': 'attacker'
      },
      body: JSON.stringify({ title: 'No token', city: 'Banjul', venue: 'Hall', startsAt: '2027-01-01' })
    });
    assert.equal(legacyHeader.status, 401);
  });

  it('rejects tokens whose header selects any non-HS256 algorithm', () => {
    const encodedHeader = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
    const encodedPayload = Buffer.from(JSON.stringify({
      sub: 'user-1',
      role: 'attendee',
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 60
    })).toString('base64url');
    assert.throws(
      () => verifyToken(`${encodedHeader}.${encodedPayload}.signature`, TOKEN_SECRET),
      { code: 'UNAUTHENTICATED' }
    );
  });

  it('rejects an expired bearer token', async () => {
    const token = signToken(
      { sub: 'expired-user', role: 'attendee' },
      TOKEN_SECRET,
      { now: Date.now() - 2 * 60 * 60 * 1000 }
    );
    const response = await call('/api/bookings', { token });
    assert.equal(response.status, 401);
    assert.equal(response.body.error.code, 'UNAUTHENTICATED');
  });

  it('checks the account role on the server', async () => {
    const attendee = await signup('wrong-role@example.test');
    const response = await call('/api/events', {
      method: 'POST',
      token: attendee.token,
      body: { title: 'Unauthorized event', city: 'Banjul', venue: 'Hall', startsAt: '2027-01-01' }
    });
    assert.equal(response.status, 403);
    assert.equal(response.body.error.code, 'FORBIDDEN');
  });

  it('hides another attendee booking when read or cancelled', async () => {
    const organizer = await signup('owner@example.test', 'organizer');
    const attendeeA = await signup('attendee-a@example.test');
    const attendeeB = await signup('attendee-b@example.test');
    const created = await call('/api/events', {
      method: 'POST',
      token: organizer.token,
      body: { title: 'Private booking test', city: 'Banjul', venue: 'Hall', startsAt: '2027-01-01' }
    });
    const eventId = created.body.event.id;
    const tier = await call(`/api/events/${eventId}/tiers`, {
      method: 'POST',
      token: organizer.token,
      body: { name: 'General', priceCents: 1000, capacity: 2 }
    });
    await call(`/api/events/${eventId}/publish`, { method: 'POST', token: organizer.token });
    const booked = await call('/api/bookings', {
      method: 'POST',
      token: attendeeA.token,
      body: { tierId: tier.body.tier.id, quantity: 1 }
    });
    const reference = booked.body.booking.reference;

    const read = await call(`/api/bookings/${reference}`, { token: attendeeB.token });
    const cancel = await call(`/api/bookings/${reference}/cancel`, {
      method: 'POST',
      token: attendeeB.token
    });
    const ownList = await call('/api/bookings', { token: attendeeB.token });
    assert.equal(read.status, 404);
    assert.equal(read.body.error.code, 'NOT_FOUND');
    assert.equal(cancel.status, 404);
    assert.equal(cancel.body.error.code, 'NOT_FOUND');
    assert.deepEqual(ownList.body.bookings, []);
  });

  it('hashes passwords with a different random salt each time', async () => {
    const first = await hashPassword('another-password');
    const second = await hashPassword('another-password');
    assert.notEqual(first, second);
    assert.equal(await verifyPassword('another-password', first), true);
    assert.equal(await verifyPassword('wrong-password', first), false);
  });
});
