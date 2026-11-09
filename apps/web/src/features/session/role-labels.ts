import type { Role } from '../../api/me';

export const ROLE_LABELS: Record<Role, string> = {
  ADMINISTRADOR: 'Administrador',
  SUPERVISOR: 'Supervisor',
  CONTADURIA: 'Contaduría',
  PROFESOR: 'Profesor',
  ALUMNO: 'Alumno',
};
