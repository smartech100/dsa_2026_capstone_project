import { getToken } from './session.js';

async function request(path, { method = 'GET', body } = {}) {
  const headers = new Headers();
  const token = getToken();
  if (token) headers.set('authorization', `Bearer ${token}`);
  if (body !== undefined) headers.set('content-type', 'application/json');

  const response = await fetch(path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result?.error?.message ?? `Request failed with status ${response.status}`);
    error.status = response.status;
    error.code = result?.error?.code ?? 'REQUEST_FAILED';
    throw error;
  }
  return result;
}

export function signup(credentials) {
  return request('/api/auth/signup', { method: 'POST', body: credentials });
}

export function login(credentials) {
  return request('/api/auth/login', { method: 'POST', body: credentials });
}

export function getCurrentUser() {
  return request('/api/auth/me');
}

export async function listEvents({
  q = '',
  city = '',
  from,
  to,
  maxPriceCents,
  onlyAvailable,
  sort = 'date'
} = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({
    q, city, from, to, maxPriceCents, onlyAvailable,
    sortBy: sort
  })) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  }
  return request(`/api/events?${params}`);
}

export async function getEvent(id) {
  const { event } = await request(`/api/events/${encodeURIComponent(id)}`);
  return event;
}

export async function createBooking({ tierId, quantity }) {
  const { booking } = await request('/api/bookings', {
    method: 'POST',
    body: { tierId, quantity }
  });
  return { ...booking, amountCents: booking.totalPriceCents };
}

export async function pay(reference, paymentToken) {
  const { booking } = await request(`/api/bookings/${encodeURIComponent(reference)}/pay`, {
    method: 'POST',
    body: { decline: paymentToken !== 'tok_success' }
  });
  return { ...booking, amountCents: booking.totalPriceCents };
}

export function listBookings() {
  return request('/api/bookings');
}

export async function cancelBooking(reference) {
  const { booking } = await request(`/api/bookings/${encodeURIComponent(reference)}/cancel`, {
    method: 'POST'
  });
  return booking;
}

export async function createEvent(details) {
  const { event } = await request('/api/events', { method: 'POST', body: details });
  return event;
}

export async function addTier(eventId, details) {
  const { tier } = await request(`/api/events/${encodeURIComponent(eventId)}/tiers`, {
    method: 'POST',
    body: details
  });
  return tier;
}

export async function publishEvent(eventId) {
  const { event } = await request(`/api/events/${encodeURIComponent(eventId)}/publish`, {
    method: 'POST'
  });
  return event;
}
