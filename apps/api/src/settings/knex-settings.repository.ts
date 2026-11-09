import { Injectable } from '@nestjs/common';
import { KnexConnection } from '../database/transactions.js';
import { type Setting, SettingsRepository } from './settings.repository.js';

type SettingRow = {
  dsClave: string;
  dsValor: string | null;
  dsTipo: Setting['type'];
  dsGrupo: string;
  dsDescripcion: string | null;
};

@Injectable()
export class KnexSettingsRepository extends SettingsRepository {
  constructor(private readonly connection: KnexConnection) {
    super();
  }

  async list(): Promise<Setting[]> {
    const rows = await this.connection.current()('TD_PARAMETROS').orderBy(['dsGrupo', 'dsClave']);
    return rows.map(toSetting);
  }

  async find(key: string): Promise<Setting | null> {
    const row = await this.connection.current()('TD_PARAMETROS').where({ dsClave: key }).first();
    return row ? toSetting(row) : null;
  }

  async updateValue(key: string, value: string): Promise<void> {
    await this.connection.current()('TD_PARAMETROS').where({ dsClave: key }).update({ dsValor: value });
  }
}

function toSetting(row: SettingRow): Setting {
  return {
    key: row.dsClave,
    value: row.dsValor,
    type: row.dsTipo,
    group: row.dsGrupo,
    description: row.dsDescripcion,
  };
}
