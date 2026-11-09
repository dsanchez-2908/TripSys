import type { Request } from 'express';
import type { CurrentUser } from '../users/current-user.js';

/** Request tras `JwtAuthGuard` (`userId`) y `CurrentUserGuard` (`currentUser`). */
export type AuthenticatedRequest = Request & {
  userId: number;
  currentUser: CurrentUser;
};
