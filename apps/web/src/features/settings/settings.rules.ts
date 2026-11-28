import type { Setting, SettingGroup } from '../../api/settings';

/** Orden y rótulo de las pestañas de Configuración. */
export const GROUP_LABELS: Record<SettingGroup, string> = {
  SEGURIDAD: 'Seguridad',
  PAGOS: 'Pagos',
  INSCRIPCIONES: 'Inscripciones',
  ARCHIVOS: 'Archivos',
  EMAIL: 'Email',
};

const GROUP_ORDER = Object.keys(GROUP_LABELS);

export type SettingsGroupTab = { group: string; label: string; settings: Setting[] };

/** Agrupa los parámetros por `group` en el orden de las pestañas; un grupo desconocido va al final. */
export function groupSettings(settings: Setting[]): SettingsGroupTab[] {
  const byGroup = new Map<string, Setting[]>();
  for (const setting of settings) {
    byGroup.set(setting.group, [...(byGroup.get(setting.group) ?? []), setting]);
  }
  const rank = (group: string) => {
    const index = GROUP_ORDER.indexOf(group);
    return index === -1 ? GROUP_ORDER.length : index;
  };
  return [...byGroup.entries()]
    .sort(([a], [b]) => rank(a) - rank(b))
    .map(([group, items]) => ({
      group,
      label: GROUP_LABELS[group as SettingGroup] ?? group,
      settings: items,
    }));
}

/** Valor del campo: los parámetros sin valor se editan como texto vacío. */
export const settingValueOf = (setting: Setting): string => setting.value ?? '';

/** Los booleanos se guardan como 'true' / 'false'. */
export const isTruthy = (value: string): boolean => value === 'true';

type SettingMeta = { label: string; help: string };

/** Etiqueta y ayuda de los parámetros que se editan seguido; el resto muestra su clave y descripción. */
const SETTING_META: Record<string, SettingMeta> = {
  'pago.alias': {
    label: 'Alias',
    help: 'Alias bancario de la cuenta. Los alumnos lo ven al informar un pago por transferencia.',
  },
  'pago.cbu': {
    label: 'CBU',
    help: '22 dígitos, sin espacios ni guiones (o vacío). Los alumnos lo ven al informar un pago por transferencia.',
  },
  'pago.titular': {
    label: 'Titular de la cuenta',
    help: 'Opcional. Los alumnos lo ven al informar un pago por transferencia.',
  },
  'pago.banco': {
    label: 'Banco',
    help: 'Opcional. Los alumnos lo ven al informar un pago por transferencia.',
  },
  'clave.horasPlazoProvisoria': {
    label: 'Plazo de la clave provisoria (horas)',
    help: 'Horas que tiene un usuario nuevo, o con la clave restablecida, para ingresar y elegir su clave definitiva. Vencido el plazo se bloquea (0 = sin plazo).',
  },
};

export const settingMetaOf = (setting: Setting): SettingMeta | null => SETTING_META[setting.key] ?? null;

/** Controles previos al envío para los parámetros con formato fijo; el API vuelve a validar. */
export function validateSettingKey(key: string, value: string): string | null {
  if (key === 'pago.cbu' && value.trim() !== '' && !/^\d{22}$/.test(value.trim())) {
    return 'El CBU debe tener 22 dígitos, sin espacios ni guiones';
  }
  return null;
}

