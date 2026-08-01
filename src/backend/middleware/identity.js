import { httpError } from '../httpError.js';

//Resolves the actor's identity from the `X-User-Id` header.
export function createIdentityMiddleware(launchService) {
  return function identity(req, _res, next) {
    const userId = req.get('X-User-Id');
    if (!userId) {
      return next(httpError(401, 'UNAUTHENTICATED', 'Missing X-User-Id header: pick a user from the panel header.'));
    }

    const user = launchService.findUser(userId);
    if (!user) {
      return next(httpError(404, 'USER_NOT_FOUND', `User ${userId} does not exist.`));
    }

    req.actor = { id: user.id, name: user.name, role: user.role, avatar_color: user.avatar_color };
    return next();
  };
}
