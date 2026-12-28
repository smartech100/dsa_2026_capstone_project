import * as api from '../api.js';
import { clear, el } from '../ui.js';

const status = document.querySelector('#status');
const errorBox = document.querySelector('#error');
const eventForm = document.querySelector('#event-form');
const draftPanel = document.querySelector('#draft-panel');
const draftStatus = document.querySelector('#draft-status');
const tierForm = document.querySelector('#tier-form');
const tierError = document.querySelector('#tier-error');
const tiersList = document.querySelector('#tiers');
const publishButton = document.querySelector('#publish-button');
let currentEvent = null;
let tierCount = 0;

function readForm(form) {
  return Object.fromEntries(new FormData(form));
}

eventForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = eventForm.querySelector('button');
  button.disabled = true;
  status.textContent = 'Creating event…';
  errorBox.textContent = '';
  try {
    const details = readForm(eventForm);
    currentEvent = await api.createEvent({
      ...details,
      startsAt: new Date(details.startsAt).toISOString()
    });
    tierCount = 0;
    clear(tiersList);
    document.querySelector('#draft-title').textContent = currentEvent.title;
    draftStatus.textContent = 'Draft saved. Add at least one tier before publishing.';
    draftPanel.hidden = false;
    publishButton.disabled = true;
    status.textContent = 'Draft event created.';
    tierForm.querySelector('button').disabled = false;
  } catch (error) {
    status.textContent = '';
    errorBox.textContent = error.code === 'UNAUTHENTICATED' || error.code === 'FORBIDDEN'
      ? 'Sign in with an organizer account to manage events.'
      : `Could not create event: ${error.message}`;
  } finally {
    button.disabled = false;
  }
});

tierForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!currentEvent) return;
  const button = tierForm.querySelector('button');
  button.disabled = true;
  tierError.textContent = '';
  try {
    const details = readForm(tierForm);
    const tier = await api.addTier(currentEvent.id, {
      name: details.name,
      priceCents: Number(details.priceCents),
      capacity: Number(details.capacity)
    });
    tiersList.append(el('li', { class: 'tier' }, [
      el('strong', { text: tier.name }),
      el('span', { text: `${tier.capacity} seats · ${tier.priceCents} bututs` })
    ]));
    tierCount += 1;
    publishButton.disabled = tierCount === 0;
    tierForm.reset();
    draftStatus.textContent = `${tierCount} ticket tier(s) added.`;
  } catch (error) {
    tierError.textContent = `Could not add tier: ${error.message}`;
  } finally {
    button.disabled = false;
  }
});

publishButton.addEventListener('click', async () => {
  if (!currentEvent || tierCount === 0) return;
  publishButton.disabled = true;
  status.textContent = 'Publishing event…';
  try {
    currentEvent = await api.publishEvent(currentEvent.id);
    draftStatus.textContent = 'This event is now published and visible to attendees.';
    status.textContent = 'Event published.';
  } catch (error) {
    status.textContent = `Could not publish event: ${error.message}`;
    publishButton.disabled = false;
  }
});

api.getCurrentUser().then(({ user }) => {
  if (user.role !== 'organizer') {
    status.textContent = 'An organizer account is required to manage events.';
    eventForm.querySelectorAll('input, button').forEach((control) => {
      control.disabled = true;
    });
  }
}).catch((error) => {
  status.textContent = error.code === 'UNAUTHENTICATED'
    ? 'Sign in with an organizer account to manage events.'
    : `Could not check your account: ${error.message}`;
});
