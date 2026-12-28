import * as api from '../api.js';
import { clear, el, formatCountdown, formatDate, formatMoney } from '../ui.js';

const page = document.querySelector('#page');
const eventId = new URLSearchParams(location.search).get('id');
let countdownTimer;
let bookingInProgress = false;
let bookingComplete = false;

function showError(message) {
  clear(page);
  page.append(
    el('p', { role: 'alert', class: 'error', text: message }),
    el('p', {}, [el('a', { href: '/', text: 'Back to all events' })]),
  );
}

async function showEvent(notice = '') {
  clearInterval(countdownTimer);
  clear(page);
  page.append(el('p', { role: 'status', class: 'status', text: 'Loading event…' }));
  try {
    const event = await api.getEvent(eventId);
    document.title = `${event.title} | Gambia Events`;
    clear(page);
    page.append(
      el('p', { class: 'eyebrow', text: event.city }),
      el('h1', { text: event.title }),
      el('p', { class: 'meta', text: event.venue }),
      el('p', { class: 'meta', text: formatDate(event.startsAt) }),
      el('p', { role: 'alert', class: 'error', text: notice }),
      el('h2', { text: 'Choose your tickets' }),
      el('ul', { class: 'tier-list' }, event.tiers.map((ticketTier) => tierRow(event, ticketTier))),
      el('section', { id: 'checkout', 'aria-live': 'polite' }),
    );
  } catch (error) {
    showError(error.code === 'NOT_FOUND' ? 'We could not find that event.' : `Could not load this event: ${error.message}`);
  }
}

function tierRow(event, ticketTier) {
  const soldOut = ticketTier.seatsLeft === 0;
  const maxQuantity = Math.min(10, ticketTier.seatsLeft);
  const quantityId = `quantity-${ticketTier.id}`;
  const message = el('p', { role: 'alert', class: 'error', text: '' });
  const input = el('input', {
    id: quantityId,
    name: 'quantity',
    type: 'number',
    min: 1,
    max: maxQuantity,
    value: 1,
    required: true,
    disabled: soldOut,
    'data-sold-out': String(soldOut),
  });
  const button = el('button', {
    type: 'submit',
    class: 'primary',
    disabled: soldOut,
    text: soldOut ? 'Sold out' : 'Book tickets',
    'data-sold-out': String(soldOut),
  });
  const form = el('form', { class: 'tier-form' }, [
    el('label', { for: quantityId, text: 'Quantity' }),
    input,
    button,
  ]);

  form.addEventListener('submit', async (submitEvent) => {
    submitEvent.preventDefault();
    const quantity = Number(input.value);
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > maxQuantity) {
      message.textContent = `Choose between 1 and ${maxQuantity} tickets.`;
      return;
    }
    if (bookingInProgress || bookingComplete) return;

    bookingInProgress = true;
    document.querySelectorAll('.tier-form input, .tier-form button').forEach((control) => {
      control.disabled = true;
    });
    message.textContent = '';
    try {
      const booking = await api.createBooking({ tierId: ticketTier.id, quantity });
      bookingComplete = true;
      renderCheckout(event, ticketTier, booking);
    } catch (error) {
      bookingInProgress = false;
      if (error.code === 'SOLD_OUT') {
        await showEvent(`${error.message}. Ticket availability has been refreshed.`);
      } else {
        document.querySelectorAll('.tier-form input, .tier-form button').forEach((control) => {
          control.disabled = control.dataset.soldOut === 'true';
        });
        message.textContent = `Could not create booking: ${error.message}`;
      }
    }
  });

  return el('li', { class: 'tier' }, [
    el('div', {}, [
      el('h3', { text: ticketTier.name }),
      el('p', { class: 'price', text: formatMoney(ticketTier.priceCents) }),
      soldOut
        ? el('p', { class: 'badge badge-soldout', text: 'Sold out' })
        : el('p', { class: 'meta', text: `${ticketTier.seatsLeft} seats left` }),
    ]),
    form,
    message,
  ]);
}

function renderCheckout(event, ticketTier, booking) {
  bookingInProgress = false;
  const checkout = document.querySelector('#checkout');
  clear(checkout);
  const timer = el('p', { class: 'countdown', role: 'timer', 'aria-live': 'off', text: '' });
  const errorBox = el('p', { role: 'alert', class: 'error', text: '' });
  const cardId = 'payment-method';
  const paymentMethod = el('select', { id: cardId, name: 'paymentMethod' }, [
    el('option', { value: 'tok_success', text: 'Test card — payment succeeds' }),
    el('option', { value: 'tok_declined', text: 'Test card — payment is declined' }),
  ]);
  const payButton = el('button', {
    type: 'submit',
    class: 'primary',
    text: `Pay ${formatMoney(booking.amountCents)}`,
  });
  const payForm = el('form', { class: 'pay-form' }, [
    el('label', { for: cardId, text: 'Mock payment method (no real card details)' }),
    paymentMethod,
    payButton,
  ]);
  const holdUntil = Date.parse(booking.holdUntil);
  let expired = false;
  let paymentInProgress = false;

  const updateTimer = () => {
    const remaining = Math.ceil((holdUntil - Date.now()) / 1000);
    if (remaining <= 0) {
      expired = true;
      clearInterval(countdownTimer);
      timer.textContent = 'Your seat hold has expired.';
      payButton.disabled = true;
      errorBox.textContent = 'The hold expired before payment. Please start a new booking.';
      checkout.append(el('p', {}, [
        el('a', { href: `/event.html?id=${encodeURIComponent(event.id)}`, text: 'Start a new booking' }),
      ]));
      return;
    }
    timer.textContent = `Seats held for ${formatCountdown(remaining)}`;
  };
  updateTimer();
  if (!expired) countdownTimer = setInterval(updateTimer, 1000);

  payForm.addEventListener('submit', async (submitEvent) => {
    submitEvent.preventDefault();
    if (expired || paymentInProgress) return;
    paymentInProgress = true;
    payButton.disabled = true;
    errorBox.textContent = '';
    try {
      const paidBooking = await api.pay(booking.reference, paymentMethod.value);
      clearInterval(countdownTimer);
      showConfirmation(event, ticketTier, paidBooking);
    } catch (error) {
      errorBox.textContent = error.code === 'PAYMENT_DECLINED'
        ? 'Your card was declined. Choose another mock card or try again.'
        : `Payment failed: ${error.message}`;
      paymentInProgress = false;
      payButton.disabled = expired;
    }
  });

  checkout.append(
    el('h2', { text: 'Checkout' }),
    el('p', { text: `${booking.quantity} × ${ticketTier.name} for ${event.title}` }),
    el('p', { class: 'price', text: `Total ${formatMoney(booking.amountCents)}` }),
    el('p', { class: 'meta', text: `Booking reference ${booking.reference}` }),
    timer,
    payForm,
    errorBox,
  );
  checkout.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function showConfirmation(event, ticketTier, booking) {
  clear(page);
  clearInterval(countdownTimer);
  page.append(
    el('p', { class: 'eyebrow', text: 'Payment confirmed' }),
    el('h1', { text: 'You are booked' }),
    el('p', { text: `${booking.quantity} × ${ticketTier.name} for ${event.title}` }),
    el('p', { class: 'price', text: `Paid ${formatMoney(booking.amountCents)}` }),
    el('p', { class: 'meta', text: `Reference: ${booking.reference}` }),
    el('p', {}, [el('a', { href: '/', text: 'Back to all events' })]),
  );
}

if (!eventId) showError('No event was selected.');
else showEvent();
