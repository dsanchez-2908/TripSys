/** Cupo opcional: `null` es «sin límite de lugares» (no hay porcentaje, barra ni lista de espera). */
export const SIN_LIMITE = 'Sin límite';

export const cupoText = (cupoMaximo: number | null): string =>
  cupoMaximo === null ? SIN_LIMITE : String(cupoMaximo);

/** «12 / 30», o «12 / Sin límite» cuando no hay tope. */
export const ocupacionText = (ocupados: number, cupoMaximo: number | null): string =>
  `${ocupados} / ${cupoText(cupoMaximo)}`;

/** Lugares libres: la cantidad, o «Sin límite». */
export const disponiblesText = (disponibles: number | null): string =>
  disponibles === null ? SIN_LIMITE : String(disponibles);

/** «5 lugares libres» / «Sin límite de lugares». */
export const lugaresLibresText = (disponibles: number | null): string =>
  disponibles === null
    ? 'Sin límite de lugares'
    : `${disponibles} ${disponibles === 1 ? 'lugar libre' : 'lugares libres'}`;
