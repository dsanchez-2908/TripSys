/**
 * Catálogos configurables (tablas de valores editables por el Administrador).
 * Cada definición mapea un recurso de la API a su tabla y a sus campos propios.
 */
export type CatalogField = {
  key: string;
  column: string;
  kind: 'bool' | 'number' | 'text';
  nullable?: boolean;
};

export type CatalogDefinition = {
  table: string;
  idColumn: string;
  nameColumn: string;
  /** Sin columna de activo, el catálogo es fijo (solo lectura). */
  activeColumn: string | null;
  fields: CatalogField[];
  label: string;
};

export const CATALOGS = {
  'tipos-propuesta': {
    table: 'TD_TIPOS_PROPUESTA',
    idColumn: 'cdTipoPropuesta',
    nameColumn: 'dsTipoPropuesta',
    activeColumn: 'snActivo',
    fields: [],
    label: 'Tipos de propuesta',
  },
  modalidades: {
    table: 'TD_MODALIDADES',
    idColumn: 'cdModalidad',
    nameColumn: 'dsModalidad',
    activeColumn: null,
    fields: [],
    label: 'Modalidades',
  },
  duraciones: {
    table: 'TD_DURACIONES',
    idColumn: 'cdDuracion',
    nameColumn: 'dsDuracion',
    activeColumn: 'snActivo',
    fields: [],
    label: 'Duraciones',
  },
  'medios-pago': {
    table: 'TD_MEDIOS_PAGO',
    idColumn: 'cdMedioPago',
    nameColumn: 'dsMedioPago',
    activeColumn: 'snActivo',
    fields: [
      { key: 'requiereComprobante', column: 'snRequiereComprobante', kind: 'bool' },
      { key: 'soloManual', column: 'snSoloManual', kind: 'bool' },
    ],
    label: 'Medios de pago',
  },
  'estados-asistencia': {
    table: 'TD_ESTADOS_ASISTENCIA',
    idColumn: 'cdEstadoAsistencia',
    nameColumn: 'dsEstadoAsistencia',
    activeColumn: 'snActivo',
    fields: [{ key: 'cuentaFalta', column: 'snCuentaFalta', kind: 'bool' }],
    label: 'Estados de asistencia',
  },
  'condiciones-fiscales': {
    table: 'TD_CONDICIONES_FISCALES',
    idColumn: 'cdCondicionFiscal',
    nameColumn: 'dsCondicionFiscal',
    activeColumn: 'snActivo',
    fields: [],
    label: 'Condiciones fiscales',
  },
  becas: {
    table: 'TD_BECAS',
    idColumn: 'cdBeca',
    nameColumn: 'dsBeca',
    activeColumn: 'snActivo',
    fields: [
      { key: 'porcentaje', column: 'nuPorcentaje', kind: 'number', nullable: true },
      { key: 'monto', column: 'nuMonto', kind: 'number', nullable: true },
    ],
    label: 'Becas y descuentos',
  },
} as const satisfies Record<string, CatalogDefinition>;

export type CatalogName = keyof typeof CATALOGS;

export function isCatalogName(name: string): name is CatalogName {
  return name in CATALOGS;
}

export type CatalogItem = {
  id: number;
  nombre: string;
  activo: boolean;
} & Record<string, string | number | boolean | null>;
