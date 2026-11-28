import type { AlumnoFilter } from '../../api/alumnos';
import type { SearchField, SearchValues } from '../../components/AdvancedSearchPanel';
import {
  booleanOrUndefined,
  idOrUndefined,
  textOrUndefined,
  withoutEmpty,
} from '../../lib/search-filters';
import type { SelectOption } from '../catalogs/catalogs.queries';
import { GENERO_OPTIONS } from './alumnos.schema';

type Options = { propuestas: SelectOption[]; ediciones: SelectOption[]; loading: boolean };

export function alumnoSearchFields({ propuestas, ediciones, loading }: Options): SearchField[] {
  return [
    { type: 'text', key: 'nombre', label: 'Nombre' },
    { type: 'text', key: 'apellido', label: 'Apellido' },
    { type: 'text', key: 'dni', label: 'DNI' },
    { type: 'text', key: 'email', label: 'Email' },
    { type: 'text', key: 'usuario', label: 'Usuario' },
    { type: 'text', key: 'telefono', label: 'Teléfono' },
    {
      type: 'select',
      key: 'estado',
      label: 'Estado',
      options: [
        { value: 'ACTIVO', label: 'Activo' },
        { value: 'INACTIVO', label: 'Inactivo' },
      ],
    },
    { type: 'text', key: 'localidad', label: 'Localidad' },
    { type: 'text', key: 'provincia', label: 'Provincia' },
    { type: 'text', key: 'pais', label: 'País' },
    { type: 'text', key: 'nacionalidad', label: 'Nacionalidad' },
    {
      type: 'select',
      key: 'genero',
      label: 'Género',
      options: GENERO_OPTIONS.map((value) => ({ value, label: value })),
    },
    {
      type: 'boolean',
      key: 'perfilCompleto',
      label: 'Legajo',
      trueLabel: 'Completo',
      falseLabel: 'Incompleto',
    },
    { type: 'dateRange', fromKey: 'altaDesde', toKey: 'altaHasta', label: 'Fecha de alta' },
    {
      type: 'autocomplete',
      key: 'propuestaId',
      label: 'Inscripto en la propuesta',
      options: propuestas,
      loading,
    },
    {
      type: 'autocomplete',
      key: 'edicionId',
      label: 'Inscripto en la edición',
      options: ediciones,
      loading,
    },
  ];
}

export function toAlumnoFilter(values: SearchValues): AlumnoFilter {
  return withoutEmpty<AlumnoFilter>({
    nombre: textOrUndefined(values.nombre),
    apellido: textOrUndefined(values.apellido),
    dni: textOrUndefined(values.dni),
    email: textOrUndefined(values.email),
    usuario: textOrUndefined(values.usuario),
    telefono: textOrUndefined(values.telefono),
    estado: values.estado === 'ACTIVO' || values.estado === 'INACTIVO' ? values.estado : undefined,
    localidad: textOrUndefined(values.localidad),
    provincia: textOrUndefined(values.provincia),
    pais: textOrUndefined(values.pais),
    nacionalidad: textOrUndefined(values.nacionalidad),
    genero: textOrUndefined(values.genero),
    perfilCompleto: booleanOrUndefined(values.perfilCompleto),
    altaDesde: textOrUndefined(values.altaDesde),
    altaHasta: textOrUndefined(values.altaHasta),
    propuestaId: idOrUndefined(values.propuestaId),
    edicionId: idOrUndefined(values.edicionId),
  });
}
