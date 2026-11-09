export type Setting = {
  key: string;
  value: string | null;
  type: 'TEXTO' | 'NUMERO' | 'BOOLEANO';
  group: string;
  description: string | null;
};

/** Puerto de persistencia de `TD_PARAMETROS`. */
export abstract class SettingsRepository {
  abstract list(): Promise<Setting[]>;
  abstract find(key: string): Promise<Setting | null>;
  abstract updateValue(key: string, value: string): Promise<void>;
}
