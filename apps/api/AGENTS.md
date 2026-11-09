# API Guidelines (`apps/api`)

NestJS 12, Knex 3 + `mysql2` (MySQL), `jose`, zod 4. ESM con `nodenext` y decoradores. Misma arquitectura que `aditus-procurement`.

## Arquitectura

- Carpeta por feature `src/<feature>/`: controller → service → repository. El **puerto** es una clase abstracta (token de DI) con los tipos de dominio (`*.repository.ts`); el **adaptador** `Knex<Feature>Repository` mapea filas `cd/fe/nu/ds/sn` a objetos camelCase. El módulo cablea `{ provide: Puerto, useClass: Adaptador }`. Services y controllers nunca importan Knex.
- Dominio puro y testeable sin BD en `*.domain.ts` (`password-policy`, `arancel`, `edicion`, `inscripcion`, `asistencia`, `pago`) con su `*.spec.ts`.
- **Auth** (`src/auth/`): `JwtAuthGuard` → `CurrentUserGuard` (carga el usuario vigente; clave provisoria ⇒ solo `@AllowPasswordChange()`) → `RolesGuard` **fail-closed** (ruta no pública sin `@Roles`/`@AnyUser` ⇒ 403). Token en cookie `tipsys_session` o `Authorization: Bearer`. Clave: PBKDF2 + salt (`PasswordHasher`); política parametrizable (`PasswordPolicyService`).
- **Transacciones**: `Transactions.run(fn)` con `AsyncLocalStorage`; los repositorios obtienen la conexión de `KnexConnection.current()` y no abren transacciones propias.
- **Cupo**: la asignación y la promoción de lista de espera viven en procedimientos (`db/03_procedures.sql`) que bloquean la edición con `FOR UPDATE`; los errores salen como `SIGNAL` y `SeatError` los traduce a HTTP.
- `EdicionHooks` (registro de reacciones): Inscripciones se suscribe a cambios de cupo y a la cancelación de una edición sin que Ediciones lo conozca.
- **Reloj** (`common/clock.ts`): los plazos usan el puerto `Clock` (tests con `FakeClock`). "Hoy" en `America/Argentina/Buenos_Aires`.
- **Email** (`notifications/email.ts`): `EmailTransport` (SMTP configurable en `TD_PARAMETROS` + `SMTP_PASSWORD`; sin host, log) y `EmailService`, que registra en `TD_EMAILS` y nunca rompe la operación. **Archivos** (`files/`): puerto `FileStore` (disco fuera del webroot / memoria en tests).
- **Historial** (`history/`): `History.record` en `TD_HISTORIAL` dentro de la transacción en curso.
- Errores: `AllExceptionsFilter` (HTTP tal cual; el resto con id de referencia). 404 si no puede ver el recurso, 403 si lo ve sin permiso.

## Convenciones

- Nomenclatura de BD fijada por el pedido: `TD_/TR_`, `SP_`, `VW_`; campos `cd/fe/nu/ds/sn`.
- Un parámetro nuevo se agrega a `db/04_seed.sql` (`TD_PARAMETROS`) y se lee con `SettingsService`; nada parametrizable queda fijo en el código.
- Variables de entorno nuevas: `src/config/env.schema.ts` y `.env.example`.
- Estilo: comillas simples, `;`, 2 espacios, ~100–140 columnas; comentarios y mensajes en español.

## Comandos

```powershell
pnpm dev                 # nest start --watch
pnpm db:apply            # aplica db/*.sql + seed (+ demo); --test usa <DB_NAME>_test
pnpm test                # unitarias
pnpm test:e2e            # e2e (recrea <DB_NAME>_test)
pnpm typecheck
```

Los e2e usan `createTestApp()` (`test/support/test-app.ts`): reloj, almacén de archivos y transporte de email falsos; `sessionFor(usuario)` inicia sesión resolviendo el cambio de clave provisoria.
