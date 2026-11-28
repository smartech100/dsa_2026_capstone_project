// DOM helpers keep event content as text rather than interpreting it as HTML.
export function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = String(value);
    else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2), value);
    else if (value === true) node.setAttribute(key, '');
    else node.setAttribute(key, String(value));
  }
  const items = [].concat(children).filter((child) => child !== null && child !== undefined && child !== false);
  node.append(...items);
  return node;
}

export function clear(node) {
  node.replaceChildren();
}

// API fields retain their cents names; for this Gambian demo the integer unit is bututs.
export function formatMoney(bututs) {
  if (!Number.isSafeInteger(bututs) || bututs < 0) throw new RangeError('Price must be a non-negative whole number of bututs');
  const dalasis = bututs / 100;
  return `D${dalasis.toLocaleString('en-GM', {
    minimumFractionDigits: bututs % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDate(isoDate) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'Date to be announced';
  return date.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Banjul' });
}

export function formatCountdown(totalSeconds) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}
