-- TipSys · Etapa 1 · Vistas (re-ejecutable: CREATE OR REPLACE).
USE `__DB__`;
-- GO

-- Estado derivado del alumno: Activo si está inscripto (reserva o confirmada) en alguna propuesta.
CREATE OR REPLACE VIEW VW_ALUMNOS_ESTADO AS
SELECT a.cdAlumno,
       CASE WHEN EXISTS (SELECT 1 FROM TD_INSCRIPCIONES i
                         WHERE i.cdAlumno = a.cdAlumno AND i.dsEstado IN ('PENDIENTE_PAGO','CONFIRMADA'))
            THEN 'ACTIVO' ELSE 'INACTIVO' END AS dsEstado
FROM TD_ALUMNOS a;
-- GO

-- Cupo por edición: ocupan lugar las inscripciones con reserva vigente o confirmadas.
-- Cupo máximo NULL = sin límite (cupo y disponibles NULL).
CREATE OR REPLACE VIEW VW_EDICIONES_CUPO AS
SELECT e.cdEdicion,
       e.nuCupoMaximo,
       CAST(COALESCE(SUM(i.dsEstado IN ('PENDIENTE_PAGO','CONFIRMADA')), 0) AS SIGNED) AS nuOcupados,
       CAST(CASE WHEN e.nuCupoMaximo IS NULL THEN NULL
                 ELSE GREATEST(e.nuCupoMaximo - COALESCE(SUM(i.dsEstado IN ('PENDIENTE_PAGO','CONFIRMADA')), 0), 0) END AS SIGNED) AS nuDisponibles,
       CAST(COALESCE(SUM(i.dsEstado = 'LISTA_ESPERA'), 0) AS SIGNED) AS nuEnEspera
FROM TD_EDICIONES e
LEFT JOIN TD_INSCRIPCIONES i ON i.cdEdicion = e.cdEdicion
GROUP BY e.cdEdicion, e.nuCupoMaximo;
-- GO

-- Cupo por oferta de componente (inscripción flexible).
CREATE OR REPLACE VIEW VW_EDICIONES_COMPONENTES_CUPO AS
SELECT ec.cdEdicionComponente,
       ec.nuCupoMaximo,
       CAST(COALESCE(SUM(ic.dsEstado IN ('CONFIRMADA','APROBADA')), 0) AS SIGNED) AS nuOcupados,
       CAST(GREATEST(ec.nuCupoMaximo - COALESCE(SUM(ic.dsEstado IN ('CONFIRMADA','APROBADA')), 0), 0) AS SIGNED) AS nuDisponibles,
       CAST(COALESCE(SUM(ic.dsEstado = 'LISTA_ESPERA'), 0) AS SIGNED) AS nuEnEspera
FROM TD_EDICIONES_COMPONENTES ec
LEFT JOIN TD_INSCRIPCIONES_COMPONENTES ic ON ic.cdEdicionComponente = ec.cdEdicionComponente
GROUP BY ec.cdEdicionComponente, ec.nuCupoMaximo;
-- GO

-- Pago con su alumno, edición, cuota, medio y solicitud de factura (listados de Contaduría y legajo).
CREATE OR REPLACE VIEW VW_PAGOS_DETALLE AS
SELECT p.cdPago,
       p.cdAlumno,
       CONCAT(a.dsApellido, ', ', a.dsNombre) AS dsAlumno,
       a.dsDni,
       p.cdInscripcion,
       e.cdEdicion,
       e.dsEdicion,
       pr.cdPropuesta,
       pr.dsPropuesta,
       p.cdCuota,
       c.nuCuota,
       c.dsConcepto,
       c.nuImporteOriginal AS nuCuotaImporteOriginal,
       p.cdMedioPago,
       m.dsMedioPago,
       p.nuImporte,
       p.fePago,
       p.dsEstado,
       p.snRegistradoManual,
       p.snSolicitaFactura,
       p.dsComprobanteNombre,
       (p.dsComprobanteArchivo IS NOT NULL) AS snTieneComprobante,
       p.cdUsuarioRegistra,
       p.cdUsuarioValida,
       CONCAT(uv.dsApellido, ', ', uv.dsNombre) AS dsUsuarioValida,
       p.feValidacion,
       p.dsMotivoRechazo,
       p.feAlta,
       f.cdSolicitudFactura,
       f.dsEstado AS dsEstadoFactura,
       (f.dsArchivo IS NOT NULL) AS snFacturaDisponible
FROM TD_PAGOS p
JOIN TD_ALUMNOS a ON a.cdAlumno = p.cdAlumno
JOIN TD_INSCRIPCIONES i ON i.cdInscripcion = p.cdInscripcion
JOIN TD_EDICIONES e ON e.cdEdicion = i.cdEdicion
JOIN TD_PROPUESTAS pr ON pr.cdPropuesta = e.cdPropuesta
JOIN TD_MEDIOS_PAGO m ON m.cdMedioPago = p.cdMedioPago
LEFT JOIN TD_CUOTAS c ON c.cdCuota = p.cdCuota
LEFT JOIN TD_USUARIOS uv ON uv.cdUsuario = p.cdUsuarioValida
LEFT JOIN TD_SOLICITUDES_FACTURA f ON f.cdPago = p.cdPago;
-- GO

-- Cuotas aún sin pagar con su alumno y edición (la condición de vencimiento/tolerancia la calcula el dominio).
CREATE OR REPLACE VIEW VW_CUOTAS_PENDIENTES AS
SELECT c.cdCuota,
       c.cdInscripcion,
       i.cdAlumno,
       CONCAT(a.dsApellido, ', ', a.dsNombre) AS dsAlumno,
       a.dsDni,
       e.cdEdicion,
       e.dsEdicion,
       pr.cdPropuesta,
       pr.dsPropuesta,
       c.nuCuota,
       c.dsConcepto,
       c.nuImporte,
       c.nuImporteOriginal,
       c.feVencimiento,
       i.dsEstado AS dsEstadoInscripcion,
       EXISTS (SELECT 1 FROM TD_PAGOS p WHERE p.cdCuota = c.cdCuota AND p.dsEstado = 'PENDIENTE') AS snPagoEnValidacion
FROM TD_CUOTAS c
JOIN TD_INSCRIPCIONES i ON i.cdInscripcion = c.cdInscripcion
JOIN TD_ALUMNOS a ON a.cdAlumno = i.cdAlumno
JOIN TD_EDICIONES e ON e.cdEdicion = i.cdEdicion
JOIN TD_PROPUESTAS pr ON pr.cdPropuesta = e.cdPropuesta
WHERE c.dsEstado = 'PENDIENTE' AND i.dsEstado IN ('PENDIENTE_PAGO', 'CONFIRMADA', 'FINALIZADA', 'INCOMPLETA');
-- GO

-- Faltas por inscripción según el catálogo de estados de asistencia.
CREATE OR REPLACE VIEW VW_FALTAS_ALUMNO AS
SELECT i.cdAlumno,
       s.cdInscripcion,
       cl.cdEdicion,
       CAST(SUM(es.snCuentaFalta = 1) AS SIGNED) AS nuFaltas,
       COUNT(*) AS nuRegistros
FROM TD_ASISTENCIAS s
JOIN TD_INSCRIPCIONES i ON i.cdInscripcion = s.cdInscripcion
JOIN TD_CLASES cl ON cl.cdClase = s.cdClase
JOIN TD_ESTADOS_ASISTENCIA es ON es.cdEstadoAsistencia = s.cdEstadoAsistencia
GROUP BY i.cdAlumno, s.cdInscripcion, cl.cdEdicion;
-- GO

-- Trayectoria del alumno: un único historial, sin importar el tipo ni la duración de la propuesta.
CREATE OR REPLACE VIEW VW_TRAYECTORIA_ALUMNO AS
SELECT i.cdAlumno,
       i.cdInscripcion,
       pr.cdPropuesta,
       pr.dsPropuesta,
       t.dsTipoPropuesta,
       e.cdEdicion,
       e.dsEdicion,
       e.feInicio,
       e.feFin,
       i.dsEstado,
       CASE WHEN i.dsEstado IN ('PENDIENTE_PAGO', 'CONFIRMADA') THEN 'ACTIVA'
            WHEN i.dsEstado = 'FINALIZADA' THEN 'FINALIZADA'
            WHEN i.dsEstado = 'INCOMPLETA' THEN 'INCOMPLETA'
            WHEN i.dsEstado = 'LISTA_ESPERA' THEN 'EN_ESPERA'
            ELSE 'CANCELADA' END AS dsSituacion,
       i.feInscripcion,
       i.feCierre
FROM TD_INSCRIPCIONES i
JOIN TD_EDICIONES e ON e.cdEdicion = i.cdEdicion
JOIN TD_PROPUESTAS pr ON pr.cdPropuesta = e.cdPropuesta
JOIN TD_TIPOS_PROPUESTA t ON t.cdTipoPropuesta = pr.cdTipoPropuesta;
-- GO
