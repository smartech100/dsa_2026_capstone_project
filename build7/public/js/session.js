const TOKEN_KEY = 'event-ticketing-token';
const USER_KEY = 'event-ticketing-user';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getSessionUser() {
  const value = localStorage.getItem(USER_KEY);
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    clearSession();
    return null;
  }
}

export function saveSession({ token, user }) {
  if (typeof token !== 'string' || !user || typeof user.id !== 'string') {
    throw new TypeError('A token and user are required to save a session');
  }
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}
