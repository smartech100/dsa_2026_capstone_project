import * as api from '../api.js';
import { clearSession, getToken, saveSession } from '../session.js';
import { el } from '../ui.js';

const status = document.querySelector('#page-status');

function destination(role) {
  return role === 'organizer' ? '/organizer.html' : role === 'attendee' ? '/tickets.html' : '/';
}

function formData(form) {
  return Object.fromEntries(new FormData(form));
}

function connectForm(form, operation) {
  const button = form.querySelector('button[type="submit"]');
  const error = form.querySelector('[role="alert"]');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    button.disabled = true;
    error.textContent = '';
    status.textContent = 'Signing you in…';
    try {
      const result = await operation(formData(form));
      saveSession(result);
      location.assign(destination(result.user.role));
    } catch (failure) {
      status.textContent = '';
      error.textContent = failure.code === 'INVALID_CREDENTIALS'
        ? 'Email or password is incorrect.'
        : failure.message;
    } finally {
      button.disabled = false;
    }
  });
}

connectForm(document.querySelector('#login-form'), api.login);
connectForm(document.querySelector('#signup-form'), api.signup);

if (getToken()) {
  status.textContent = 'Checking your session…';
  api.getCurrentUser().then(({ user }) => {
    location.assign(destination(user.role));
  }).catch((error) => {
    clearSession();
    status.textContent = error.message;
  });
}
