import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import type { SelectOption } from '../catalogs/catalogs.queries';
import { edicionesQueryOptions } from './ediciones.queries';

/**
 * Opciones de propuesta y edición para los autocompletes de búsqueda avanzada. Salen del listado de
 * ediciones (lo puede leer Contaduría; `GET /propuestas` no).
 */
export function useEdicionPropuestaOptions(): {
  propuestas: SelectOption[];
  ediciones: SelectOption[];
  loading: boolean;
} {
  const { data, isLoading } = useQuery(edicionesQueryOptions);

  return useMemo(() => {
    const ediciones = data ?? [];
    const byPropuesta = new Map<number, string>();
    for (const edicion of ediciones) byPropuesta.set(edicion.propuestaId, edicion.propuesta);
    const sort = (a: SelectOption, b: SelectOption) => a.label.localeCompare(b.label, 'es');
    return {
      loading: isLoading,
      propuestas: [...byPropuesta].map(([id, label]) => ({ value: String(id), label })).sort(sort),
      ediciones: ediciones
        .map((edicion) => ({
          value: String(edicion.id),
          label: `${edicion.propuesta} · ${edicion.nombre}`,
        }))
        .sort(sort),
    };
  }, [data, isLoading]);
}
