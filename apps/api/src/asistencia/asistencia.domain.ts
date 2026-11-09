export type AttendanceRecord = { cuentaFalta: boolean };

export type AttendanceSummary = {
  clasesDictadas: number;
  registradas: number;
  faltas: number;
  /** Porcentaje de asistencia sobre las clases dictadas (las justificadas no cuentan como falta). */
  porcentajeAsistencia: number | null;
};

/** Resumen de asistencia de un alumno: dominio puro, los estados y si cuentan falta vienen del catálogo. */
export function summarizeAttendance(records: AttendanceRecord[], clasesDictadas: number): AttendanceSummary {
  const faltas = records.filter((record) => record.cuentaFalta).length;
  return {
    clasesDictadas,
    registradas: records.length,
    faltas,
    porcentajeAsistencia: clasesDictadas === 0 ? null : Math.round(((clasesDictadas - faltas) / clasesDictadas) * 1000) / 10,
  };
}

/** Solo se toma asistencia de una clase que ya empezó su día (hoy o antes). */
export function canTakeAttendance(classDate: string, today: string): boolean {
  return classDate <= today;
}
