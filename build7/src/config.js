const port = process.env.PORT === undefined ? 3000 : Number(process.env.PORT);
const authTokenSecret = process.env.AUTH_TOKEN_SECRET;

if (!Number.isInteger(port) || port < 0 || port > 65535) {
  throw new RangeError('PORT must be an integer from 0 to 65535');
}

if (typeof authTokenSecret !== 'string' || authTokenSecret.length < 32) {
  throw new Error('AUTH_TOKEN_SECRET must contain at least 32 characters');
}

export const config = Object.freeze({ port, authTokenSecret });
