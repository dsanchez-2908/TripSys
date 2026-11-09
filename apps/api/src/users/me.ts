import type { CurrentUser } from './current-user.js';
import type { Role } from './roles.js';

/** Lo que ve el SPA de la sesión (`GET /me`). */
export type Me = {
  id: number;
  username: string;
  nombre: string;
  apellido: string;
  email: string | null;
  role: Role;
  mustChangePassword: boolean;
  profesorId: number | null;
  alumnoId: number | null;
};

export function toMe(user: CurrentUser): Me {
  return {
    id: user.id,
    username: user.username,
    nombre: user.nombre,
    apellido: user.apellido,
    email: user.email,
    role: user.role,
    mustChangePassword: user.mustChangePassword,
    profesorId: user.profesorId,
    alumnoId: user.alumnoId,
  };
}
