import type { Me } from '../../api/me';

export type HomePath = '/admin' | '/supervisor' | '/contaduria' | '/profesor' | '/alumno' | '/no-access';

/** Única decisión de "dónde vive" cada rol: su portal de inicio. */
export function homePathOf(me: Me): HomePath {
  switch (me.role) {
    case 'ADMINISTRADOR':
      return '/admin';
    case 'SUPERVISOR':
      return '/supervisor';
    case 'CONTADURIA':
      return '/contaduria';
    case 'PROFESOR':
      return '/profesor';
    case 'ALUMNO':
      return '/alumno';
    default:
      return '/no-access';
  }
}
