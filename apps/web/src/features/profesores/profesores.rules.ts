import type { Role } from '../../api/me';

/** Solo Administración da de alta, edita, activa y restablece claves de profesores. */
export const canManageProfesores = (role: Role): boolean => role === 'ADMINISTRADOR';
