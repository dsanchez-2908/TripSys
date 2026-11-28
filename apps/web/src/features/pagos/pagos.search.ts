import type { PagoEstado, PagoFilter } from '../../api/pagos';
import type { SearchField, SearchValues } from '../../components/AdvancedSearchPanel';
import {
  booleanOrUndefined,
  idOrUndefined,
  numberOrUndefined,
  textOrUndefined,
  withoutEmpty,
} from '../../lib/search-filters';
import type { SelectOption } from '../catalogs/catalogs.queries';
import { PAGO_LABELS } from '../status/StatusChips';

type Options = {
  propuestas: SelectOption[];
  ediciones: SelectOption[];
  mediosPago: SelectOption[];
  loading: boolean;
};

export function pagoSearchFields({ propuestas, ediciones, mediosPago, loading }: Options): SearchField[] {
  return [
    { type: 'dateRange', fromKey: 'desde', toKey: 'hasta', label: 'Fecha de pago' },
    {
      type: 'select',
      key: 'estado',
      label: 'Estado',
      options: (Object.keys(PAGO_LABELS) as PagoEstado[]).map((value) => ({
        value,
        label: PAGO_LABELS[value],
      })),
    },
    { type: 'text', key: 'alumno', label: 'Alumno (nombre o DNI)' },
    { type: 'autocomplete', key: 'propuestaId', label: 'Propuesta', options: propuestas, loading },
    { type: 'autocomplete', key: 'edicionId', label: 'Edición', options: ediciones, loading },
    { type: 'select', key: 'medioPagoId', label: 'Medio de pago', options: mediosPago },
    { type: 'numberRange', fromKey: 'importeDesde', toKey: 'importeHasta', label: 'Importe', money: true },
    { type: 'boolean', key: 'solicitaFactura', label: 'Solicita factura' },
    {
      type: 'select',
      key: 'facturaEstado',
      label: 'Estado de la factura',
      options: [
        { value: 'SIN_SOLICITUD', label: 'Sin solicitud' },
        { value: 'PENDIENTE', label: 'Pendiente' },
        { value: 'GESTIONADA', label: 'Gestionada' },
      ],
    },
    {
      type: 'boolean',
      key: 'manual',
      label: 'Origen',
      trueLabel: 'Registrado en persona',
      falseLabel: 'Informado por el alumno',
    },
  ];
}

const isEstado = (value: string | undefined): value is PagoEstado =>
  value === 'PENDIENTE' || value === 'APROBADO' || value === 'RECHAZADO';

const isFacturaEstado = (value: string | undefined): value is NonNullable<PagoFilter['facturaEstado']> =>
  value === 'SIN_SOLICITUD' || value === 'PENDIENTE' || value === 'GESTIONADA';

export function toPagoFilter(values: SearchValues): PagoFilter {
  return withoutEmpty<PagoFilter>({
    desde: textOrUndefined(values.desde),
    hasta: textOrUndefined(values.hasta),
    estado: isEstado(values.estado) ? values.estado : undefined,
    alumno: textOrUndefined(values.alumno),
    propuestaId: idOrUndefined(values.propuestaId),
    edicionId: idOrUndefined(values.edicionId),
    medioPagoId: idOrUndefined(values.medioPagoId),
    importeDesde: numberOrUndefined(values.importeDesde),
    importeHasta: numberOrUndefined(values.importeHasta),
    solicitaFactura: booleanOrUndefined(values.solicitaFactura),
    facturaEstado: isFacturaEstado(values.facturaEstado) ? values.facturaEstado : undefined,
    manual: booleanOrUndefined(values.manual),
  });
}
