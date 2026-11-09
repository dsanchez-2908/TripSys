import { apiFetch } from './http';

export type SettingType = 'TEXTO' | 'NUMERO' | 'BOOLEANO';

export type SettingGroup = 'SEGURIDAD' | 'PAGOS' | 'INSCRIPCIONES' | 'ARCHIVOS' | 'EMAIL';

export type Setting = {
  key: string;
  value: string | null;
  type: SettingType;
  group: SettingGroup;
  description: string | null;
};

export function listSettings(): Promise<Setting[]> {
  return apiFetch<Setting[]>('/parametros');
}

export function updateSetting(key: string, value: string): Promise<Setting> {
  return apiFetch<Setting>(`/parametros/${encodeURIComponent(key)}`, {
    method: 'PUT',
    body: { value },
  });
}
