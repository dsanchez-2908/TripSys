# Web Guidelines (`apps/web`)

SPA de TipSys para Tip Travel School — Escuela Politécnica de Turismo. Réplica de la arquitectura de `aditus-procurement/apps/web`, con el layout de Scuadra y la identidad de la escuela (azul del logo `#0061B2`). El nombre de la institución vive en `src/brand.ts`; el logo en `public/logo-tip.png` (completo) y `public/logo-tip-mark.png` (círculo, sidebar y favicon). Textos de UI en español (Argentina, "vos"); identificadores de código en inglés salvo términos del dominio.

## Stack

React 19, Vite 8, MUI 9 + `@mui/x-data-grid` (+ `@mui/x-charts` para dashboards), TanStack Router (file-based) / Query / Form, zod 4, Zustand 5, `react-call` (diálogos), `lucide-react`, `@fontsource/poppins`. Comandos: `pnpm dev` (puerto 5173, proxy `/api` → `http://localhost:3000`), `pnpm typecheck`, `pnpm build` (`tsc --noEmit && vite build`).

## Arquitectura y flujo de datos

```
ruta fina (loader: ensureQueryData + useSuspenseQuery) → features/<x> (queries, componentes) → api/<x>.ts → apiFetch → /api
```

- **Rutas finas** (`src/routes`): solo `loader` + composición. `__root.tsx` es únicamente un `Outlet` con `RootErrorPage`. El layout `_app` (pathless) llama `GET /me` en su `beforeLoad` (`ensureMe`), expone `context.me`, redirige a `/login` ante 401 y a `/cambiar-clave` si `me.mustChangePassword`, y monta el shell `AppLayout` con el menú del rol. `routeTree.gen.ts` lo genera el plugin de Vite (se versiona; no editar). `.tanstack/` está ignorado.
- **HTTP**: toda llamada sale por `src/api/http.ts` (`apiFetch`, `ApiError` con `status`, `code`, `messages`; `credentials: 'include'`, la sesión es una cookie HttpOnly). Un 401 o un 403 `CAMBIO_CLAVE_REQUERIDO` en cualquier llamada dispara `setSessionHandler` (registrado en `main.tsx`: limpia el caché y navega a `/login` o `/cambiar-clave`). Las llamadas que resuelve un guard (`/me`, login, cambio de clave) pasan `handleSession: false`. Los mensajes del API (`message: string | string[]`) se muestran con `ApiErrorAlert` o `notify.error`.
- **Features** (`src/features/<feature>/`): componentes presentacionales, `<feature>.queries.ts` (queryOptions + mutations), `<feature>.schema.ts` (zod) y `<feature>.rules.ts` (qué acciones caben según estado/rol: la UI no lo infiere por su cuenta). Los tipos del API están a mano en `src/api/<recurso>.ts`.
- **Ids numéricos**: en este proyecto los ids son enteros. Validar params y `search` con `z.coerce.number().int()`; sin ids string.

## Rutas por rol

```
__root            Outlet
├─ /login         pública (si ya hay sesión, redirige al inicio)
├─ /registro      pública: auto-registro de alumnos
├─ /cambiar-clave sin shell: cambio obligatorio (primer ingreso) y voluntario
└─ _app           layout autenticado + AppLayout (sidebar + header)
   ├─ /           redirige a homePathOf(me)
   ├─ /no-access  rol que no corresponde a la sección pedida
   ├─ /$          404 dentro del shell
   ├─ /admin       (requireRole ADMINISTRADOR)  → index, usuarios, configuracion
   ├─ /supervisor  (SUPERVISOR)   → index
   ├─ /contaduria  (CONTADURIA)   → index
   ├─ /profesor    (PROFESOR)     → index, ediciones, clases
   └─ /alumno      (ALUMNO)       → index, legajo, propuestas, mis-propuestas, pagos, asistencias
```

- Cada portal es un layout (`routes/_app/<rol>.tsx`) cuyo `beforeLoad` llama `requireRole(context.me, '<ROL>')` (redirige a `/no-access`); sus pantallas cuelgan de `routes/_app/<rol>/`.
- `features/session/home-path.ts` (`homePathOf`) es la **única** decisión del inicio por rol.
- Los `index` de cada portal son dashboards reales (ver «Portales y dashboards»).

## Portales y dashboards

- **Registro público**: `/registro` (`features/registro`) llama `POST /auth/register` (deja la sesión iniciada) y lleva a `/alumno`. `/login` y `/registro` aceptan `?next=<ruta interna>` (`features/auth/next-path.ts` lo valida) para volver a donde estaba el usuario.
- **Portal Alumno** (`routes/_app/alumno/*`, `features/portal-alumno`, `api/portal-alumno.ts`): `legajo` (pestañas por `?tab=`; con `perfilCompleto` en false abre «Perfil académico y laboral» y avisa), `propuestas` (+ `$edicionId`), `mis-propuestas`, `pagos` (`?inscripcion=`/`?cuota=` abren el formulario «Informar pago»), `asistencias`. La inscripción (`enroll-flow.tsx`) decide según `accion` y, ante `code: 'PERFIL_INCOMPLETO'`, lleva al legajo. «Informar pago» (`InformarPagoDialog`) es multipart; los medios `soloManual` no se informan. Los comprobantes se abren con la URL `/api/mis-pagos/:id/comprobante` (cookie de sesión).
- **Portal Profesor** (`routes/_app/profesor/*`, `features/portal-profesor`, `api/portal-profesor.ts`): `ediciones` (+ `$id`, con `GET /mis-ediciones/:id/clases` y el resumen de asistencia), `clases` (próximas) y `clases/$id/asistencia` (toma rápida pensada para el celular: estados activos de `/catalogos/estados-asistencia`, solo se envían los alumnos con estado elegido, respeta `puedeTomarAsistencia`).
- **Dashboards**: un único `GET /dashboard` cuyo objeto depende del rol (`api/dashboard.ts`, unión discriminada por `role`). `features/dashboard`: `useDashboard('<ROL>')` + un componente por rol (`AdminDashboard`, `SupervisorDashboard`, `ContaduriaDashboard`, `ProfesorDashboard`, `AlumnoDashboard`) armados con `dashboard-parts.tsx` (`DashboardGreeting`, `StatGrid`, `ListSection`, `ListRow`, `DashLink`/`DashButton`). Los enlaces al back-office se pasan como texto (`DashLink to="/admin/pagos"`, navegan con `router.history`), así no dependen de que la ruta exista al compilar. Las mutaciones del portal invalidan `['alumno']`, `['profesor']` y `['dashboard']`.
- Componentes nuevos compartidos: `Section`/`EmptyState` (tarjeta con título), `LinkText` (enlace de texto del router). Helpers de fecha/hora en `lib/schedule.ts` (`todayIso`, `formatHours`).
- El menú de estos roles vive en `components/layout/nav-portals.ts` y `nav-dashboards.ts`.

## Back-office (Administración, Supervisión, Contaduría)

- **La misma pantalla se publica en cada portal**: el componente vive en `features/<x>` y cada rol tiene su ruta fina (`routes/_app/admin|supervisor|contaduria/<x>`) que solo la compone. Las acciones se ocultan con `<feature>.rules.ts` según `useMe().role` (Administración opera; Supervisión solo lee; Contaduría valida pagos). Los enlaces entre pantallas usan `features/session/backoffice.ts` (`detailTo(role, 'alumnos' | 'propuestas' | 'ediciones' | 'asistencia')`, `listTo`), que arma la ruta del portal del rol. El menú está en `components/layout/nav-backoffice.ts` (un bloque por rol; `section`: Gestión / Finanzas / Sistema).
- **Detalles con breadcrumb**: `<seccion>.tsx` (layout con `Outlet` y `breadcrumb`), `<seccion>/index.tsx` (listado) y `<seccion>/$id.tsx` (`params: idParams` de `lib/route-params.ts`, `breadcrumb` en función del dato del loader). Las pestañas (`components/TabsView`) montan solo la activa, con su propio `Suspense`.
- **Features**: `alumnos` (listado, alta parcial, legajo con 7 pestañas; Contaduría solo ve Información personal, Contacto y Pagos), `profesores`, `propuestas` (datos, componentes con orden, `ArancelForm` por tipo, ediciones), `ediciones` (indicadores de cupo, transiciones de estado con confirmación y error del API, arancel propio/vigente, ofertas de componentes si es flexible, cronograma con docente por clase, inscriptos/espera), `inscripciones` (listado + `InscripcionDrawer` con cuotas, componentes, cancelar/cerrar), `pagos` (pestañas por estado, `PagoDetailDrawer`, registro manual multipart, `ComprobanteViewer`, cuotas vencidas), `facturas`, `catalogs` (pestaña «Catálogos» de Configuración, CRUD genérico según `GET /catalogos`), `asistencia` (resumen general y por edición, solo lectura).
- **Link del email de pagos**: `routes/_app/pagos.$id.validar.tsx` (Administración y Contaduría). Sin sesión, `_app` redirige a `/login?next=<url>` (`ensureMe(queryClient, next)`). Abrir el link nunca aprueba: hay que usar el botón.
- **Piezas reutilizables nuevas**: `FormModal`/`FieldRow` (cáscara de diálogos con formulario), `ReasonDialog` (pide motivo y ejecuta una acción), `ProvisionalPasswordDialog` (restablecer clave de cualquier persona), `DetailDrawer`, `SectionCard`, `FieldList`, `FilterSelect`, `TabsView`, `FormAutocompleteField`, `features/status/StatusChips` (tonos por estado de inscripción, pago, edición, cuota), `lib/invalidate.ts` (`invalidateBusinessData`: toda mutación de negocio invalida todo salvo sesión y catálogos), `lib/forms.ts` (`parseDecimal`, `toId`, `emptyToNull`).
- **Roots de `react-call`**: cada diálogo se monta una sola vez por pantalla. `PagoDetailDrawer` e `InscripcionDrawer` ya traen el `<ReasonDialog />`; no volver a montarlo en la página que los use.
- Los selects de los formularios leen `/catalogos/:name` con `useCatalogOptions(name)`. Los ids viajan como texto en los formularios y se convierten con `toId`.

## Cómo agregar…

**Una pantalla**: crear `routes/_app/<rol>/<nombre>.tsx` con `createFileRoute('/_app/<rol>/<nombre>')`, `staticData: { breadcrumb: 'Título' }` (es el `h1` azul de marca del header), `loader` con `queryClient.ensureQueryData(...)` y el componente que compone la feature. Las acciones del header van con `<PageActions>…botones…</PageActions>`. Con `pnpm dev` o `pnpm build` el plugin actualiza `routeTree.gen.ts`. La lógica vive en `features/<feature>/` + `api/<recurso>.ts`.

**Un ítem de menú**: agregar una entrada en el archivo del área (`nav-backoffice.ts`, `nav-portals.ts` o `nav-dashboards.ts`; `navigation.ts` los reúne): `{ to, label, icon (lucide), roles: [...], exact?, section? }`. El menú se filtra por `me.role` con `visibleNavItems`.

**Un listado**: `DataTable` (`components/data-table`): DataGrid compacto en español con `searchPlaceholder` (búsqueda rápida; para columnas compuestas usar `valueGetter`), `rowActions` (menú de tres puntos con `RowAction`), `emptyMessage`, `fit="fill" | "content"`.

**Un formulario/diálogo**: TanStack Form + schema zod (`validators: { onChange: schema }`) con los campos de `components/form/FormFields.tsx` (`FormTextField`, `FormSelectField`, `FormCheckboxField`, `FormDateField`, `ReadOnlyField`) y `PasswordField`. Diálogos con `react-call` (`createCallable`): se abren con `X.call(props)` y su `<X />` (Root) se monta una vez en la página. `ConfirmDialog` ya está montado en `AppLayout`. Usar siempre `components/Dialog` (no cierra con click afuera).

## Componentes compartidos

`AppLayout`, `PageHeader`/`PageActions`, `ConfirmDialog`, `Dialog`, `DataTable`, `StateChip` (`tone`: neutral/info/warning/success/error + `label`), `StatCard` (KPI de dashboards), `UserAvatar`, `LoadingScreen`, `PageErrorNotice`/`PageNotFoundNotice`, `ApiErrorAlert`, `AppSnackbar` + `notify.success/error(...)` (store de Zustand, montado en `AppLayout`), `lib/format.ts` (`formatDate`, `formatDateTime`, `formatMoney` ARS, zona `America/Argentina/Buenos_Aires`), `lib/useDebounced.ts`.

## Convenciones

- Estilo: comillas simples, `;`, comas finales, 2 espacios, ~100 columnas. Comentarios solo donde aclaran, en español.
- Visual (`theme.ts`): Poppins, modo claro/oscuro con `colorSchemes` + `cssVariables` (clase `dark`, clave `tipsys-theme-mode`; `index.html` aplica la clase antes del primer paint). Marca `#0061B2` (botón primario, azul del logo; los estados "éxito" siguen en verde por semántica), títulos `palette.brand.title`, sin sombras (bordes de 1 px), controles de 32 px, radios 10/14/pill. Usar tokens del tema (`bgcolor: 'secondary.main'`, `'brand.tint'`, `palette.tones.*`), no colores fijos.
- Fechas `dd/MM/yyyy`, moneda ARS vía `Intl` (`es-AR`).
- Las claves provisorias no se escriben en el código; la política de clave la valida el API (se muestran todas sus violaciones).

## Ajustes post-demo (noviembre 2026)

- **Público**: `/olvide` (`?vista=ayuda` abre el pedido de ayuda a Administración) y `/restablecer?token=` (`features/auth`, `api/recovery.ts`, comparten `AuthShell`); `/restablecer` no redirige aunque haya sesión. `/login` maneja el 403 `CLAVE_PROVISORIA_VENCIDA` y enlaza a la recuperación.
- **Alumno**: `mis-clases` (`UnirmeButton`, link solo de alumnos). Cupos ocultos: solo `CupoChip` («Lugares disponibles» / «Sin cupo disponible»); nunca mostrar cantidades. Becas: `beca-flow` (`SolicitarBecaDialog` + `useSolicitarBecaFlow`), `BecaChip`/`BecaAviso`, `ImporteConBeca` para todo importe de cuota o pago, reglas en `portal-alumno.rules` (`becaBadge`, `puedeSolicitarBeca`, `esTransferencia`). Mis pagos: descarga de factura (`/api/mis-pagos/:id/factura`) y `DatosTransferenciaBox` en «Informar pago».
- **Profesor**: `ClaseItem` + `ClaseVirtualAcciones` (clases virtuales); `ediciones/$id` oculta las clases con asistencia cargada (toggle); `asistenciaCargada`/`puedeTomarAsistencia` definen el solo lectura; la primera carga es definitiva, exige a todos los alumnos y pide confirmación.
- **Back-office nuevo**: `features/solicitudes-acceso` (solo Administración), `features/becas` (Administración y Supervisión; `BecaImporte` y `SolicitudBecaEstadoChip`), `features/lista-espera`, control de asistencia (`/asistencia-pendiente`) y roster de clase (`/clases/$id/asistencia`, admite corrección parcial), `/consulta-pagos` en los tres roles (CSV con `pagosExportUrl`), Usuarios con todos los roles (filtro y búsqueda en el servidor), facturas con «Subir factura» (`SubirFacturaDialog`).
- **Búsqueda avanzada**: `components/AdvancedSearchPanel` + `*.search.ts` (`campos`, `toFiltro`) en Alumnos, Profesores y Consulta de pagos; el filtro completo va en la query key (el filtrado es del servidor). Selects de propuesta/edición: `useEdicionPropuestaOptions`.
- **Otros compartidos**: `CopyValueButton`, `DataTable pinActions` (acciones fijas a la derecha), `ProvisionalAccessNotice`, `ClaseVirtualLinks`, `NavItem.badge` (`'becas' | 'solicitudes-acceso'`: contador de pendientes en el menú).
## Ajustes de diciembre 2026

- **Cupo opcional**: `Edicion.cupoMaximo`/`disponibles` y `ocupacion[].porcentaje` pueden ser `null` («Sin límite»): usar siempre `lib/cupo.ts` (`cupoText`, `ocupacionText`, `disponiblesText`, `lugaresLibresText`, `SIN_LIMITE`) y no calcular porcentajes ni barras con `null`; `OccupancyBar` acepta `cupo: number | null`. Las ofertas de componentes siguen con cupo obligatorio. El formulario de edición envía `cupoMaximo: null` si queda vacío.
- **Exportar alumnos**: `alumnosExportUrl(filtro)` (solo `canExportAlumnos`: Administración y Supervisión) abre `/api/alumnos/export` con los filtros avanzados.
- **Consultas (back-office)**: propuesta y edición definen `consultas` (`DESHABILITADAS|PUBLICAS|PRIVADAS`; la edición admite `null` = igual que la propuesta; textos en `propuestas.rules.ts`, `CONSULTAS_*`). `features/consultas` (`/admin|supervisor/consultas`) es la bandeja (`ConsultasPage`, `ConsultaDrawer`, `ResponderConsultaDialog`, `ConsultaEstadoChip`); el badge de menú `'consultas'` usa `GET /consultas/pendientes/total` y `ConsultasPendientesPanel` va en los dashboards ADMIN y SUPERVISOR.
- **Consultas (alumno)**: `features/portal-alumno/ConsultasSection`, montada en `PropuestaDetalle`. El modo efectivo viene en `PropuestaDisponible.consultas`, pero la sección decide con `GET /autogestion/propuestas/:edicionId/consultas` (`consultasQueryOptions`, key `['alumno','propuestas',id,'consultas']`) y carga con su propio `useQuery`, sin romper el detalle. Con el modo deshabilitado solo aparece, en solo lectura, si el alumno tiene consultas propias. Textos en `portal-alumno.rules` (`CONSULTAS_AVISO`, `CONSULTAS_VACIO`, `mostrarConsultas`).