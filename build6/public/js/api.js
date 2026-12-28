// Mock API seam. Pages import these functions, never fetch or mockData directly.
import { mockEvents } from './mockData.js';

const HOLD_SECONDS = 10 * 60;
const SUCCESS_TOKEN = 'tok_success';
const events = structuredClone(mockEvents);
const bookings = new Map();
let nextBooking = 1;

const pause = () => new Promise((resolve) => setTimeout(resolve, 40));
const copy = (value) => structuredClone(value);
function apiError(status, code, message) {
  return Object.assign(new Error(message), { status, code });
}
function lowestPrice(event) {
  return Math.min(...event.tiers.map((item) => item.priceCents));
}
function seatsAvailable(event) {
  return event.tiers.reduce((sum, item) => sum + item.seatsLeft, 0);
}

export async function listEvents({
  q = '',
  city = '',
  maxPriceCents,
  onlyAvailable = false,
  sort = 'date',
} = {}) {
  await pause();
  const query = q.trim().toLocaleLowerCase();
  let result = events.filter((event) => event.status === 'published');
  if (query) result = result.filter((event) => `${event.title} ${event.venue}`.toLocaleLowerCase().includes(query));
  if (city) result = result.filter((event) => event.city.toLocaleLowerCase() === city.toLocaleLowerCase());
  if (Number.isFinite(maxPriceCents)) result = result.filter((event) => lowestPrice(event) <= maxPriceCents);
  if (onlyAvailable) result = result.filter((event) => seatsAvailable(event) > 0);

  const sorters = {
    date: (a, b) => a.startsAt.localeCompare(b.startsAt),
    price: (a, b) => lowestPrice(a) - lowestPrice(b),
    availability: (a, b) => seatsAvailable(b) - seatsAvailable(a),
  };
  if (!Object.hasOwn(sorters, sort)) throw apiError(400, 'VALIDATION', `Unknown sort: ${sort}`);
  return { events: copy([...result].sort(sorters[sort])) };
}

export async function getEvent(id) {
  await pause();
  const event = events.find((item) => item.id === id && item.status === 'published');
  if (!event) throw apiError(404, 'NOT_FOUND', 'No such event');
  return copy(event);
}

export async function createBooking({ tierId, quantity }) {
  await pause();
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 10) {
    throw apiError(400, 'VALIDATION', 'Quantity must be a whole number from 1 to 10');
  }
  const event = events.find((item) => item.tiers.some((ticketTier) => ticketTier.id === tierId));
  const ticketTier = event?.tiers.find((item) => item.id === tierId);
  if (!ticketTier) throw apiError(404, 'NOT_FOUND', 'No such ticket tier');
  if (quantity > ticketTier.seatsLeft) {
    throw apiError(409, 'SOLD_OUT', `Only ${ticketTier.seatsLeft} ticket(s) left in ${ticketTier.name}`);
  }

  ticketTier.sold += quantity;
  ticketTier.seatsLeft -= quantity;
  const reference = `GM-${String(nextBooking++).padStart(5, '0')}`;
  const booking = {
    reference,
    eventId: event.id,
    tierId,
    quantity,
    amountCents: ticketTier.priceCents * quantity,
    status: 'pending',
    holdUntil: new Date(Date.now() + HOLD_SECONDS * 1000).toISOString(),
  };
  bookings.set(reference, booking);
  return copy(booking);
}

export async function pay(reference, paymentToken) {
  await pause();
  const booking = bookings.get(reference);
  if (!booking) throw apiError(404, 'NOT_FOUND', 'No such booking');
  if (booking.status === 'paid') return copy(booking);
  if (Date.now() >= Date.parse(booking.holdUntil)) {
    throw apiError(409, 'INVALID_STATE', 'The seat hold has expired');
  }
  if (paymentToken !== SUCCESS_TOKEN) throw apiError(402, 'PAYMENT_DECLINED', 'Card declined');
  booking.status = 'paid';
  return copy(booking);
}
