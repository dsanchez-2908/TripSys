import type { ProfesorFilter } from '../../api/profesores';
import type { SearchField, SearchValues } from '../../components/AdvancedSearchPanel';
import {
  booleanOrUndefined,
  idOrUndefined,
  textOrUndefined,
  withoutEmpty,
} from '../../lib/search-filters';
import type { SelectOption } from '../catalogs/catalogs.queries';

type Options = { propuestas: SelectOption[]; ediciones: SelectOption[]; loading: boolean };

export function profesorSearchFields({ propuestas, ediciones, loading }: Options): SearchField[] {
  return [
    { type: 'text', key: 'nombre', label: 'Nombre' },
    { type: 'text', key: 'apellido', label: 'Apellido' },
    { type: 'text', key: 'dni', label: 'DNI' },
    { type: 'text', key: 'email', label: 'Email' },
    { type: 'text', key: 'telefono', label: 'Teléfono' },
    { type: 'text', key: 'usuario', label: 'Usuario' },
    { type: 'text', key: 'especialidad', label: 'Especialidad' },
    {
      type: 'boolean',
      key: 'activo',
      label: 'Estado',
      trueLabel: 'Activo',
      falseLabel: 'Inactivo',
    },
    { type: 'dateRange', fromKey: 'altaDesde', toKey: 'altaHasta', label: 'Fecha de alta' },
    {
      type: 'autocomplete',
      key: 'propuestaId',
      label: 'Dicta en la propuesta',
      options: propuestas,
      loading,
    },
    {
      type: 'autocomplete',
      key: 'edicionId',
      label: 'Dicta en la edición',
      options: ediciones,
      loading,
    },
  ];
}

export function toProfesorFilter(values: SearchValues): ProfesorFilter {
  return withoutEmpty<ProfesorFilter>({
    nombre: textOrUndefined(values.nombre),
    apellido: textOrUndefined(values.apellido),
    dni: textOrUndefined(values.dni),
    email: textOrUndefined(values.email),
    telefono: textOrUndefined(values.telefono),
    usuario: textOrUndefined(values.usuario),
    especialidad: textOrUndefined(values.especialidad),
    activo: booleanOrUndefined(values.activo),
    altaDesde: textOrUndefined(values.altaDesde),
    altaHasta: textOrUndefined(values.altaHasta),
    propuestaId: idOrUndefined(values.propuestaId),
    edicionId: idOrUndefined(values.edicionId),
  });
}
