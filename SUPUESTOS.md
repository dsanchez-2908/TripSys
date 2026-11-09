# SUPUESTOS — TipSys Etapa 1

Ambigüedades resueltas con el supuesto más simple y razonable (sección 2 del pedido). Si alguno no es el correcto, se cambia en un solo lugar (se indica dónde).

## Stack y arquitectura
- **No .NET**: el cliente pidió replicar el stack de aditus-procurement: NestJS + Knex + React/MUI, con MySQL.
- **Autenticación**: usuarios y hash PBKDF2-HMAC-SHA256 (600 000 iteraciones, salt por usuario) en BD; sesión por JWT en cookie `HttpOnly; SameSite=Strict` (la API también acepta `Authorization: Bearer`). Sin Keycloak.
- Un usuario tiene **un solo rol**. El rol, el estado activo y la obligación de cambiar clave se leen de la BD en cada pedido (una baja rige de inmediato).
- Nombres de código en español de dominio (alumnos, propuestas, ediciones…) alineados con la nomenclatura de la BD; los términos técnicos genéricos en inglés. UI, mensajes, comentarios y commits en español.
- La base de datos **se llama `tipsys`**; los e2e usan `tipsys_test` (se recrea en cada corrida).
- Los estados de flujo (inscripción, pago, edición, factura) están en el código y se validan con `CHECK` en BD; lo configurable (tipos, duraciones, medios de pago, becas, estados de asistencia, condiciones fiscales) está en tablas de catálogo editables.

## Roles y permisos (sección 15)
- **Supervisor**: lectura amplia (alumnos, profesores, propuestas, ediciones, inscripciones, pagos, facturas, asistencia) y reportes/dashboard; no gestiona usuarios ni valida pagos.
- **Administración/Cobranzas** = roles **Administrador** y **Contaduría**: ambos validan pagos y gestionan facturas. Solo el Administrador da de alta alumnos/profesores/usuarios y configura propuestas.
- **Contaduría** ve alumnos, ediciones e inscripciones en solo lectura (los necesita para cobrar).
- 404 (no 403) cuando un usuario no puede ver el recurso (p. ej. un profesor sobre una clase ajena); 403 cuando lo ve pero no tiene permiso.

## Usuarios y claves (sección 6)
- La política de clave (longitud 10, mayúscula, número y carácter especial) es **parametrizable** (`TD_PARAMETROS`, grupo SEGURIDAD) y se aplica en alta (incluida la clave provisoria), cambio y auto-registro: un único validador.
- Tras `clave.intentosMaximos` (5) intentos fallidos el usuario se bloquea `clave.minutosBloqueo` (15) minutos.
- Con clave provisoria el usuario solo puede cambiar la clave y ver `/me` hasta que la cambia.
- "Olvidé mi clave" no está en el alcance: la clave se restablece desde Administración.
- Usuarios iniciales (seed): `admin`, `supervisor`, `contaduria`, `profesor` (+ `profesor2` de la demo), `alumno`; clave provisoria tomada de `SEED_PROVISIONAL_PASSWORD` (no está en el código).

## Alumnos (sección 8)
- Estado Activo/Inactivo derivado (`VW_ALUMNOS_ESTADO`): **Activo** con alguna inscripción en `PENDIENTE_PAGO` (reserva vigente) o `CONFIRMADA`; Inactivo en cualquier otro caso (lista de espera, finalizada, cancelada…).
- El **auto-registro** crea usuario (rol Alumno, sin cambio de clave forzado porque la eligió él) y legajo básico (nombre, apellido, DNI, email) en estado Inactivo, sin inscripciones.
- El alumno **no cambia** nombre, apellido ni documento (los fija Administración). Foto de perfil opcional (JPG/PNG).
- Para inscribirse por autogestión debe tener el **perfil académico y laboral completo** (se carga una vez y se reutiliza).
- Las novedades las carga el Administrador; el Supervisor las lee.

## Propuestas, ediciones e inscripciones (sección 9)
- Una edición **no puede abrirse** sin arancel definido (que puede ser "Gratuita"): no se asume que todas tengan matrícula.
- El arancel de la **edición prevalece** sobre el de la propuesta. Becas: porcentaje o monto fijo, asignadas por Administración al inscribir; una beca total deja la inscripción sin pagos (se confirma directo).
- Plan de pagos: matrícula y/o arancel único vencen el día de la inscripción; las cuotas mensuales vencen el día configurado (por defecto 10) desde el mes de inicio de la edición.
- **Inscripción flexible**: el alumno se inscribe a la edición de la especialización (una sola inscripción y un solo arancel) y elige cursos (componentes ofrecidos en esa edición) con **cupo y lista de espera propios**. Se pueden elegir con la inscripción en `PENDIENTE_PAGO` o `CONFIRMADA`. El resultado del componente (aprobado/incompleto) lo carga el Administrador.
- **Cupo**: ocupan lugar las inscripciones `PENDIENTE_PAGO` (reserva) y `CONFIRMADA`. La reserva vence a los `cupo.reservaDias` (3, `0` = sin vencimiento) si no hay pago; un pago pendiente de validación impide el vencimiento. Al liberarse un lugar (cancelación, reserva vencida, abandono, aumento de cupo) se promueve al primero de la lista de espera por orden de llegada. Quien llega con gente esperando entra a la cola aunque haya un lugar libre. La atomicidad la garantizan `SP_ASIGNAR_LUGAR` y compañía (`SELECT … FOR UPDATE` sobre la edición).
- Una inscripción viva (`PENDIENTE_PAGO`/`CONFIRMADA`/`LISTA_ESPERA`) por alumno y edición.
- Cancelar una edición cancela sus inscripciones vigentes. El alumno no cancela por sí mismo (lo hace Administración).
- Un cierre **Finalizada** o **Incompleta** solo aplica a inscripciones confirmadas (alimenta la trayectoria: pestaña d del legajo).

## Pagos y facturación (sección 11)
- Una inscripción con arancel **solo se confirma cuando su primera partida del plan está paga** (pago aprobado); sin arancel se confirma directo.
- Cada pago corresponde a **una cuota** (si no se indica, la primera pendiente). No hay pagos parciales ni un pago que cubra varias cuotas.
- Efectivo y tarjeta (medios "solo manual") los registra Administración/Contaduría y **quedan aprobados en el acto** (se cobró en persona). Un alumno no los informa por el portal.
- El alumno solo puede informar un pago por cuota mientras haya otro pendiente de validación. La fecha de pago no puede ser futura. Tipos de archivo y tamaño máximo parametrizables (`archivos.*`, por defecto PDF/JPG/PNG de hasta 10 MB), guardados fuera del webroot.
- Un pago se valida **una sola vez**; dos validaciones simultáneas: una prospera y la otra recibe 409.
- Email de aviso: destinatarios = `email.destinatariosPagos` o, si está vacío, todos los usuarios activos Administrador/Contaduría con email. Lleva datos del pago, comprobante adjunto y un enlace `/pagos/<id>/validar` que **exige sesión**; el enlace no aprueba nada. Si SMTP no está configurado, el mensaje queda en el log y en `TD_EMAILS`; un fallo de envío no impide registrar el pago. Solo se notifica al alumno en el **rechazo** (con motivo).
- **Tolerancia**: una cuota impaga pasa de "al día" a "en gracia" al vencer y a "vencida" tras `pago.toleranciaDias` (5) días; con alguna cuota vencida la cursada se **deshabilita** (`snCursadaHabilitada = 0`, sin cursada no hay asistencia) y se rehabilita al aprobarse el pago. El barrido corre cada 10 minutos y en cada operación relacionada (`POST /api/inscripciones/barrido` lo dispara a mano).
- Facturación: se registra la solicitud (tipo de comprobante, razón social, CUIT/CUIL con dígito verificador o DNI, condición fiscal, domicilio, email) y queda **Pendiente** hasta que Administración/Contaduría la marca **Gestionada**. No se emite factura electrónica.

## Asistencia (sección 10)
- Cada propuesta indica si requiere asistencia. Estados iniciales: Presente, Ausente, Ausente con justificación (no cuenta falta) y Tarde (no cuenta falta); si cuenta o no falta es un atributo del catálogo.
- Se toma asistencia el día de la clase o después, solo de los alumnos de la edición con inscripción confirmada y cursada habilitada (en clases de un componente, solo quienes lo eligieron). Se puede corregir.
- El profesor ve únicamente las ediciones donde dicta alguna clase y opera solo sobre sus clases; Administración opera sobre todas.
- El porcentaje de asistencia = (clases dictadas − faltas) / clases dictadas.
- Etapa 2: solo existe el catálogo vacío `TD_TIPOS_EVENTO_PARTICIPACION` y la columna opcional `TD_ASISTENCIAS.cdTipoEvento`; no hay clases virtuales ni seguimiento automático.

## Técnico
- Fechas `dd/MM/yyyy` en la UI; en BD `DATE` para fechas de negocio y `DATETIME` en UTC para momentos; "hoy" se calcula en `America/Argentina/Buenos_Aires`.
- Moneda: pesos argentinos (`DECIMAL(12,2)`).
- Los datos demo (4 propuestas, una de cada tipo, con ediciones abiertas relativas a la fecha de ejecución) se cargan con `pnpm db:apply` (se omiten con `--sin-demo`).
