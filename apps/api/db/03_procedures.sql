-- TipSys · Etapa 1 · Procedimientos almacenados (re-ejecutable: DROP IF EXISTS + CREATE).
-- Concentran las operaciones de cupo que deben ser atómicas: bloquean la fila de la edición
-- (o de la oferta de componente) con FOR UPDATE antes de contar, así dos inscripciones
-- simultáneas nunca superan el cupo. Los errores de negocio salen como SIGNAL con un código.
USE `__DB__`;
-- GO

DROP PROCEDURE IF EXISTS SP_ASIGNAR_LUGAR;
-- GO

-- Toma un lugar en la edición o, si no hay cupo, entra a la lista de espera (en orden de llegada).
-- Si hay gente esperando, quien llega se suma a la cola aunque haya un lugar libre.
CREATE PROCEDURE SP_ASIGNAR_LUGAR(
  IN pCdEdicion INT,
  IN pCdAlumno INT,
  IN pCdBeca INT,
  IN pPermiteEspera TINYINT,
  IN pConfirmaDirecto TINYINT,
  IN pReservaVence DATETIME
)
BEGIN
  DECLARE vCupo INT DEFAULT NULL;
  DECLARE vExiste INT DEFAULT 0;
  DECLARE vOcupados INT DEFAULT 0;
  DECLARE vEnEspera INT DEFAULT 0;
  DECLARE vEstado VARCHAR(15);
  DECLARE vOrden INT DEFAULT NULL;
  DECLARE vId INT;

  -- Cupo NULL = edición sin límite de lugares.
  SELECT COUNT(*), MAX(nuCupoMaximo) INTO vExiste, vCupo FROM TD_EDICIONES WHERE cdEdicion = pCdEdicion FOR UPDATE;
  IF vExiste = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'EDICION_INEXISTENTE';
  END IF;

  IF EXISTS (SELECT 1 FROM TD_INSCRIPCIONES
             WHERE cdEdicion = pCdEdicion AND cdAlumno = pCdAlumno
               AND dsEstado IN ('PENDIENTE_PAGO', 'CONFIRMADA', 'LISTA_ESPERA')) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'ALUMNO_YA_INSCRIPTO';
  END IF;

  SELECT COUNT(*) INTO vOcupados FROM TD_INSCRIPCIONES
   WHERE cdEdicion = pCdEdicion AND dsEstado IN ('PENDIENTE_PAGO', 'CONFIRMADA');
  SELECT COUNT(*) INTO vEnEspera FROM TD_INSCRIPCIONES
   WHERE cdEdicion = pCdEdicion AND dsEstado = 'LISTA_ESPERA';

  IF (vCupo IS NULL OR vOcupados < vCupo) AND vEnEspera = 0 THEN
    SET vEstado = IF(pConfirmaDirecto = 1, 'CONFIRMADA', 'PENDIENTE_PAGO');
  ELSEIF pPermiteEspera = 1 THEN
    SET vEstado = 'LISTA_ESPERA';
    SELECT COALESCE(MAX(nuOrdenEspera), 0) + 1 INTO vOrden FROM TD_INSCRIPCIONES WHERE cdEdicion = pCdEdicion;
  ELSE
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'SIN_CUPO';
  END IF;

  INSERT INTO TD_INSCRIPCIONES
    (cdAlumno, cdEdicion, cdBeca, dsEstado, nuOrdenEspera, feReservaVence, snCursadaHabilitada, feConfirmacion)
  VALUES
    (pCdAlumno, pCdEdicion, pCdBeca, vEstado, vOrden,
     IF(vEstado = 'PENDIENTE_PAGO', pReservaVence, NULL),
     IF(vEstado = 'CONFIRMADA', 1, 0),
     IF(vEstado = 'CONFIRMADA', UTC_TIMESTAMP(), NULL));
  SET vId = LAST_INSERT_ID();

  SELECT vId AS cdInscripcion, vEstado AS dsEstado, vOrden AS nuOrdenEspera;
END
-- GO

DROP PROCEDURE IF EXISTS SP_PROMOVER_LISTA_ESPERA;
-- GO

-- Si hay un lugar libre, pasa al primero de la lista de espera a PENDIENTE_PAGO (reserva).
-- No devuelve filas si no había lugar o nadie esperando.
CREATE PROCEDURE SP_PROMOVER_LISTA_ESPERA(IN pCdEdicion INT, IN pReservaVence DATETIME)
BEGIN
  DECLARE vCupo INT DEFAULT NULL;
  DECLARE vExiste INT DEFAULT 0;
  DECLARE vOcupados INT DEFAULT 0;
  DECLARE vId INT DEFAULT NULL;

  SELECT COUNT(*), MAX(nuCupoMaximo) INTO vExiste, vCupo FROM TD_EDICIONES WHERE cdEdicion = pCdEdicion FOR UPDATE;
  IF vExiste > 0 THEN
    SELECT COUNT(*) INTO vOcupados FROM TD_INSCRIPCIONES
     WHERE cdEdicion = pCdEdicion AND dsEstado IN ('PENDIENTE_PAGO', 'CONFIRMADA');

    -- Sin cupo máximo (NULL) siempre hay lugar.
    IF vCupo IS NULL OR vOcupados < vCupo THEN
      SELECT cdInscripcion INTO vId FROM TD_INSCRIPCIONES
       WHERE cdEdicion = pCdEdicion AND dsEstado = 'LISTA_ESPERA'
       ORDER BY nuOrdenEspera, cdInscripcion LIMIT 1;

      IF vId IS NOT NULL THEN
        UPDATE TD_INSCRIPCIONES
           SET dsEstado = 'PENDIENTE_PAGO', nuOrdenEspera = NULL, feReservaVence = pReservaVence
         WHERE cdInscripcion = vId;
        SELECT cdInscripcion, cdAlumno, cdBeca FROM TD_INSCRIPCIONES WHERE cdInscripcion = vId;
      END IF;
    END IF;
  END IF;
END
-- GO

DROP PROCEDURE IF EXISTS SP_ASIGNAR_LUGAR_COMPONENTE;
-- GO

-- Cupo de un componente ofrecido en una edición (inscripción flexible): lugar o lista de espera.
CREATE PROCEDURE SP_ASIGNAR_LUGAR_COMPONENTE(
  IN pCdInscripcion INT,
  IN pCdEdicionComponente INT,
  IN pPermiteEspera TINYINT
)
BEGIN
  DECLARE vCupo INT DEFAULT NULL;
  DECLARE vActivo TINYINT DEFAULT 0;
  DECLARE vOcupados INT DEFAULT 0;
  DECLARE vEnEspera INT DEFAULT 0;
  DECLARE vEstado VARCHAR(15);
  DECLARE vOrden INT DEFAULT NULL;
  DECLARE vId INT;

  SELECT nuCupoMaximo, snActivo INTO vCupo, vActivo
    FROM TD_EDICIONES_COMPONENTES WHERE cdEdicionComponente = pCdEdicionComponente FOR UPDATE;
  IF vCupo IS NULL OR vActivo = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'COMPONENTE_NO_DISPONIBLE';
  END IF;

  IF EXISTS (SELECT 1 FROM TD_INSCRIPCIONES_COMPONENTES
             WHERE cdInscripcion = pCdInscripcion AND cdEdicionComponente = pCdEdicionComponente
               AND dsEstado IN ('CONFIRMADA', 'LISTA_ESPERA', 'APROBADA')) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'COMPONENTE_YA_ELEGIDO';
  END IF;

  SELECT COUNT(*) INTO vOcupados FROM TD_INSCRIPCIONES_COMPONENTES
   WHERE cdEdicionComponente = pCdEdicionComponente AND dsEstado IN ('CONFIRMADA', 'APROBADA');
  SELECT COUNT(*) INTO vEnEspera FROM TD_INSCRIPCIONES_COMPONENTES
   WHERE cdEdicionComponente = pCdEdicionComponente AND dsEstado = 'LISTA_ESPERA';

  IF vOcupados < vCupo AND vEnEspera = 0 THEN
    SET vEstado = 'CONFIRMADA';
  ELSEIF pPermiteEspera = 1 THEN
    SET vEstado = 'LISTA_ESPERA';
    SELECT COALESCE(MAX(nuOrdenEspera), 0) + 1 INTO vOrden
      FROM TD_INSCRIPCIONES_COMPONENTES WHERE cdEdicionComponente = pCdEdicionComponente;
  ELSE
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'SIN_CUPO';
  END IF;

  -- Una elección cancelada previamente se reactiva en lugar de duplicar la fila (clave única).
  IF EXISTS (SELECT 1 FROM TD_INSCRIPCIONES_COMPONENTES
             WHERE cdInscripcion = pCdInscripcion AND cdEdicionComponente = pCdEdicionComponente) THEN
    UPDATE TD_INSCRIPCIONES_COMPONENTES
       SET dsEstado = vEstado, nuOrdenEspera = vOrden
     WHERE cdInscripcion = pCdInscripcion AND cdEdicionComponente = pCdEdicionComponente;
    SELECT cdInscripcionComponente INTO vId FROM TD_INSCRIPCIONES_COMPONENTES
     WHERE cdInscripcion = pCdInscripcion AND cdEdicionComponente = pCdEdicionComponente;
  ELSE
    INSERT INTO TD_INSCRIPCIONES_COMPONENTES (cdInscripcion, cdEdicionComponente, dsEstado, nuOrdenEspera)
    VALUES (pCdInscripcion, pCdEdicionComponente, vEstado, vOrden);
    SET vId = LAST_INSERT_ID();
  END IF;

  SELECT vId AS cdInscripcionComponente, vEstado AS dsEstado, vOrden AS nuOrdenEspera;
END
-- GO

DROP PROCEDURE IF EXISTS SP_PROMOVER_LISTA_ESPERA_COMPONENTE;
-- GO

-- Pasa al primero de la lista de espera del componente a CONFIRMADA si hay un lugar libre.
CREATE PROCEDURE SP_PROMOVER_LISTA_ESPERA_COMPONENTE(IN pCdEdicionComponente INT)
BEGIN
  DECLARE vCupo INT DEFAULT NULL;
  DECLARE vOcupados INT DEFAULT 0;
  DECLARE vId INT DEFAULT NULL;

  SELECT nuCupoMaximo INTO vCupo FROM TD_EDICIONES_COMPONENTES
   WHERE cdEdicionComponente = pCdEdicionComponente FOR UPDATE;
  IF vCupo IS NOT NULL THEN
    SELECT COUNT(*) INTO vOcupados FROM TD_INSCRIPCIONES_COMPONENTES
     WHERE cdEdicionComponente = pCdEdicionComponente AND dsEstado IN ('CONFIRMADA', 'APROBADA');

    IF vOcupados < vCupo THEN
      SELECT cdInscripcionComponente INTO vId FROM TD_INSCRIPCIONES_COMPONENTES
       WHERE cdEdicionComponente = pCdEdicionComponente AND dsEstado = 'LISTA_ESPERA'
       ORDER BY nuOrdenEspera, cdInscripcionComponente LIMIT 1;

      IF vId IS NOT NULL THEN
        UPDATE TD_INSCRIPCIONES_COMPONENTES
           SET dsEstado = 'CONFIRMADA', nuOrdenEspera = NULL
         WHERE cdInscripcionComponente = vId;
        SELECT cdInscripcionComponente, cdInscripcion FROM TD_INSCRIPCIONES_COMPONENTES
         WHERE cdInscripcionComponente = vId;
      END IF;
    END IF;
  END IF;
END
-- GO
