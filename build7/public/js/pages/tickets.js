import * as api from '../api.js';
import { clear, el, formatMoney } from '../ui.js';

const status = document.querySelector('#status');
const list = document.querySelector('#tickets');

function ticketCard(booking) {
  const card = el('li', { class: 'card' }, [
    el('p', { class: 'eyebrow', text: booking.status }),
    el('h2', { text: `Booking ${booking.reference}` }),
    el('p', { class: 'meta', text: `Event ${booking.eventId} · Tier ${booking.tierId}` }),
    el('p', { text: `${booking.quantity} ticket(s)` }),
    el('p', { class: 'price', text: formatMoney(booking.totalPriceCents) })
  ]);
  if (booking.status === 'pending') {
    const cancel = el('button', { type: 'button', text: 'Cancel pending booking' });
    cancel.addEventListener('click', async () => {
      cancel.disabled = true;
      status.textContent = 'Cancelling booking…';
      try {
        await api.cancelBooking(booking.reference);
        await load();
      } catch (error) {
        cancel.disabled = false;
        status.textContent = `Could not cancel booking: ${error.message}`;
      }
    });
    card.append(cancel);
  }
  return card;
}

async function load() {
  status.textContent = 'Loading your bookings…';
  clear(list);
  try {
    const { bookings } = await api.listBookings();
    status.textContent = bookings.length ? `${bookings.length} booking(s)` : 'You do not have any bookings yet.';
    list.append(...bookings.map(ticketCard));
  } catch (error) {
    status.textContent = error.code === 'UNAUTHENTICATED'
      ? 'Sign in as an attendee to see your tickets.'
      : `Could not load your tickets: ${error.message}`;
    if (error.code === 'UNAUTHENTICATED') {
      status.append(' ', el('a', { href: '/login.html', text: 'Sign in' }));
    }
  }
}

load();
