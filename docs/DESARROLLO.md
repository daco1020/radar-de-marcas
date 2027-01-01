# Desarrollo sin gastar créditos de Lovable

Este repo está conectado a Lovable en las dos direcciones: lo que se sube a `main` aparece en el editor
de Lovable, y lo que cambia Lovable llega aquí como commit. Editar por GitHub no gasta créditos.

## Flujo

```bash
git pull                     # traer lo último (incluidos cambios hechos en Lovable)
bun install                  # dependencias (el lockfile es bun.lock; no uses npm install)
bun run dev                  # app local en http://localhost:8080 contra la misma base de Lovable Cloud
bun run build && bun run test
git commit -am "…" && git push   # Lovable lo toma en segundos
```

- Trabaja siempre sobre `main`: es la rama que Lovable sincroniza.
- No edites `src/routeTree.gen.ts` ni `src/integrations/supabase/types.ts` a mano: se generan solos.
- `.env` solo trae la URL y la clave pública de Lovable Cloud. Los secretos (`TREG`, `WORKER_SECRET`)
  viven en Lovable → Cloud → Secrets y nunca van al repo.

## Base de datos

El esquema vigente está en `docs/esquema.sql` (ya aplicado). No va en `supabase/migrations/` para que no se
vuelva a ejecutar. Para cambiar la base sin créditos, corre el SQL en Lovable → Cloud → Database y guarda aquí el cambio.

## Piezas del servidor

| Archivo                               | Qué hace                                                                            | Secreto         |
| ------------------------------------- | ----------------------------------------------------------------------------------- | --------------- |
| `src/lib/cuentas.functions.ts`        | Busca las páginas de Meta de una marca (paso 2)                                     | `TREG`          |
| `src/routes/api/public/worker-api.ts` | Puerta del worker externo: reclamar informe, avanzar pasos, URL para subir archivos | `WORKER_SECRET` |

El worker (Python) vive fuera de este repo, en `REA Marketing/lovable/worker/`, junto al motor de informes.
Se conecta a `<url publicada>/api/public/worker-api`.

## Motor de informes (en la nube)

Los informes se generan dentro de la app, sin ningún computador encendido:

- `src/motor/` es el motor en TypeScript (copia del de Python en `informes/scripts/`):
  `datos.ts` (descargas por pasos), `calculo.ts`, `narrativa.ts`, `imagenes.ts`, `informe.ts` y `motor.ts` (orquestador).
- `src/routes/api/public/motor.ts` avanza **un informe por llamada** durante ~35 s y guarda dónde quedó
  (tabla `report_jobs`; archivos intermedios en Storage, `informes/motor/<informe>/`).
- El disparador es `pg_cron` en la base: el trabajo `motor-informes` llama a esa ruta cada 30 segundos con el
  secreto `motor_secret` del Vault (el secreto no sale de la base; la app lo valida con `motor_secret_ok()`).
- El PDF se genera en el navegador: el botón «PDF» abre el informe en modo impresión y el usuario elige
  «Guardar como PDF». Los informes viejos hechos con Python conservan su PDF.
- Desde el 29 dic 2026 la app, el blog y el informe están otra vez en español (del 9 al 29 dic estuvieron en inglés);
  el dinero sigue en dólares y las direcciones no cambiaron (`/signup`, `/credits`, `/report/…`). `src/motor/plantilla.ts` (CSS y JS del informe) se
  editan a mano en la app; `gen_plantilla.py` ya no se usa (borraría los cambios posteriores). El diseño del informe (oscuro en la web,
  claro en el PDF, mismas fuentes y verde de la landing) está en `CSS` dentro de `plantilla.ts`.
- El motor sirve para cualquier año desde 2026: las claves de cada temporada salen del periodo (`PER.Y`, el año del
  informe, y `PER.Y0`, el anterior). Los nombres con 26/25 (`ig_posts_26`, `spend_2026`…) son históricos y significan
  «este año» y «el anterior». Un informe no puede mezclar dos años (dic–ene).
- Antes de tocar el motor, guarda una referencia con `bun scripts/instantanea.ts <carpeta> <clave> <salida>`, repite
  después y compara con `diff`.
- `PARIDAD_HTML=<ruta> bun scripts/paridad.ts …` guarda el informe del motor TS para verlo en el navegador.
- Para comparar con el motor de Python: `bun scripts/paridad.ts <carpeta del informe> <clave>`.
  Para correr un informe completo en local con el CLI de treg: `bun scripts/motor_local.ts …`.

Ver qué está haciendo el motor (SQL en la base):

```sql
select status_code, left(content, 200), created from net._http_response order by created desc limit 10;
select r.brand_name, r.status, j.fase, j.intentos, j.actualizado from report_jobs j join reports r on r.id = j.report_id order by j.actualizado desc;
```

## Créditos (Bold)

- Cada informe usa **1 crédito** desde el primero (el informe gratis se quitó el 29/12/2026); sin créditos, la base
  de datos rechaza el informe (`SIN_CREDITOS`, trigger `cobrar_informe`) y la app lleva a `/credits`.
  Si un informe pagado termina en error, el crédito vuelve solo (`devolver_credito`).
- Un solo plan activo desde el 29/12/2026: suscripción mensual, USD 30 por 30 créditos
  desde el 01/01/2027 (antes USD 19)
  (`paquetes.tipo = 'mensual'`). Los paquetes sueltos quedaron inactivos. El precio también está escrito en la
  portada (`src/routes/index.tsx`), el registro (`AuthForm.tsx`), el panel (`panel.tsx`), `/credits` (`credits.tsx`),
  el blog (`BlogShell.tsx` y artículos de `src/content/blog/`): buscar "USD 30". El plan mensual no cobra solo: cada pago suma 30 créditos y extiende
  `creditos.mensual_hasta` un mes.
- Los créditos vencen en `mensual_hasta`, menos los de `creditos.sin_vencer` (`creditos_disponibles()` en la base,
  `saldoVigente()` en la app). Quien renueva después de vencer empieza de 30; quien renueva antes conserva los que le quedan.
- Aviso de renovación (`src/lib/renovacion.ts`, `AvisoRenovacion.tsx`): sale en la app desde 5 días antes hasta 7 días
  después de `mensual_hasta`, menos en `/credits`. No envía correos.
- Tablas: `paquetes` (precios en USD, editables sin tocar código), `creditos` (saldo; `ilimitado` para el equipo),
  `pagos` (órdenes de Bold). La columna `reports.uso` dice si el informe fue `credito` o `ilimitado` (`gratis` solo en informes viejos).
- Pago: `src/lib/pagos.functions.ts` crea la orden con la firma de integridad
  (SHA-256 de orden + monto + moneda + llave secreta) y la app abre el checkout de Bold. Al volver, `confirmarPago`
  consulta la venta en Bold; además el webhook `src/routes/api/public/bold-webhook.ts` verifica `x-bold-signature`
  (HMAC-SHA256 de Base64 del cuerpo). Ambos acreditan con `acreditar_pago()`, que suma una sola vez por orden.
- Recorrido de compra: registro → `/credits?motivo=bienvenida` → Bold → `/panel?pago=aprobado` (formulario de la marca).
  El webhook no puede mover el navegador: marca la orden en `pagos`, y `/credits` espera ese estado y lleva al panel.
  Si falla al sumar los créditos responde 500, para que Bold reintente. Quien inicia sesión sin haber comprado nunca
  también entra a `/credits` (`src/lib/regreso.ts`).
- Bold devuelve a la misma dirección donde se compró (`origenDeRegreso`): reamarketing.co es un proxy de lovable.app y
  la sesión no se comparte entre las dos. Si se agrega otro dominio, sumarlo a esa lista.

Para activarlo:

1. En Lovable → Cloud → Secrets: `BOLD_IDENTITY_KEY` (llave de identidad) y `BOLD_SECRET_KEY` (llave secreta).
   Para probar, usa primero las llaves de prueba de Bold (tarjeta de prueba VISA 4111111111111111).
2. En panel.bold.co → Integraciones → Webhooks: URL `https://radar-de-marcas-rea.lovable.app/api/public/bold-webhook`.
3. Cambiar precios: `update paquetes set precio_usd = 30 where id = 'mensual';` y los textos indicados arriba.
4. Dar acceso sin límite a una cuenta: `update creditos set ilimitado = true where user_id = '<id>';`

## Correo: suscriptores y campañas

- El formulario (`src/components/FormularioSuscripcion.tsx`) está en la portada, el índice del blog y cada artículo; el
  registro tiene una casilla opcional. Todos llaman al RPC `suscribir`, la única puerta pública a la tabla `suscriptores`.
- `/emails` (solo `public.admins`) muestra la lista y las campañas (`campanas_email`), que se escriben en Markdown.
- Los envíos salen por Brevo (plan gratuito) con el secreto `BREVO_API_KEY`. Sin esa llave se captan correos y se escriben
  campañas, pero no se envía. `src/lib/brevo.ts` es el cliente y `src/lib/emails.functions.ts`, las funciones del servidor.
- La base manda: antes de cada envío se pasan a Brevo los cambios (`en_brevo` vacío = pendiente) y se traen las bajas.
- Una campaña en estado `enviando` es un envío que Brevo no confirmó: hay que mirarlo en Brevo antes de repetirlo.
- Las cuentas creadas antes del 31 dic 2026 no autorizaron correos comerciales: no importarlas a la lista.
