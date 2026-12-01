-- TipSys · Etapa 1 · Datos iniciales (re-ejecutable: INSERT IGNORE / ON DUPLICATE KEY).
USE `__DB__`;
-- GO

INSERT IGNORE INTO TD_ROLES (dsCodigo, dsRol) VALUES
  ('ADMINISTRADOR', 'Administrador'),
  ('SUPERVISOR', 'Supervisor'),
  ('ALUMNO', 'Alumno'),
  ('PROFESOR', 'Profesor'),
  ('CONTADURIA', 'Contaduría');

INSERT IGNORE INTO TD_TIPOS_PROPUESTA (dsTipoPropuesta) VALUES
  ('Curso'), ('Especialización'), ('Campus'), ('Taller'), ('Seminario');

INSERT IGNORE INTO TD_MODALIDADES (dsModalidad) VALUES ('Presencial'), ('Virtual'), ('Mixta');

INSERT IGNORE INTO TD_DURACIONES (dsDuracion) VALUES
  ('Corta'), ('Larga'), ('Intensiva'), ('Campus'), ('Taller');

INSERT IGNORE INTO TD_MEDIOS_PAGO (dsMedioPago, snRequiereComprobante, snSoloManual) VALUES
  ('Transferencia bancaria', 1, 0),
  ('Pago electrónico / billetera virtual', 1, 0),
  ('Efectivo', 0, 1),
  ('Tarjeta (en persona)', 0, 1);

INSERT IGNORE INTO TD_ESTADOS_ASISTENCIA (dsEstadoAsistencia, snCuentaFalta) VALUES
  ('Presente', 0),
  ('Ausente', 1),
  ('Ausente con justificación', 0),
  ('Tarde', 0);

INSERT IGNORE INTO TD_CONDICIONES_FISCALES (dsCondicionFiscal) VALUES
  ('Consumidor final'), ('Responsable inscripto'), ('Monotributista'), ('Exento');

INSERT IGNORE INTO TD_BECAS (dsBeca, nuPorcentaje, nuMonto) VALUES
  ('Beca 25%', 25.00, NULL),
  ('Beca 50%', 50.00, NULL),
  ('Beca 100%', 100.00, NULL);

INSERT IGNORE INTO TD_TIPOS_EVENTO_PARTICIPACION (dsTipoEvento) VALUES ('Asistencia presencial');

INSERT INTO TD_PARAMETROS (dsClave, dsValor, dsTipo, dsGrupo, dsDescripcion) VALUES
  ('clave.longitudMinima', '10', 'NUMERO', 'SEGURIDAD', 'Longitud mínima de la clave'),
  ('clave.requiereMayuscula', 'true', 'BOOLEANO', 'SEGURIDAD', 'Exigir al menos una mayúscula'),
  ('clave.requiereNumero', 'true', 'BOOLEANO', 'SEGURIDAD', 'Exigir al menos un número'),
  ('clave.requiereEspecial', 'true', 'BOOLEANO', 'SEGURIDAD', 'Exigir al menos un carácter especial'),
  ('clave.intentosMaximos', '5', 'NUMERO', 'SEGURIDAD', 'Intentos fallidos antes de bloquear el usuario'),
  ('clave.minutosBloqueo', '15', 'NUMERO', 'SEGURIDAD', 'Minutos de bloqueo tras superar los intentos'),
  ('pago.alias', '', 'TEXTO', 'PAGOS', 'Alias bancario al que el alumno transfiere (se muestra al informar el pago)'),
  ('pago.cbu', '', 'TEXTO', 'PAGOS', 'CBU (22 dígitos) al que el alumno transfiere'),
  ('pago.titular', '', 'TEXTO', 'PAGOS', 'Titular de la cuenta (opcional)'),
  ('pago.banco', '', 'TEXTO', 'PAGOS', 'Banco de la cuenta (opcional)'),
  ('clave.horasPlazoProvisoria', '24', 'NUMERO', 'SEGURIDAD', 'Horas que tiene un usuario nuevo (o con clave restablecida) para ingresar y elegir su clave definitiva; vencido el plazo se bloquea (0 = sin plazo)'),
  ('clave.minutosVencimientoRecuperacion', '60', 'NUMERO', 'SEGURIDAD', 'Minutos de validez del enlace de recuperación de clave'),
  ('beca.emailsEvaluadores', '', 'TEXTO', 'INSCRIPCIONES', 'Emails que reciben las solicitudes de beca (separados por coma). Vacío = usuarios Administrador y Supervisor'),
  ('consulta.emailsResponsables', '', 'TEXTO', 'INSCRIPCIONES', 'Emails que reciben las consultas de los alumnos sobre una propuesta (separados por coma). Vacío = usuarios Administrador y Supervisor'),
  ('consulta.maxPendientesPorAlumno', '3', 'NUMERO', 'INSCRIPCIONES', 'Consultas sin responder que un alumno puede tener a la vez en una misma edición (0 = sin límite)'),
  ('pago.toleranciaDias', '5', 'NUMERO', 'PAGOS', 'Días de gracia para pagar una cuota vencida antes de deshabilitar la cursada'),
  ('cupo.reservaDias', '3', 'NUMERO', 'INSCRIPCIONES', 'Días que se reserva un lugar a la espera del pago (0 = sin vencimiento)'),
  ('archivos.tamanoMaximoMB', '10', 'NUMERO', 'ARCHIVOS', 'Tamaño máximo de un comprobante'),
  ('archivos.extensionesPermitidas', 'pdf,jpg,jpeg,png', 'TEXTO', 'ARCHIVOS', 'Extensiones permitidas, separadas por coma'),
  ('email.destinatariosPagos', '', 'TEXTO', 'EMAIL', 'Emails de Administración/Contaduría que reciben los avisos de pago (separados por coma). Vacío = usuarios con esos roles'),
  ('smtp.host', '', 'TEXTO', 'EMAIL', 'Servidor SMTP (vacío = el envío queda en el log)'),
  ('smtp.puerto', '587', 'NUMERO', 'EMAIL', 'Puerto SMTP'),
  ('smtp.usuario', '', 'TEXTO', 'EMAIL', 'Usuario SMTP (la clave viene de la variable SMTP_PASSWORD)'),
  ('smtp.ssl', 'false', 'BOOLEANO', 'EMAIL', 'Conexión segura directa (SSL/TLS)'),
  ('smtp.remitente', 'no-responder@escuelatip.com.ar', 'TEXTO', 'EMAIL', 'Dirección de remitente')
ON DUPLICATE KEY UPDATE dsDescripcion = VALUES(dsDescripcion), dsGrupo = VALUES(dsGrupo), dsTipo = VALUES(dsTipo);
