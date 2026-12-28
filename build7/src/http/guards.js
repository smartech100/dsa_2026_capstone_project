import { DomainError } from '../domain/errors.js';
import { verifyToken } from '../lib/token.js';

export function requireUser(request, secret) {
  const authorization = request.headers.authorization;
  const match = typeof authorization === 'string' && /^Bearer ([^\s]+)$/i.exec(authorization);
  if (!match) {
    throw new DomainError('UNAUTHENTICATED', 'A valid bearer token is required');
  }
  return verifyToken(match[1], secret);
}

export function requireRole(request, secret, ...roles) {
  const user = requireUser(request, secret);
  if (!roles.includes(user.role)) {
    throw new DomainError('FORBIDDEN', 'Your role cannot perform this action');
  }
  return user;
}
