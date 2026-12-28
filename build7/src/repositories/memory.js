import { DomainError } from '../domain/errors.js';

export function createMemoryRepository() {
  const events = new Map();
  const tiers = new Map();
  const bookings = new Map();
  const bookingReferences = new Map();
  const users = new Map();
  const usersByEmail = new Map();

  return {
    async createUser(user) {
      if (usersByEmail.has(user.email)) {
        throw new DomainError('EMAIL_TAKEN', 'An account with this email already exists');
      }
      users.set(user.id, user);
      usersByEmail.set(user.email, user.id);
      return user;
    },
    async getUserByEmail(email) {
      const id = usersByEmail.get(email);
      return id === undefined ? null : users.get(id) ?? null;
    },
    async getUserById(id) {
      return users.get(id) ?? null;
    },
    async getEvent(id) {
      return events.get(id) ?? null;
    },
    async saveEvent(event) {
      events.set(event.id, event);
      return event;
    },
    async listEvents() {
      return [...events.values()];
    },
    async getTier(id) {
      return tiers.get(id) ?? null;
    },
    async saveTier(tier) {
      tiers.set(tier.id, tier);
      return tier;
    },
    async reserveTierSeats(id, quantity) {
      const tier = tiers.get(id);
      if (!tier || tier.seatsBooked + quantity > tier.capacity) return false;
      tier.seatsBooked += quantity;
      return true;
    },
    async listTiersForEvent(eventId) {
      return [...tiers.values()].filter((tier) => tier.eventId === eventId);
    },
    async getBooking(id) {
      return bookings.get(id) ?? null;
    },
    async getBookingByReference(reference) {
      const id = bookingReferences.get(reference);
      return id === undefined ? null : bookings.get(id) ?? null;
    },
    async listBookingsByUser(userId) {
      return [...bookings.values()].filter((booking) => booking.userId === userId);
    },
    async saveBooking(booking) {
      const previous = bookings.get(booking.id);
      if (previous && previous.reference !== booking.reference) {
        bookingReferences.delete(previous.reference);
      }
      bookings.set(booking.id, booking);
      bookingReferences.set(booking.reference, booking.id);
      return booking;
    }
  };
}
