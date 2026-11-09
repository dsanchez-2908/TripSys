# PLAN ETAPA 1 — TipSys (Fase 1: plan y diseño)

> **Estado: plan CONFIRMADO con un cambio de stack.** Decisión del cliente: **no .NET**. TipSys usa el mismo stack que aditus-procurement: **NestJS + Knex + MySQL** en la API y **React + MUI** (TanStack) en el SPA. Donde este documento menciona ASP.NET Core, Dapper, xUnit o `.sln`, léase NestJS, Knex, Vitest y `apps/api`/`apps/web`. El modelo de datos (§2), parámetros (§3), pantallas (§4), reglas/tests (§5), orden (§6) y supuestos (§8) siguen vigentes. Lo implementado está descripto en `README.md`, `SUPUESTOS.md` y `apps/*/AGENTS.md`.
> Diferencias de implementación respecto de este plan: los scripts SQL (`apps/api/db/*.sql`) los aplica `pnpm db:apply` (runner propio, re-ejecutable); la autenticación usa JWT (`jose`) en cookie HttpOnly con usuarios y hash PBKDF2 en BD (sin Keycloak, por el pedido de la sección 3); el seed de usuarios y datos demo es TypeScript porque necesita calcular el hash de la clave provisoria (que sale de `SEED_PROVISIONAL_PASSWORD`, no del código).

## 0. (Versión original) Puntos que se pidió confirmar

1. **Conflicto de stack (real, no bloqueante si aceptás la propuesta).** El repo de referencia es NestJS + React; el pedido fija C# / .NET 8 y "en todo lo demás prevalece el repo". Propongo: **API ASP.NET Core 8 con la misma arquitectura** (carpeta por feature, controller → service → repository con puerto/adaptador, dominio puro, roles fail-closed, transacción por contexto, `Clock`, historial) + **SPA React 19 / Vite / MUI 9 / TanStack** idéntica a la de referencia, servida por la API en una sola imagen. ¿OK?
2. **Base de datos:** ya existe un esquema `tipsys` vacío en tu MySQL local; lo uso (los scripts hacen `CREATE DATABASE IF NOT EXISTS`). ¿OK? (`alumni` y `alumsys` no se tocan.)
3. **SDK:** hay .NET 8 runtime (8.0.32) y SDK 10; el proyecto apunta a `net8.0` con `global.json`/`TargetFramework` explícitos. Node 26 y pnpm 11 están instalados (igual que el repo).

Si no respondés, avanzo con estos supuestos.

## 1. Estructura de la solución

```
TipSys/
├─ apps/
│  ├─ api/
│  │  ├─ TipSys.Api.sln
│  │  ├─ src/TipSys.Api/
│  │  │  ├─ Program.cs, appsettings.json (valores vacíos), appsettings.Example.json
│  │  │  ├─ Common/        Clock, Transactions (AsyncLocal), DbConnection, ApiException, filtro de errores, Result
│  │  │  ├─ Config/        opciones tipadas + validación al arrancar
│  │  │  ├─ Auth/          emisión/validación JWT, hash PBKDF2, RolesGuard fail-closed, [Public], [Roles]
│  │  │  ├─ Parametros/    TD_PARAMETROS (política de clave, tolerancia, SMTP, reserva de cupo)
│  │  │  ├─ Usuarios/ Profesores/ Alumnos/ Catalogos/ Propuestas/ Ediciones/
│  │  │  ├─ Inscripciones/ Asistencia/ Pagos/ Facturacion/ Autogestion/ Dashboard/
│  │  │  ├─ Notificaciones/ (IEmailSender: SMTP | Log) Archivos/ (IFileStore: disco | memoria) Historial/
│  │  │  └─ <Feature>/ <Feature>Controller · <Feature>Service · I<Feature>Repository (puerto) ·
│  │  │                MySql<Feature>Repository (adaptador, Dapper) · <Feature>.Domain (puro) · <Feature>Dtos
│  │  └─ tests/TipSys.Api.Tests/   xUnit: unit (sin BD) + integración (BD tipsys_test)
│  └─ web/                SPA React (routes/ features/ api/ components/ auth/) — misma estructura que la referencia
├─ db/
│  ├─ 01_schema.sql   02_views.sql   03_procedures.sql   04_seed.sql   (re-ejecutables, orden numérico)
│  └─ run-all.ps1     (aplica en orden con el cliente mysql; credenciales desde variables de entorno)
├─ docs/ (ARQUITECTURA_REFERENCIA.md, SUPUESTOS.md en la raíz del repo)
├─ README.md, .gitignore (appsettings.Development.json, secrets, uploads)
```

Decisiones de implementación (equivalentes a la referencia):

| Tema | Decisión |
|---|---|
| Acceso a datos | Dapper + MySqlConnector, SQL explícito; sin EF. Mapeo `cdAlumno` → `CdAlumno` → DTO camelCase en el adaptador (los servicios nunca ven SQL) |
| Transacciones | `ITransactions.RunAsync(fn)` con `AsyncLocal`; repositorios usan la conexión actual |
| Concurrencia de cupo | `SELECT … FOR UPDATE` sobre la fila de la edición/oferta dentro de la transacción (`SP_INSCRIBIR_ALUMNO`); conflicto → 409 |
| Autenticación | Login propio; JWT (HS256, clave desde secretos) en cookie `HttpOnly; SameSite=Strict`; sin Keycloak |
| Hash de clave | PBKDF2-HMAC-SHA256, 600 000 iteraciones, salt de 16 B por usuario, comparación en tiempo constante; iteraciones y salt guardados con el hash |
| Autorización | Un rol por usuario; `RolesGuard` fail-closed (ruta sin `[Roles]` → 403); 404 si no ve el recurso, 403 si lo ve sin permiso; el profesor se filtra por `cdProfesor` en la consulta |
| Primer ingreso | `snCambiaClave = 1` ⇒ el JWT emitido solo habilita `POST /auth/cambiar-clave` y `GET /me`; todo lo demás → 403 `CAMBIO_CLAVE_REQUERIDO` |
| Política de clave | Validador único usado en alta, cambio y auto-registro; valores en `TD_PARAMETROS` |
| Tolerancia en cuotas | Servicio de dominio `CuotaPolicy` (puro) con `Clock`; un barrido (`IHostedService` + también al leer) deshabilita la cursada |
| Email | `IEmailSender`: `SmtpEmailSender` (config en `TD_PARAMETROS`) o `LogEmailSender` (desarrollo); cada envío queda en `TD_EMAILS` |
| Archivos | `IFileStore` (disco local fuera del webroot; tipo/tamaño validados); descarga solo autenticada |
| Fechas/moneda | `dd/MM/yyyy`, `es-AR`, ARS; "hoy" en `America/Argentina/Buenos_Aires` |
| Config/secretos | `appsettings.Development.json` e `dotnet user-secrets` fuera de git; `appsettings.Example.json` con valores vacíos |
| Tests | xUnit + FluentAssertions; dominio sin BD; integración con `WebApplicationFactory` y esquema `tipsys_test` |

## 2. Modelo de datos

Convenciones: tablas en MAYÚSCULA (`TD_`, `TR_`), campos `cd/fe/nu/ds/sn` + PascalCase, SP `SP_`, vistas `VW_`. Motor InnoDB, `utf8mb4`. Los estados de flujo (inscripción, pago, edición, factura) se validan con `CHECK`; los valores configurables (tipos, duraciones, medios de pago, estados de asistencia, becas) son tablas de catálogo. Auditoría mínima `feAlta`/`feModificacion`.

### 2.1 Diagrama

```mermaid
erDiagram
  TD_ROLES ||--o{ TD_USUARIOS : tiene
  TD_USUARIOS ||--o| TD_PROFESORES : "es"
  TD_USUARIOS ||--o| TD_ALUMNOS : "es"
  TD_ALUMNOS ||--o| TD_ALUMNOS_PERFIL : completa
  TD_ALUMNOS ||--o{ TD_ALUMNOS_NOVEDADES : registra
  TD_TIPOS_PROPUESTA ||--o{ TD_PROPUESTAS : clasifica
  TD_PROPUESTAS ||--o{ TD_COMPONENTES : "opcional"
  TD_PROPUESTAS ||--o{ TD_EDICIONES : "se dicta en"
  TD_EDICIONES ||--o{ TD_EDICIONES_COMPONENTES : "oferta (flexible)"
  TD_COMPONENTES ||--o{ TD_EDICIONES_COMPONENTES : ""
  TD_EDICIONES ||--o{ TD_CLASES : cronograma
  TD_PROFESORES ||--o{ TD_CLASES : dicta
  TD_PROPUESTAS ||--o{ TD_ARANCELES : "por defecto"
  TD_EDICIONES ||--o{ TD_ARANCELES : "especifico"
  TD_ALUMNOS ||--o{ TD_INSCRIPCIONES : se_inscribe
  TD_EDICIONES ||--o{ TD_INSCRIPCIONES : recibe
  TD_INSCRIPCIONES ||--o{ TD_INSCRIPCIONES_COMPONENTES : elige
  TD_EDICIONES_COMPONENTES ||--o{ TD_INSCRIPCIONES_COMPONENTES : ""
  TD_INSCRIPCIONES ||--o{ TD_CUOTAS : genera
  TD_INSCRIPCIONES ||--o{ TD_PAGOS : "se paga con"
  TD_CUOTAS ||--o{ TD_PAGOS : cubre
  TD_PAGOS ||--o| TD_SOLICITUDES_FACTURA : "solicita"
  TD_CLASES ||--o{ TD_ASISTENCIAS : ""
  TD_INSCRIPCIONES ||--o{ TD_ASISTENCIAS : ""
```

### 2.2 DDL (resumen ejecutable; el script final agrega `DROP`-guardas y orden de FK)

```sql
CREATE DATABASE IF NOT EXISTS tipsys CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE tipsys;

-- ===== Seguridad y parámetros =====
CREATE TABLE IF NOT EXISTS TD_ROLES (
  cdRol INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  dsCodigo VARCHAR(30) NOT NULL UNIQUE,   -- ADMINISTRADOR, SUPERVISOR, ALUMNO, PROFESOR, CONTADURIA
  dsRol VARCHAR(60) NOT NULL
);
CREATE TABLE IF NOT EXISTS TD_USUARIOS (
  cdUsuario INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  dsUsuario VARCHAR(100) NOT NULL UNIQUE,
  dsNombre VARCHAR(100) NOT NULL, dsApellido VARCHAR(100) NOT NULL,
  dsEmail VARCHAR(200) NULL,
  cdRol INT NOT NULL,
  dsClaveHash VARCHAR(256) NOT NULL, dsClaveSalt VARCHAR(64) NOT NULL, nuClaveIteraciones INT NOT NULL,
  snCambiaClave TINYINT(1) NOT NULL DEFAULT 1,
  snActivo TINYINT(1) NOT NULL DEFAULT 1,
  nuIntentosFallidos INT NOT NULL DEFAULT 0, feBloqueoHasta DATETIME NULL,
  feUltimoIngreso DATETIME NULL, feAlta DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  feModificacion DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT FK_USUARIOS_ROL FOREIGN KEY (cdRol) REFERENCES TD_ROLES (cdRol)
);
CREATE TABLE IF NOT EXISTS TD_PARAMETROS (
  cdParametro INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  dsClave VARCHAR(100) NOT NULL UNIQUE,   -- clave.longitudMinima, pago.toleranciaDias, smtp.host, cupo.reservaDias ...
  dsValor VARCHAR(500) NULL, dsTipo VARCHAR(20) NOT NULL DEFAULT 'TEXTO', dsDescripcion VARCHAR(300) NULL
);

-- ===== Catálogos configurables =====
CREATE TABLE IF NOT EXISTS TD_TIPOS_PROPUESTA (cdTipoPropuesta INT AUTO_INCREMENT PRIMARY KEY, dsTipoPropuesta VARCHAR(60) NOT NULL UNIQUE, snActivo TINYINT(1) NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS TD_MODALIDADES (cdModalidad INT AUTO_INCREMENT PRIMARY KEY, dsModalidad VARCHAR(40) NOT NULL UNIQUE);          -- Presencial, Virtual, Mixta
CREATE TABLE IF NOT EXISTS TD_DURACIONES (cdDuracion INT AUTO_INCREMENT PRIMARY KEY, dsDuracion VARCHAR(60) NOT NULL UNIQUE, snActivo TINYINT(1) NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS TD_MEDIOS_PAGO (cdMedioPago INT AUTO_INCREMENT PRIMARY KEY, dsMedioPago VARCHAR(60) NOT NULL UNIQUE, snRequiereComprobante TINYINT(1) NOT NULL DEFAULT 1, snSoloManual TINYINT(1) NOT NULL DEFAULT 0, snActivo TINYINT(1) NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS TD_ESTADOS_ASISTENCIA (cdEstadoAsistencia INT AUTO_INCREMENT PRIMARY KEY, dsEstadoAsistencia VARCHAR(40) NOT NULL UNIQUE, snCuentaFalta TINYINT(1) NOT NULL, snActivo TINYINT(1) NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS TD_CONDICIONES_FISCALES (cdCondicionFiscal INT AUTO_INCREMENT PRIMARY KEY, dsCondicionFiscal VARCHAR(80) NOT NULL UNIQUE, snActivo TINYINT(1) NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS TD_BECAS (cdBeca INT AUTO_INCREMENT PRIMARY KEY, dsBeca VARCHAR(100) NOT NULL UNIQUE, nuPorcentaje DECIMAL(5,2) NULL, nuMonto DECIMAL(12,2) NULL, snActivo TINYINT(1) NOT NULL DEFAULT 1,
  CONSTRAINT CK_BECAS_VALOR CHECK ((nuPorcentaje IS NULL) <> (nuMonto IS NULL)));
CREATE TABLE IF NOT EXISTS TD_TIPOS_EVENTO_PARTICIPACION (cdTipoEvento INT AUTO_INCREMENT PRIMARY KEY, dsTipoEvento VARCHAR(60) NOT NULL UNIQUE); -- reservado Etapa 2

-- ===== Personas =====
CREATE TABLE IF NOT EXISTS TD_PROFESORES (
  cdProfesor INT AUTO_INCREMENT PRIMARY KEY, cdUsuario INT NOT NULL UNIQUE,
  dsNombre VARCHAR(100) NOT NULL, dsApellido VARCHAR(100) NOT NULL, dsDni VARCHAR(20) NULL,
  dsEmail VARCHAR(200) NOT NULL, dsTelefono VARCHAR(40) NULL, dsEspecialidad VARCHAR(150) NULL,
  snActivo TINYINT(1) NOT NULL DEFAULT 1, feAlta DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT FK_PROFESORES_USUARIO FOREIGN KEY (cdUsuario) REFERENCES TD_USUARIOS (cdUsuario)
);
CREATE TABLE IF NOT EXISTS TD_ALUMNOS (
  cdAlumno INT AUTO_INCREMENT PRIMARY KEY, cdUsuario INT NOT NULL UNIQUE,
  dsNombre VARCHAR(100) NOT NULL, dsApellido VARCHAR(100) NOT NULL, dsDni VARCHAR(20) NOT NULL UNIQUE,
  feNacimiento DATE NULL, dsNacionalidad VARCHAR(60) NULL, dsGenero VARCHAR(30) NULL, dsFoto VARCHAR(300) NULL,
  dsEmail VARCHAR(200) NULL, dsTelefono VARCHAR(40) NULL, dsDomicilio VARCHAR(200) NULL,
  dsLocalidad VARCHAR(100) NULL, dsProvincia VARCHAR(100) NULL, dsPais VARCHAR(100) NULL,
  snPerfilCompleto TINYINT(1) NOT NULL DEFAULT 0,
  feAlta DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, feModificacion DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT FK_ALUMNOS_USUARIO FOREIGN KEY (cdUsuario) REFERENCES TD_USUARIOS (cdUsuario)
);  -- el estado Activo/Inactivo NO se guarda: VW_ALUMNOS_ESTADO
CREATE TABLE IF NOT EXISTS TD_ALUMNOS_PERFIL (
  cdAlumno INT PRIMARY KEY, dsInstitucion VARCHAR(200) NULL, dsCarrera VARCHAR(200) NULL, dsEstadoAvance VARCHAR(100) NULL,
  dsEstudiosPrevios TEXT NULL, dsExperienciaLaboral TEXT NULL, dsIntereses TEXT NULL, dsOtrosDatos TEXT NULL,
  feCompletado DATETIME NULL, CONSTRAINT FK_PERFIL_ALUMNO FOREIGN KEY (cdAlumno) REFERENCES TD_ALUMNOS (cdAlumno)
);
CREATE TABLE IF NOT EXISTS TD_ALUMNOS_NOVEDADES (
  cdNovedad INT AUTO_INCREMENT PRIMARY KEY, cdAlumno INT NOT NULL, cdUsuario INT NOT NULL,
  dsNovedad TEXT NOT NULL, feNovedad DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT FK_NOVEDADES_ALUMNO FOREIGN KEY (cdAlumno) REFERENCES TD_ALUMNOS (cdAlumno),
  CONSTRAINT FK_NOVEDADES_USUARIO FOREIGN KEY (cdUsuario) REFERENCES TD_USUARIOS (cdUsuario)
);

-- ===== Propuestas / Componentes / Ediciones =====
CREATE TABLE IF NOT EXISTS TD_PROPUESTAS (
  cdPropuesta INT AUTO_INCREMENT PRIMARY KEY, dsCodigo VARCHAR(30) NOT NULL UNIQUE, dsPropuesta VARCHAR(200) NOT NULL, dsDescripcion TEXT NULL,
  cdTipoPropuesta INT NOT NULL, cdModalidad INT NOT NULL, cdDuracion INT NOT NULL,
  dsModoInscripcion VARCHAR(10) NOT NULL DEFAULT 'CERRADA',          -- A=CERRADA, B=FLEXIBLE
  snRequiereAsistencia TINYINT(1) NOT NULL DEFAULT 1, dsRequisitos TEXT NULL,
  snActivo TINYINT(1) NOT NULL DEFAULT 1, feAlta DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT CK_PROPUESTAS_MODO CHECK (dsModoInscripcion IN ('CERRADA','FLEXIBLE')),
  CONSTRAINT FK_PROPUESTAS_TIPO FOREIGN KEY (cdTipoPropuesta) REFERENCES TD_TIPOS_PROPUESTA (cdTipoPropuesta),
  CONSTRAINT FK_PROPUESTAS_MODALIDAD FOREIGN KEY (cdModalidad) REFERENCES TD_MODALIDADES (cdModalidad),
  CONSTRAINT FK_PROPUESTAS_DURACION FOREIGN KEY (cdDuracion) REFERENCES TD_DURACIONES (cdDuracion)
);
CREATE TABLE IF NOT EXISTS TD_COMPONENTES (
  cdComponente INT AUTO_INCREMENT PRIMARY KEY, cdPropuesta INT NOT NULL, dsComponente VARCHAR(200) NOT NULL, dsDescripcion TEXT NULL,
  snObligatorio TINYINT(1) NOT NULL DEFAULT 1, nuOrden INT NOT NULL DEFAULT 0, snActivo TINYINT(1) NOT NULL DEFAULT 1,
  CONSTRAINT FK_COMPONENTES_PROPUESTA FOREIGN KEY (cdPropuesta) REFERENCES TD_PROPUESTAS (cdPropuesta)
);
CREATE TABLE IF NOT EXISTS TD_EDICIONES (
  cdEdicion INT AUTO_INCREMENT PRIMARY KEY, cdPropuesta INT NOT NULL, dsEdicion VARCHAR(200) NOT NULL,
  feInicio DATE NOT NULL, feFin DATE NOT NULL, cdModalidad INT NOT NULL,
  nuCupoMaximo INT NOT NULL, snListaEspera TINYINT(1) NOT NULL DEFAULT 1,
  feInscripcionDesde DATE NOT NULL, feInscripcionHasta DATE NOT NULL, dsRequisitos TEXT NULL,
  dsEstado VARCHAR(15) NOT NULL DEFAULT 'BORRADOR',
  feAlta DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, feModificacion DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT CK_EDICIONES_ESTADO CHECK (dsEstado IN ('BORRADOR','ABIERTA','EN_CURSO','FINALIZADA','CANCELADA')),
  CONSTRAINT CK_EDICIONES_FECHAS CHECK (feFin >= feInicio AND feInscripcionHasta >= feInscripcionDesde AND nuCupoMaximo >= 0),
  CONSTRAINT FK_EDICIONES_PROPUESTA FOREIGN KEY (cdPropuesta) REFERENCES TD_PROPUESTAS (cdPropuesta),
  CONSTRAINT FK_EDICIONES_MODALIDAD FOREIGN KEY (cdModalidad) REFERENCES TD_MODALIDADES (cdModalidad)
);
CREATE TABLE IF NOT EXISTS TD_EDICIONES_COMPONENTES (       -- oferta de un componente dentro de una edición (inscripción flexible)
  cdEdicionComponente INT AUTO_INCREMENT PRIMARY KEY, cdEdicion INT NOT NULL, cdComponente INT NOT NULL,
  feInicio DATE NULL, feFin DATE NULL, nuCupoMaximo INT NOT NULL, snListaEspera TINYINT(1) NOT NULL DEFAULT 1,
  dsRequisitos TEXT NULL, snActivo TINYINT(1) NOT NULL DEFAULT 1,
  UNIQUE KEY UQ_EDICION_COMPONENTE (cdEdicion, cdComponente),
  CONSTRAINT FK_EDCOMP_EDICION FOREIGN KEY (cdEdicion) REFERENCES TD_EDICIONES (cdEdicion),
  CONSTRAINT FK_EDCOMP_COMPONENTE FOREIGN KEY (cdComponente) REFERENCES TD_COMPONENTES (cdComponente)
);
CREATE TABLE IF NOT EXISTS TD_CLASES (                       -- cronograma; el docente se asigna por clase
  cdClase INT AUTO_INCREMENT PRIMARY KEY, cdEdicion INT NOT NULL, cdEdicionComponente INT NULL, cdProfesor INT NOT NULL,
  nuClase INT NOT NULL, feClase DATE NOT NULL, feHoraInicio TIME NOT NULL, feHoraFin TIME NOT NULL,
  dsTema VARCHAR(200) NULL, dsLugar VARCHAR(200) NULL,
  CONSTRAINT FK_CLASES_EDICION FOREIGN KEY (cdEdicion) REFERENCES TD_EDICIONES (cdEdicion),
  CONSTRAINT FK_CLASES_EDCOMP FOREIGN KEY (cdEdicionComponente) REFERENCES TD_EDICIONES_COMPONENTES (cdEdicionComponente),
  CONSTRAINT FK_CLASES_PROFESOR FOREIGN KEY (cdProfesor) REFERENCES TD_PROFESORES (cdProfesor)
);
CREATE TABLE IF NOT EXISTS TD_ARANCELES (                    -- por propuesta (defecto) o por edición (prevalece)
  cdArancel INT AUTO_INCREMENT PRIMARY KEY, cdPropuesta INT NULL, cdEdicion INT NULL,
  dsTipoArancel VARCHAR(12) NOT NULL, dsArancel VARCHAR(150) NOT NULL,
  nuImporteMatricula DECIMAL(12,2) NOT NULL DEFAULT 0, nuImporteUnico DECIMAL(12,2) NOT NULL DEFAULT 0,
  nuCantidadCuotas INT NOT NULL DEFAULT 0, nuImporteCuota DECIMAL(12,2) NOT NULL DEFAULT 0, nuDiaVencimientoCuota INT NULL,
  snActivo TINYINT(1) NOT NULL DEFAULT 1,
  CONSTRAINT CK_ARANCELES_TIPO CHECK (dsTipoArancel IN ('GRATUITA','MATRICULA','UNICO','CUOTAS','OTRA')),
  CONSTRAINT CK_ARANCELES_ORIGEN CHECK ((cdPropuesta IS NULL) <> (cdEdicion IS NULL)),
  CONSTRAINT FK_ARANCELES_PROPUESTA FOREIGN KEY (cdPropuesta) REFERENCES TD_PROPUESTAS (cdPropuesta),
  CONSTRAINT FK_ARANCELES_EDICION FOREIGN KEY (cdEdicion) REFERENCES TD_EDICIONES (cdEdicion)
);

-- ===== Inscripciones =====
CREATE TABLE IF NOT EXISTS TD_INSCRIPCIONES (
  cdInscripcion INT AUTO_INCREMENT PRIMARY KEY, cdAlumno INT NOT NULL, cdEdicion INT NOT NULL, cdBeca INT NULL,
  dsEstado VARCHAR(15) NOT NULL,       -- PENDIENTE_PAGO, CONFIRMADA, LISTA_ESPERA, FINALIZADA, INCOMPLETA, CANCELADA
  nuOrdenEspera INT NULL, feInscripcion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, feReservaVence DATETIME NULL,
  snCursadaHabilitada TINYINT(1) NOT NULL DEFAULT 0, feConfirmacion DATETIME NULL, feCierre DATETIME NULL, dsMotivoCierre VARCHAR(300) NULL,
  feModificacion DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT CK_INSCRIPCIONES_ESTADO CHECK (dsEstado IN ('PENDIENTE_PAGO','CONFIRMADA','LISTA_ESPERA','FINALIZADA','INCOMPLETA','CANCELADA')),
  CONSTRAINT FK_INSC_ALUMNO FOREIGN KEY (cdAlumno) REFERENCES TD_ALUMNOS (cdAlumno),
  CONSTRAINT FK_INSC_EDICION FOREIGN KEY (cdEdicion) REFERENCES TD_EDICIONES (cdEdicion),
  CONSTRAINT FK_INSC_BECA FOREIGN KEY (cdBeca) REFERENCES TD_BECAS (cdBeca),
  KEY IX_INSC_EDICION_ESTADO (cdEdicion, dsEstado)
);  -- unicidad "una inscripción viva por alumno y edición" se valida en servicio + SP (MySQL no tiene índice filtrado)
CREATE TABLE IF NOT EXISTS TD_INSCRIPCIONES_COMPONENTES (    -- elección de cursos en inscripción flexible
  cdInscripcionComponente INT AUTO_INCREMENT PRIMARY KEY, cdInscripcion INT NOT NULL, cdEdicionComponente INT NOT NULL,
  dsEstado VARCHAR(15) NOT NULL,       -- CONFIRMADA, LISTA_ESPERA, APROBADA, INCOMPLETA, CANCELADA
  nuOrdenEspera INT NULL, feAlta DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT CK_INSCCOMP_ESTADO CHECK (dsEstado IN ('CONFIRMADA','LISTA_ESPERA','APROBADA','INCOMPLETA','CANCELADA')),
  UNIQUE KEY UQ_INSCCOMP (cdInscripcion, cdEdicionComponente),
  CONSTRAINT FK_INSCCOMP_INSC FOREIGN KEY (cdInscripcion) REFERENCES TD_INSCRIPCIONES (cdInscripcion),
  CONSTRAINT FK_INSCCOMP_EDCOMP FOREIGN KEY (cdEdicionComponente) REFERENCES TD_EDICIONES_COMPONENTES (cdEdicionComponente)
);

-- ===== Pagos y facturación =====
CREATE TABLE IF NOT EXISTS TD_CUOTAS (
  cdCuota INT AUTO_INCREMENT PRIMARY KEY, cdInscripcion INT NOT NULL, nuCuota INT NOT NULL,   -- 0 = matrícula
  dsConcepto VARCHAR(100) NOT NULL, nuImporte DECIMAL(12,2) NOT NULL, feVencimiento DATE NOT NULL,
  dsEstado VARCHAR(10) NOT NULL DEFAULT 'PENDIENTE',   -- PENDIENTE, PAGADA, ANULADA (VENCIDA se deriva con la tolerancia)
  CONSTRAINT CK_CUOTAS_ESTADO CHECK (dsEstado IN ('PENDIENTE','PAGADA','ANULADA')),
  UNIQUE KEY UQ_CUOTA (cdInscripcion, nuCuota),
  CONSTRAINT FK_CUOTAS_INSC FOREIGN KEY (cdInscripcion) REFERENCES TD_INSCRIPCIONES (cdInscripcion)
);
CREATE TABLE IF NOT EXISTS TD_PAGOS (
  cdPago INT AUTO_INCREMENT PRIMARY KEY, cdAlumno INT NOT NULL, cdInscripcion INT NOT NULL, cdCuota INT NULL, cdMedioPago INT NOT NULL,
  nuImporte DECIMAL(12,2) NOT NULL, fePago DATE NOT NULL,
  dsComprobanteArchivo VARCHAR(300) NULL, dsComprobanteNombre VARCHAR(200) NULL,
  dsEstado VARCHAR(10) NOT NULL DEFAULT 'PENDIENTE',   -- PENDIENTE, APROBADO, RECHAZADO
  snRegistradoManual TINYINT(1) NOT NULL DEFAULT 0, snSolicitaFactura TINYINT(1) NOT NULL DEFAULT 0,
  cdUsuarioRegistra INT NOT NULL, cdUsuarioValida INT NULL, feValidacion DATETIME NULL, dsMotivoRechazo VARCHAR(300) NULL,
  feAlta DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT CK_PAGOS_ESTADO CHECK (dsEstado IN ('PENDIENTE','APROBADO','RECHAZADO')),
  CONSTRAINT CK_PAGOS_RECHAZO CHECK (dsEstado <> 'RECHAZADO' OR dsMotivoRechazo IS NOT NULL),
  CONSTRAINT CK_PAGOS_IMPORTE CHECK (nuImporte > 0),
  CONSTRAINT FK_PAGOS_ALUMNO FOREIGN KEY (cdAlumno) REFERENCES TD_ALUMNOS (cdAlumno),
  CONSTRAINT FK_PAGOS_INSC FOREIGN KEY (cdInscripcion) REFERENCES TD_INSCRIPCIONES (cdInscripcion),
  CONSTRAINT FK_PAGOS_CUOTA FOREIGN KEY (cdCuota) REFERENCES TD_CUOTAS (cdCuota),
  CONSTRAINT FK_PAGOS_MEDIO FOREIGN KEY (cdMedioPago) REFERENCES TD_MEDIOS_PAGO (cdMedioPago),
  CONSTRAINT FK_PAGOS_REGISTRA FOREIGN KEY (cdUsuarioRegistra) REFERENCES TD_USUARIOS (cdUsuario),
  CONSTRAINT FK_PAGOS_VALIDA FOREIGN KEY (cdUsuarioValida) REFERENCES TD_USUARIOS (cdUsuario),
  KEY IX_PAGOS_ESTADO (dsEstado)
);
CREATE TABLE IF NOT EXISTS TD_SOLICITUDES_FACTURA (
  cdSolicitudFactura INT AUTO_INCREMENT PRIMARY KEY, cdPago INT NOT NULL UNIQUE,
  dsTipoComprobante VARCHAR(30) NULL, dsRazonSocial VARCHAR(200) NOT NULL,
  dsTipoDocumento VARCHAR(5) NOT NULL, dsNumeroDocumento VARCHAR(20) NOT NULL,         -- CUIT / CUIL / DNI
  cdCondicionFiscal INT NULL, dsDomicilioFiscal VARCHAR(250) NULL, dsEmailFacturacion VARCHAR(200) NULL,
  dsEstado VARCHAR(10) NOT NULL DEFAULT 'PENDIENTE',   -- PENDIENTE, GESTIONADA
  cdUsuarioGestion INT NULL, feGestion DATETIME NULL, dsObservacion VARCHAR(300) NULL,
  feAlta DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT CK_FACTURA_ESTADO CHECK (dsEstado IN ('PENDIENTE','GESTIONADA')),
  CONSTRAINT CK_FACTURA_DOC CHECK (dsTipoDocumento IN ('CUIT','CUIL','DNI')),
  CONSTRAINT FK_FACTURA_PAGO FOREIGN KEY (cdPago) REFERENCES TD_PAGOS (cdPago),
  CONSTRAINT FK_FACTURA_CONDICION FOREIGN KEY (cdCondicionFiscal) REFERENCES TD_CONDICIONES_FISCALES (cdCondicionFiscal)
);

-- ===== Asistencia =====
CREATE TABLE IF NOT EXISTS TD_ASISTENCIAS (
  cdAsistencia INT AUTO_INCREMENT PRIMARY KEY, cdClase INT NOT NULL, cdInscripcion INT NOT NULL, cdEstadoAsistencia INT NOT NULL,
  cdTipoEvento INT NULL, dsObservacion VARCHAR(300) NULL, cdUsuarioRegistra INT NOT NULL, feRegistro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY UQ_ASISTENCIA (cdClase, cdInscripcion),
  CONSTRAINT FK_ASIS_CLASE FOREIGN KEY (cdClase) REFERENCES TD_CLASES (cdClase),
  CONSTRAINT FK_ASIS_INSC FOREIGN KEY (cdInscripcion) REFERENCES TD_INSCRIPCIONES (cdInscripcion),
  CONSTRAINT FK_ASIS_ESTADO FOREIGN KEY (cdEstadoAsistencia) REFERENCES TD_ESTADOS_ASISTENCIA (cdEstadoAsistencia),
  CONSTRAINT FK_ASIS_EVENTO FOREIGN KEY (cdTipoEvento) REFERENCES TD_TIPOS_EVENTO_PARTICIPACION (cdTipoEvento),
  CONSTRAINT FK_ASIS_USUARIO FOREIGN KEY (cdUsuarioRegistra) REFERENCES TD_USUARIOS (cdUsuario)
);

-- ===== Soporte =====
CREATE TABLE IF NOT EXISTS TD_HISTORIAL (
  cdHistorial BIGINT AUTO_INCREMENT PRIMARY KEY, dsEntidad VARCHAR(40) NOT NULL, cdEntidad INT NOT NULL, dsAccion VARCHAR(60) NOT NULL,
  dsDetalle JSON NULL, cdUsuario INT NULL, feHistorial DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,   -- cdUsuario NULL = sistema
  KEY IX_HISTORIAL_ENTIDAD (dsEntidad, cdEntidad)
);
CREATE TABLE IF NOT EXISTS TD_EMAILS (
  cdEmail BIGINT AUTO_INCREMENT PRIMARY KEY, dsDestinatario VARCHAR(300) NOT NULL, dsAsunto VARCHAR(200) NOT NULL, dsCuerpo MEDIUMTEXT NOT NULL,
  dsAdjunto VARCHAR(300) NULL, dsEstado VARCHAR(10) NOT NULL DEFAULT 'PENDIENTE', dsError VARCHAR(500) NULL,
  feAlta DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, feEnvio DATETIME NULL,
  CONSTRAINT CK_EMAILS_ESTADO CHECK (dsEstado IN ('PENDIENTE','ENVIADO','ERROR','SIMULADO'))
);
```

### 2.3 Vistas y procedimientos

| Objeto | Propósito |
|---|---|
| `VW_ALUMNOS_ESTADO` | Estado derivado: **Activo** si tiene alguna inscripción `PENDIENTE_PAGO`/`CONFIRMADA` (inscripto), si no **Inactivo** |
| `VW_EDICIONES_CUPO` | Cupo máximo, ocupados (`PENDIENTE_PAGO`+`CONFIRMADA`), disponibles y en espera por edición y por oferta de componente |
| `VW_TRAYECTORIA_ALUMNO` | Historial único del alumno: propuestas activas / finalizadas / incompletas (legajo, pestaña d) |
| `VW_PAGOS_DETALLE` | Pago + alumno + edición + medio + solicitud de factura (listados de Contaduría) |
| `VW_CUOTAS_ESTADO` | Cuotas con vencimiento, tolerancia vigente y estado derivado (al día / en gracia / vencida) |
| `VW_FALTAS_ALUMNO` | Faltas por inscripción (usa `snCuentaFalta`) |
| `SP_INSCRIBIR_ALUMNO` | Transacción con `FOR UPDATE` sobre la edición: valida estado/fechas/duplicado, asigna lugar o lista de espera con orden |
| `SP_LIBERAR_CUPO` | Cancela/expira una inscripción y promueve al primero de la lista de espera (orden FIFO) |
| `SP_DASHBOARD_*` | Una consulta de lectura por rol (admin, supervisor, contaduría, profesor, alumno) |

Las **reglas de negocio** (política de clave, tolerancia, confirmación solo con pago aprobado, derivación de estados) viven en el **dominio C#** (testeable sin BD); los SP/vistas concentran lo que necesita atomicidad o agregación en la BD.

## 3. Parámetros (`TD_PARAMETROS`, editables por el Administrador sin tocar código)

`clave.longitudMinima` (10) · `clave.requiereMayuscula/numero/especial` (sí) · `clave.intentosMaximos` (5) · `pago.toleranciaDias` (5) · `cupo.reservaDias` (3) · `smtp.host/puerto/usuario/ssl/remitente` · `notificaciones.destinatariosPagos` · `archivos.tamanoMaximoMB` (10) · `archivos.extensionesPermitidas` (pdf,jpg,png).
La contraseña SMTP no se guarda en BD: viene de secretos/variables de entorno.

## 4. Pantallas por rol

**Comunes:** Login (con "Registrarme" en el portal de Alumnos), Cambio de clave obligatorio, Mi perfil / cambiar clave, Olvidé mi clave **(fuera de alcance, no pedido)**.

| Rol | Pantallas |
|---|---|
| **Administrador** | Dashboard · Usuarios internos (alta con clave provisoria, activar/desactivar, restablecer) · Profesores (listado/alta/edición) · Alumnos (listado, **alta parcial**, legajo con 7 pestañas) · Propuestas (alta, componentes, ediciones, cronograma y docentes por clase, aranceles, cupos) · Inscripciones (listado, alta manual, lista de espera, cancelar) · Pagos (pendientes/aprobados/rechazados, registro manual, validar) · Facturas pendientes · Configuración (parámetros, catálogos) |
| **Supervisor** (solo lectura/reportes) | Dashboard · Alumnos y legajo (lectura) · Propuestas/Ediciones (lectura) · Ocupación y listas de espera · Resumen de asistencia · Pagos (lectura) |
| **Contaduría** | Dashboard · Pagos (validar/rechazar con motivo, registro manual de efectivo/tarjeta) · Solicitudes de factura (marcar gestionada) · Cuotas vencidas · Pagos por alumno y por edición |
| **Profesor** | Dashboard · Mis ediciones · Próximas clases · **Tomar asistencia** (grilla rápida, "marcar todos presentes", 1 clic por alumno) · Alumnos de mi edición (lectura) |
| **Alumno** | Dashboard · Completar legajo (primer ingreso) · Propuestas disponibles (inscripción cerrada/flexible, lista de espera) · Mis propuestas · Mis pagos (informar pago + comprobante + factura) · Mis asistencias/faltas · Mi legajo |

Enlace del email de pago: `/pagos/{id}/validar` → exige login; recién autenticado y con rol Administrador/Contaduría muestra Confirmar/Rechazar (nunca aprueba por GET).

## 5. Reglas críticas → tests automatizados (sección 12)

| # | Regla | Test |
|---|---|---|
| 1 | No se supera el cupo; al agotarse → lista de espera; al liberar, se promueve por orden | dominio + integración concurrente (N hilos, cupo K) |
| 2 | Activo/Inactivo derivado de inscripciones | dominio + vista |
| 3 | Inscripción con arancel solo se confirma con pago aprobado; gratuita se confirma directo | dominio + integración |
| 4 | Tolerancia de pago en cuotas (día límite + gracia, con `FakeClock`) | dominio |
| 5 | Política de clave en alta, cambio y auto-registro; primer ingreso obliga a cambiar | dominio + integración |
| 6 | Profesor solo ve sus ediciones y alumnos (404/403) | integración |
| 7 | Edición con varios docentes por clase | dominio + integración |
| + | Rutas sin `[Roles]` → 403; link de email no aprueba sin sesión | integración |

## 6. Orden de implementación (Fase 2)

1. **Base técnica + autenticación/usuarios** (solución, config, BD, SPA shell/tema, login, cambio de clave, usuarios, parámetros, seed de roles)
2. **Profesores**
3. **Alumnos** (CRUD, alta parcial, legajo con pestañas, novedades)
4. **Propuestas educativas** (catálogos, propuesta/componentes/ediciones, cronograma y docentes, aranceles, cupos)
5. **Inscripciones** (cerradas y flexibles, lista de espera, cuotas)
6. **Asistencia**
7. **Pagos y facturación** (registro, validación, email, tolerancia)
8. **Autogestión de alumnos** (auto-registro, circuito A y B)
9. **Dashboards por rol** + verificación final (Fase 3)

Cada módulo cierra con: build verde, tests de sus reglas y prueba manual del circuito.

## 7. Entregables (mapeo)

`db/*.sql` · `README.md` · `ARQUITECTURA_REFERENCIA.md` (hecho) · `SUPUESTOS.md` (junto con la Fase 2) · pruebas xUnit · SPA.

## 8. Supuestos que voy a registrar en `SUPUESTOS.md`

- Un usuario = un rol. Supervisor: lectura amplia y reportes, sin usuarios ni validación de pagos. Administrador y Contaduría validan pagos.
- Auto-registro crea usuario (rol Alumno) + legajo básico (nombre, DNI, email) sin inscripciones ⇒ Inactivo.
- Cupo: `PENDIENTE_PAGO` **reserva** lugar `cupo.reservaDias` días (parametrizable); vencida la reserva sin pago, se libera y se promueve la lista de espera.
- Inscripción flexible: el alumno se inscribe a la edición de la propuesta (una sola inscripción con su arancel) y elige ofertas de componentes con su propio cupo y lista de espera.
- Arancel de edición prevalece sobre el de la propuesta. Beca: porcentaje o monto fijo, aplicada a la inscripción.
- Tolerancia: la cuota vence en `feVencimiento`; pasados `pago.toleranciaDias` sin pago aprobado se deshabilita la cursada (`snCursadaHabilitada = 0`) y se rehabilita al aprobarse el pago.
- Un pago puede cubrir una cuota o la inscripción completa (arancel único/matrícula); no hay pagos parciales ni imputación a varias cuotas.
- Asistencia: estados iniciales Presente, Ausente, Ausente con justificación (no cuenta falta) y Tarde (habilitado, no cuenta falta; parametrizable en el catálogo).
- Comprobantes: PDF/JPG/PNG hasta 10 MB, guardados en disco fuera del webroot.
- "Olvidé mi clave" no está en el alcance: la clave se restablece desde Administración.
