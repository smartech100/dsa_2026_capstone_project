import { requireUser } from '../http/guards.js';

function sendJson(response, status, value) {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(value));
}

export function registerAuthRoutes(router, { service, tokenSecret }) {
  router.add('POST', '/api/auth/signup', async (request, response) => {
    const result = await service.signup(request.body);
    sendJson(response, 201, result);
  });

  router.add('POST', '/api/auth/login', async (request, response) => {
    const result = await service.login(request.body);
    sendJson(response, 200, result);
  });

  router.get('/api/auth/me', async (request, response) => {
    const claims = requireUser(request, tokenSecret);
    const user = await service.getUser(claims.sub);
    sendJson(response, 200, { user });
  });
}
