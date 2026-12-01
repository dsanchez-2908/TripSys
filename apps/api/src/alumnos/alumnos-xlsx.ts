import ExcelJS from 'exceljs';
import type { Alumno } from './alumnos.repository.js';

const COLUMNS: Array<{ header: string; width: number; value: (alumno: Alumno) => string | Date | null }> = [
  { header: 'Apellido', width: 22, value: (a) => a.apellido },
  { header: 'Nombre', width: 22, value: (a) => a.nombre },
  { header: 'DNI', width: 14, value: (a) => a.dni },
  { header: 'Email', width: 32, value: (a) => a.email },
  { header: 'Teléfono', width: 18, value: (a) => a.telefono },
  { header: 'Usuario', width: 20, value: (a) => a.username },
  { header: 'Estado', width: 12, value: (a) => (a.estado === 'ACTIVO' ? 'Activo' : 'Inactivo') },
  { header: 'Fecha de nacimiento', width: 18, value: (a) => a.nacimiento },
  { header: 'Género', width: 14, value: (a) => a.genero },
  { header: 'Nacionalidad', width: 18, value: (a) => a.nacionalidad },
  { header: 'Domicilio', width: 30, value: (a) => a.domicilio },
  { header: 'Localidad', width: 20, value: (a) => a.localidad },
  { header: 'Provincia', width: 20, value: (a) => a.provincia },
  { header: 'País', width: 16, value: (a) => a.pais },
  { header: 'Perfil completo', width: 16, value: (a) => (a.perfilCompleto ? 'Sí' : 'No') },
  { header: 'Fecha de alta', width: 16, value: (a) => a.createdAt },
];

const isoDay = (value: string): string => value.slice(0, 10).split('-').reverse().join('/');

/** Planilla .xlsx con los datos principales de los alumnos (encabezado fijo, filtro y columnas dimensionadas). */
export async function alumnosToXlsx(alumnos: Alumno[]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'TipSys';
  const sheet = workbook.addWorksheet('Alumnos', { views: [{ state: 'frozen', ySplit: 1 }] });
  sheet.columns = COLUMNS.map((column) => ({ header: column.header, width: column.width }));

  for (const alumno of alumnos) {
    sheet.addRow(
      COLUMNS.map((column) => {
        const value = column.value(alumno);
        if (value === null) return '';
        // Texto plano: evita que Excel interprete un valor como fórmula o pierda ceros del documento.
        const text = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value) ? isoDay(value) : String(value);
        return /^[=+\-@]/.test(text) ? `'${text}` : text;
      }),
    );
  }

  const header = sheet.getRow(1);
  header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0061B2' } };
  header.alignment = { vertical: 'middle' };
  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: COLUMNS.length } };

  return Buffer.from(await workbook.xlsx.writeBuffer());
}
