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
