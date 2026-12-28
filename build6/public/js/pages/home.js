import * as api from '../api.js';
import { clear, el, formatDate, formatMoney } from '../ui.js';

const form = document.querySelector('#filters');
const list = document.querySelector('#events');
const status = document.querySelector('#status');
const citySelect = document.querySelector('#city');
let latestLoad = 0;

function readFilters() {
  const data = new FormData(form);
  const maximumDalasis = data.get('maxPrice');
  return {
    q: data.get('q'),
    city: data.get('city'),
    sort: data.get('sort'),
    maxPriceCents: maximumDalasis === '' ? undefined : Math.round(Number(maximumDalasis) * 100),
  };
}

function eventCard(event) {
  const left = event.tiers.reduce((total, item) => total + item.seatsLeft, 0);
  const prices = event.tiers.map((item) => item.priceCents);
  return el('li', { class: 'card' }, [
    el('p', { class: 'eyebrow', text: event.city }),
    el('h2', {}, [el('a', { href: `/event.html?id=${encodeURIComponent(event.id)}`, text: event.title })]),
    el('p', { class: 'meta', text: event.venue }),
    el('p', { class: 'meta', text: formatDate(event.startsAt) }),
    el('p', { class: 'price', text: `From ${formatMoney(Math.min(...prices))}` }),
    left === 0
      ? el('p', { class: 'badge badge-soldout', text: 'Sold out' })
      : el('p', { class: 'meta', text: `${left} seats left` }),
  ]);
}

async function load() {
  const loadId = ++latestLoad;
  status.textContent = 'Loading events…';
  clear(list);
  try {
    const { events } = await api.listEvents(readFilters());
    if (loadId !== latestLoad) return;
    status.textContent = events.length
      ? `${events.length} event(s) found`
      : 'No events match. Try changing the filters.';
    list.append(...events.map(eventCard));
  } catch (error) {
    if (loadId === latestLoad) status.textContent = `Could not load events: ${error.message}`;
  }
}

async function initialize() {
  try {
    const { events } = await api.listEvents();
    const cities = [...new Set(events.map((event) => event.city))].sort();
    citySelect.append(...cities.map((city) => el('option', { value: city, text: city })));
    await load();
  } catch (error) {
    status.textContent = `Could not initialize event browsing: ${error.message}`;
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  load();
});
for (const name of ['city', 'sort']) {
  document.querySelector(`#${name}`).addEventListener('change', load);
}

initialize();
