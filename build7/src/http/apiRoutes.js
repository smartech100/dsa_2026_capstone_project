import { DomainError, assertValid } from '../domain/errors.js';
import { createBookingService } from '../services/bookingService.js';
import { createEventService } from '../services/eventService.js';
import { createAuthService } from '../services/authService.js';
import { requireRole } from './guards.js';
import { registerAuthRoutes } from '../routes/auth.js';
import { Router } from './router.js';

function sendJson(response, status, value) {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(value));
}

function parseIntegerQuery(value, name) {
  if (value === null) return undefined;
  if (!/^-?\d+$/.test(value)) {
    throw new DomainError('VALIDATION', `${name} must be a whole number`);
  }
  const number = Number(value);
  assertValid(Number.isSafeInteger(number), `${name} must be a whole number`);
  return number;
}

function parseOnlyAvailable(value) {
  if (value === null) return undefined;
  if (value === 'true') return true;
  if (value === 'false') return false;
  throw new DomainError('VALIDATION', 'onlyAvailable must be true or false');
}

function parseDecline(input) {
  assertValid(input !== null && typeof input === 'object' && !Array.isArray(input),
    'Payment details must be a JSON object');
  const value = Object.hasOwn(input, 'decline') ? input.decline : false;
  assertValid(typeof value === 'boolean', 'decline must be a boolean');
  return value;
}

export function createApiRouter({ repository, paymentGateway, tokenSecret }) {
  const router = new Router();
  const events = createEventService(repository);
  const bookings = createBookingService(repository, paymentGateway);
  const auth = createAuthService(repository, { secret: tokenSecret });
  registerAuthRoutes(router, { service: auth, tokenSecret });

  router.add('POST', '/api/events', async (request, response) => {
    const user = requireRole(request, tokenSecret, 'organizer');
    const event = await events.createEvent(user.sub, request.body);
    sendJson(response, 201, { event });
  });

  router.add('POST', '/api/events/:id/tiers', async (request, response, { id }) => {
    const user = requireRole(request, tokenSecret, 'organizer');
    const tier = await events.addTier(user.sub, id, request.body);
    sendJson(response, 201, { tier });
  });

  router.add('POST', '/api/events/:id/publish', async (request, response, { id }) => {
    const user = requireRole(request, tokenSecret, 'organizer');
    const event = await events.publishEvent(user.sub, id);
    sendJson(response, 200, { event });
  });

  router.add('POST', '/api/events/:id/unpublish', async (request, response, { id }) => {
    const user = requireRole(request, tokenSecret, 'organizer');
    const event = await events.unpublishEvent(user.sub, id);
    sendJson(response, 200, { event });
  });

  router.get('/api/events/:id', async (_request, response, { id }) => {
    const event = await events.getEvent(id);
    sendJson(response, 200, { event });
  });

  router.get('/api/events', async (request, response) => {
    const query = new URL(request.url, 'http://localhost').searchParams;
    const criteria = {
      q: query.get('q') ?? undefined,
      city: query.get('city') ?? undefined,
      from: query.get('from') ?? undefined,
      to: query.get('to') ?? undefined,
      maxPriceCents: parseIntegerQuery(query.get('maxPriceCents'), 'maxPriceCents'),
      onlyAvailable: parseOnlyAvailable(query.get('onlyAvailable'))
    };
    const results = await events.listEvents(criteria, query.get('sortBy') ?? 'date');
    sendJson(response, 200, { events: results });
  });

  router.add('POST', '/api/bookings', async (request, response) => {
    const user = requireRole(request, tokenSecret, 'attendee');
    const booking = await bookings.createBooking(user.sub, request.body);
    sendJson(response, 201, { booking });
  });

  router.add('POST', '/api/bookings/:reference/pay', async (request, response, { reference }) => {
    const user = requireRole(request, tokenSecret, 'attendee');
    const booking = await bookings.payBooking(
      user.sub,
      reference,
      { decline: parseDecline(request.body === undefined ? {} : request.body) }
    );
    sendJson(response, 200, { booking });
  });

  router.add('POST', '/api/bookings/:reference/cancel', async (request, response, { reference }) => {
    const user = requireRole(request, tokenSecret, 'attendee');
    const booking = await bookings.cancelBooking(user.sub, reference);
    sendJson(response, 200, { booking });
  });

  router.get('/api/bookings', async (request, response) => {
    const user = requireRole(request, tokenSecret, 'attendee');
    const result = await bookings.listBookings(user.sub);
    sendJson(response, 200, { bookings: result });
  });

  router.get('/api/bookings/:reference', async (request, response, { reference }) => {
    const user = requireRole(request, tokenSecret, 'attendee');
    const booking = await bookings.getBooking(user.sub, reference);
    sendJson(response, 200, { booking });
  });

  return router;
}
