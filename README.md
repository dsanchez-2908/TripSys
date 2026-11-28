# TipSys — Etapa 1

Sistema de gestión de **Tip Travel School — Escuela Politécnica de Turismo** (la escuela de la agencia de viajes Tip Travel, que dicta cursos, especializaciones, campus y talleres): alumnos y profesores, propuestas educativas, inscripciones, asistencia y pagos, con autogestión de alumnos. La Etapa 2 (campus virtual) no está implementada; el modelo la deja preparada (ver `SUPUESTOS.md`).

- `ARQUITECTURA_REFERENCIA.md` — hallazgos del repo y la UI de referencia (aditus-procurement / gestion-rrhh).
- `PLAN_ETAPA1.md` — plan, modelo de datos, pantallas y reglas. `SUPUESTOS.md` — supuestos tomados.

## Stack

Monorepo pnpm con dos apps (misma arquitectura que aditus-procurement; en producción la API sirve el SPA en `/` y expone `/api/*`):

| App | Tecnología |
|---|---|
| `apps/api` | NestJS 12 · Knex 3 + `mysql2` (MySQL 9) · `jose` (JWT) · zod · Vitest + supertest |
| `apps/web` | React 19 · Vite · MUI 9 + DataGrid · TanStack Router/Query/Form · zod · zustand |

## Requisitos

- Node `>=26.13 <27` y pnpm 11 (`npm install -g pnpm@11.5.0`).
- MySQL 8/9 accesible (probado con MySQL Community Server 9.5) con un usuario que pueda crear bases.

## Configuración

```powershell
pnpm install
Copy-Item apps\api\.env.example apps\api\.env      # y completar los valores
Copy-Item apps\web\.env.example apps\web\.env      # opcional
```

En `apps/api/.env` completar como mínimo `DB_USER`, `DB_PASSWORD`, `JWT_SECRET` (32+ caracteres) y `SEED_PROVISIONAL_PASSWORD`. **No hay credenciales en el código ni en archivos versionados**: `.env` está ignorado por git y `.env.example` solo trae valores vacíos. La clave SMTP va en `SMTP_PASSWORD`; el resto de la configuración de email (servidor, puerto, remitente, destinatarios) se edita en la pantalla **Configuración** del Administrador.

## Base de datos

```powershell
pnpm db:apply            # crea/actualiza el esquema `tipsys` y carga seed + datos demo
pnpm db:apply -- --sin-demo   # sin propuestas de ejemplo
```

Los scripts están en `apps/api/db/` y son **re-ejecutables**: `01_schema.sql` (tablas `TD_*`), `02_views.sql` (`VW_*`), `03_procedures.sql` (`SP_*`, cupo atómico), `04_seed.sql` (roles, catálogos, parámetros). Después se crean los usuarios iniciales y los datos demo. Usuarios: `admin`, `supervisor`, `contaduria`, `profesor`, `alumno` (y `profesor2`), todos con la clave provisoria de `SEED_PROVISIONAL_PASSWORD` y **cambio obligatorio en el primer ingreso**.

Nomenclatura: tablas `TD_`/`TR_`/`TMP_` en mayúscula; campos `cd` (id), `fe` (fecha), `nu` (número), `ds` (texto), `sn` (sí/no) + PascalCase; procedimientos `SP_`, vistas `VW_`.

## Ejecutar

```powershell
pnpm dev                 # API en :3000 y SPA en :5173 (proxy /api -> :3000)
```

Abrir http://localhost:5173. Producción: `pnpm build`, definir `WEB_DIST_PATH=../web/dist` y `node apps/api/dist/main.js` (con `COOKIE_SECURE=true` detrás de HTTPS).

## Pruebas

```powershell
pnpm --filter @tipsys/api test         # unitarias (dominio puro, sin BD)
pnpm --filter @tipsys/api test:e2e     # e2e contra la base `<DB_NAME>_test` (se recrea sola)
pnpm typecheck
```

Los e2e cubren las reglas críticas: cupo y lista de espera en orden (con concurrencia), estado Activo/Inactivo derivado, confirmación solo con pago aprobado, tolerancia de pago, política de clave y cambio obligatorio, acceso del profesor solo a lo suyo, varios docentes por edición, y los circuitos A y B de punta a punta. Se suman las reglas post-demo: plazo de la clave provisoria y bloqueo, recuperación de acceso, becas (solicitud, evaluación, reserva y recálculo de cuotas), factura como archivo, cupos ocultos, clases virtuales, asistencia de una sola carga con corrección por Administración/Supervisión, mails de la lista de espera y búsquedas avanzadas.

## Roles

Administrador, Supervisor, Contaduría, Profesor y Alumno; cada uno con su portal y dashboard. Cada usuario ve y opera solo lo que corresponde a su rol (guard fail-closed: un endpoint sin `@Roles` responde 403).
