# ARQUITECTURA_REFERENCIA

Hallazgos de la Fase 0. Fuentes: repo `C:\Repo\aditus-procurement` (estructura, `AGENTS.md` raíz, de `apps/api` y de `apps/web`, `DESIGN.md`, `package.json`, `src/auth`, `migrations/`) y UI `gestion-rrhh.aditus-dev.com.ar` (solo lectura: login, dashboard y listado de Legajos).

> Alcance: leí las guías y la estructura y verifiqué el código de auth/migraciones; no recorrí cada módulo de dominio (aprobaciones, licitaciones, etc.), que no aplican a TipSys.

## 1. Hallazgo clave: el stack del repo de referencia NO es .NET

| Capa | aditus-procurement | Pedido para TipSys |
|---|---|---|
| Lenguaje API | TypeScript 6 / Node 26, **NestJS 12** | **C# / .NET 8** |
| Acceso a datos | **Knex 3** (query builder, sin ORM) + `mssql` | **MySQL 9.5** |
| Front | **React 19 SPA**, Vite 8, MUI 9 + DataGrid, TanStack Router/Query/Form, zod, Zustand, lucide | "prevalece el repo" → mismo front |
| Auth | **Keycloak** (PKCE) + `jose` | usuarios y hash en BD |
| Tests | Vitest (unit + e2e con supertest) | xUnit |

Se traduce **la arquitectura y los patrones**, no las librerías de Node (ver `PLAN_ETAPA1.md` §1 y §8).

> **Resolución (confirmada por el cliente):** TipSys NO usa .NET: adopta el stack de la referencia — **NestJS 12 + Knex 3 + MySQL (`mysql2`)** en la API y **React 19 + MUI 9 + TanStack** en el SPA. Se mantiene la excepción pedida: usuarios y credenciales en la base de datos (hash PBKDF2 con salt) en lugar de Keycloak, con JWT (`jose`) en cookie HttpOnly. La tabla de la sección 6 se lee, para la API, como "Reutiliza" todo salvo Keycloak/SQL Server/`mssql`.

## 2. Estructura del repo

Monorepo pnpm con dos apps; en producción **una sola imagen**: la API sirve el SPA en `/` y expone `/api/*`.

```
apps/api   API (carpeta por feature)      migrations/ seeds/ test/ src/
apps/web   SPA React                      src/{routes,features,api,components,auth}
docs/      especificación, planes por fase, seguimiento (issues.md / insights.md)
AGENTS.md  guías globales (+ una por app)
```

## 3. Patrones de la API

- **Carpeta por feature**: `src/<feature>/<feature>.<rol>.ts` con flujo **controller → service → repository**.
- **Puerto/adaptador**: el puerto es una clase abstracta (token de DI) con tipos de dominio y esquema de validación (zod); el adaptador `Knex<Feature>Repository` mapea filas `snake_case` a objetos `camelCase`. El módulo cablea `{ provide: Puerto, useClass: Adaptador }`. Service y controller nunca importan Knex.
- **Dominio puro** en `*.domain.ts`, testeable sin BD. Vistas por audiencia (`*Views`): el portal nunca recibe el estado interno.
- **Estados**: catálogo en código (`STATE_CATALOG`) con etiqueta y tono por audiencia; el estado cambia solo por `*Transitions.transition` (UPDATE condicional + historial + bandeja en una transacción). CHECK en BD para los valores válidos.
- **Transacciones**: `Transactions.run(fn)` con `AsyncLocalStorage`; los repositorios toman la conexión de `KnexConnection.current()` y no abren transacciones propias.
- **Concurrencia**: bloqueo `UPDLOCK` para asignaciones; el conflicto responde 409.
- **Auth/autorización**: guard global JWT; rutas abiertas con `@Public()`; **`RolesGuard` fail-closed** (ruta no pública sin `@Roles(...)` → 403); los roles viven en la tabla `user_role` (no en el token); 404 si el usuario no puede ver el documento y 403 si lo ve sin permiso.
- **Puertos para sistemas externos / tiempo**: `Clock` (con `FakeClock` en tests), `AttachmentStore` (con `InMemoryAttachmentStore`), `TaxValidator` simulado, envío de email con `nodemailer` detrás de una interfaz.
- **Historial** (`DocumentHistory.record`), **notificaciones** (`Notifications.notify`, polling 30 s), **numeración de negocio** con `SEQUENCE`.
- **Config**: variables validadas por esquema (`config/env.schema.ts`) + `.env.example`; `.env*` ignorados salvo `.env.example`/`.env.production` (placeholders). Fechas "hoy" en `America/Argentina/Buenos_Aires`.
- **Errores**: filtro global (`all-exceptions.filter`); 400/409 se muestran tal cual en pantalla.
- **Logging/observabilidad**: módulo `logging` + OpenTelemetry (OTLP).
- **BD**: migraciones versionadas por fecha (`2026MMDDhhmmss_<nombre>.ts`), `table-conventions` (`entityId`, `auditColumns`), tablas de unión con clave compuesta y sin auditoría; seeds separados.
- **Tests**: unit (~5 s, sin BD) y e2e opt-in contra BD compartida con `createTestApp` (inyecta `FakeClock` y adaptadores en memoria).
- **Estilo**: comillas simples, 2 espacios, ~100 columnas; sin linter. Comentarios, mensajes y commits en **español**; identificadores/tablas/rutas en inglés (en TipSys la nomenclatura de BD la fija el pedido, sección 4).

## 4. Patrones del front (SPA)

```
ruta fina (loader: ensureQueryData + useSuspenseQuery) → features/<x> → api/<x>.ts → apiFetch → /api
```

- Rutas finas (TanStack Router, file-based); los layouts no viven en `__root`; su `beforeLoad` asegura sesión y carga `GET /me` como `context.me`.
- **Shells por audiencia** (`_internal` con sidebar, `portal`, `/no-access`); destino decidido en un único lugar (`homePathOf(me)`); menú filtrado por rol (`NavItem.roles`).
- `features/<x>/`: componentes presentacionales, `<x>.queries.ts`, `<x>.schema.ts` (zod), `<x>.rules.ts` (qué acciones caben según estado y rol; la UI no lo infiere).
- HTTP solo vía `api/http.ts` (`apiFetch`, `ApiError`); tipos a mano por recurso.
- Piezas compartidas: `StateChip`, `HistoryPanel`, `AttachmentsPanel`, `ConfirmDialog`, `data-table/`, `PageHeader`/breadcrumb.
- IDs `string`; formularios con valores iniciales `''`.

## 5. UI de referencia (gestion-rrhh / Scuadra) y `DESIGN.md`

Verificado en el sitio: tipografía **Poppins** (`antialiased`), tema claro y oscuro, sidebar fijo de **240 px** con logo + marca, ítems con ícono Lucide y badge azul de conteo, footer con avatar, header de página de 64 px con título en verde, **botón primario verde** (`Nuevo`), pestañas subrayadas (`Listado / Organigrama`), buscador + `Filtros` + acciones, tabla con avatar de iniciales en la columna de nombre y checkbox verde, tarjetas de KPI con ícono, valor grande y leyenda, diálogos con ícono circular verde.

| Token | Claro | Oscuro |
|---|---|---|
| Fondo app | `#FBFAF6` (off-white cálido) | `#1D1E20` (slate) |
| Superficie / card | `#FFFFFF` | `#2A2B2D` |
| Hover / activo / muted | `#F3F1EC` | `#353638` |
| Texto / secundario | `#0A0A0A` / `#55534E` | `#F3F4F5` / `#A8A9AC` |
| Borde | `#E9E7E3` | blanco 12 % |
| Marca (`--brand`) | `#166534`; escala 50–950 derivada con `color-mix` | escala fija hue 142 |
| Error | `#E7000B` | `#FF6467` |

- Radio base 10 px (botón/input 10, card 14, badge pill, nav 8); **sin sombras** (borde fino); texto base 14 px, controles de 32 px.
- Estados (`StatusBadge`, pill con punto): Borrador gris · Pendiente amarillo (pulso) · Enviado azul · Aprobado verde · Rechazado rojo · Requiere cambios ámbar · Error naranja.
- Sidebar colapsable a 64 px, drawer en mobile (< md); respeta `prefers-reduced-motion`.

**Decisión para TipSys:** el pedido dice "debe verse igual" que gestion-rrhh, así que se adopta el **acento verde de marca** (botón primario, títulos, links, foco) del origen. `DESIGN.md` de Procurement lo desactiva a propósito (monocromo), pero TipSys sigue al sitio de referencia. En MUI 9 se mapea con `createTheme` + `colorSchemes`/`cssVariables` (hex, no `oklch`), Poppins vía `@fontsource/poppins`, `shape.borderRadius` según §4 de `DESIGN.md`.

## 6. Qué se reutiliza y qué se reemplaza

| Reutiliza | Reemplaza |
|---|---|
| Monorepo `apps/api` + `apps/web`, una imagen | NestJS → ASP.NET Core 8 |
| Feature-folder + controller/service/repository + puerto/adaptador | Knex → Dapper + MySqlConnector (SQL explícito, sin ORM) |
| Roles fail-closed, 404/403, transacción por contexto, `Clock`, historial | Keycloak/`jose` → usuarios en BD + hash PBKDF2 + JWT propio |
| Estados en código + CHECK, dominio puro testeable | `nodemailer` → `IEmailSender` (MailKit / log en desarrollo) |
| SPA React/MUI/TanStack, shells por audiencia, `rules.ts` | Vitest → xUnit |
| Migraciones versionadas + seeds, config validada, `.env.example` | Migraciones Knex → scripts SQL ordenados y re-ejecutables (pedido sección 4) |
