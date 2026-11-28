import { StateChip } from '../../components/StateChip';
import type { Cupo } from '../../api/portal-alumno';

/** El alumno solo sabe si hay lugar: nunca se muestran cupos ni cantidades. */
export function CupoChip({ cupo }: { cupo: Cupo }) {
  return cupo === 'DISPONIBLE' ? (
    <StateChip tone="success" label="Lugares disponibles" />
  ) : (
    <StateChip tone="neutral" label="Sin cupo disponible" />
  );
}
