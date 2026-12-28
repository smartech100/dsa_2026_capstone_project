import { DomainError, assertValid } from '../domain/errors.js';
import { newId } from '../domain/ids.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import { signToken } from '../lib/token.js';

const ROLES = new Set(['attendee', 'organizer', 'staff']);
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INVALID_CREDENTIALS = 'Email or password is incorrect';
const DUMMY_PASSWORD_HASH = hashPassword('nonexistent-account-password');

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function publicUser(user) {
  return { id: user.id, email: user.email, role: user.role, createdAt: user.createdAt };
}

export function createAuthService(repository, { secret, tokenOptions } = {}) {
  assertValid(repository && typeof repository.createUser === 'function'
    && typeof repository.getUserByEmail === 'function'
    && typeof repository.getUserById === 'function',
  'An authentication repository is required');
  assertValid(typeof secret === 'string' && secret.length >= 32,
    'AUTH_TOKEN_SECRET must contain at least 32 characters');

  function issue(user) {
    return {
      user: publicUser(user),
      token: signToken({ sub: user.id, role: user.role }, secret, tokenOptions)
    };
  }

  return {
    async signup(input) {
      assertValid(isRecord(input), 'Signup details must be a JSON object');
      const { email, password } = input;
      const role = input.role ?? 'attendee';
      assertValid(typeof email === 'string' && EMAIL_PATTERN.test(email.trim()),
        'A valid email address is required');
      assertValid(typeof password === 'string' && password.length >= 8,
        'Password must be at least 8 characters long');
      assertValid(ROLES.has(role), 'Role must be attendee, organizer or staff');

      const normalizedEmail = email.trim().toLowerCase();
      const passwordHash = await hashPassword(password);
      const user = {
        id: newId(),
        email: normalizedEmail,
        passwordHash,
        role,
        createdAt: new Date().toISOString()
      };
      try {
        await repository.createUser(user);
      } catch (error) {
        if (error.code === 'EMAIL_TAKEN') throw error;
        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE' || error.code === 'ERR_SQLITE_CONSTRAINT_UNIQUE') {
          throw new DomainError('EMAIL_TAKEN', 'An account with this email already exists');
        }
        throw error;
      }
      return issue(user);
    },

    async login(input) {
      assertValid(isRecord(input), 'Login details must be a JSON object');
      const { email, password } = input;
      assertValid(typeof email === 'string' && typeof password === 'string',
        'Email and password are required');
      const user = await repository.getUserByEmail(email.trim().toLowerCase());
      const passwordHash = user?.passwordHash ?? await DUMMY_PASSWORD_HASH;
      if (!(await verifyPassword(password, passwordHash)) || !user) {
        throw new DomainError('INVALID_CREDENTIALS', INVALID_CREDENTIALS);
      }
      return issue(user);
    },

    async getUser(id) {
      const user = await repository.getUserById(id);
      if (!user) throw new DomainError('UNAUTHENTICATED', 'A valid bearer token is required');
      return publicUser(user);
    }
  };
}
