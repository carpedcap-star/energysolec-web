# Lanzamiento a producción y dominio oficial

Estado: la versión de la rama `tarifas/modulo-v2` se fusionó en `main`, y Vercel la publica como producción
(`https://energysolec-web.vercel.app`). Este documento cubre lo que requiere acceso manual: el dominio en Vercel,
los DNS en Squarespace y la configuración de Supabase.

## Punto de restauración

- Rama `respaldo/antes-del-lanzamiento` = `main` anterior al lanzamiento (commit `512781d`).
- La vía más rápida para restaurar es Vercel → proyecto `energysolec-web` → **Deployments** → el despliegue de
  producción anterior → **⋯ → Instant Rollback**. El cambio tarda segundos y no toca la base de datos.
- Para restaurar el código, abre un PR de `respaldo/antes-del-lanzamiento` hacia `main`.
- La base de datos no cambió en el lanzamiento: no hubo migraciones nuevas.

## 1. Vercel: agregar los dominios

1. Ve a Vercel → proyecto `energysolec-web` → **Settings → Domains → Add Domain**.
2. Agrega `www.energysolec.com` y asígnalo a **Production**. Será el dominio principal.
3. Agrega `energysolec.com`.
   - Elige **Redirect to `www.energysolec.com`**, con código **308 (permanente)**.
4. Vercel mostrará para cada dominio el registro DNS que espera, con el estado «Invalid Configuration» hasta que cambies los DNS.
   - **Copia exactamente esos valores**: suelen ser un registro **A** para `energysolec.com` y un **CNAME** para `www`.
   - Si Vercel no muestra valores propios del proyecto, los genéricos son A `76.76.21.21` y CNAME `cname.vercel-dns.com`.
5. Revisa **Settings → Environment Variables (Production)**:
   - `NEXT_PUBLIC_SITE_URL` debe ser `https://www.energysolec.com`, o no existir: el código usa ese valor por defecto.
   - Si la cambias, vuelve a desplegar desde **Deployments → ⋯ → Redeploy**.
   - Este valor arma los enlaces de los correos, el sitemap y los datos para buscadores.

## 2. Squarespace: DNS sin tocar el correo

Entra en Squarespace → **Domains** → `energysolec.com` → **DNS** → **DNS Settings**.

**Antes de cambiar nada, toma una captura de pantalla de todos los registros.** Es tu respaldo.

### No toques

Ninguno de estos registros se edita ni se borra:

- Todos los **MX**: correo entrante.
- Los **TXT** de **SPF** (`v=spf1 …`), **DMARC** (`_dmarc`) y verificaciones de Google, Microsoft u otros servicios.
- Los registros **DKIM**: TXT o CNAME con `._domainkey` en el nombre, por ejemplo `google._domainkey`, `selector1._domainkey` o `resend._domainkey`.
- Los **CNAME** de correo, como `autodiscover`, `mail` o `webmail`.
- Los registros de **Resend**, si existen, como `send` o `resend._domainkey`.
- Cualquier otro registro que no esté en la lista de la sección «Cambia solo esto».

### Cambia solo esto (el sitio web)

1. En la sección **Squarespace Defaults** hay hasta cuatro registros **A** para `@`, con IP `198.185.159.144`, `198.185.159.145`, `198.49.23.144` y `198.49.23.145`.
   - Hay también un **CNAME `www` → `ext-sq.squarespace.com`** y, a veces, un registro **HTTPS** para `@`.
   - **Elimina ese grupo completo**: es el que apunta al sitio actual de Squarespace.
2. En **Custom Records**, agrega:

   | Host | Tipo | Valor |
   |---|---|---|
   | `@` | A | el valor que muestra Vercel para `energysolec.com` |
   | `www` | CNAME | el valor que muestra Vercel para `www.energysolec.com` |

3. Si existe un registro **CAA**, debe permitir `letsencrypt.org`, la autoridad que usa Vercel. Si no hay CAA, no agregues ninguno.
4. Guarda los cambios.
5. Si Squarespace avisa que el dominio está conectado a un sitio de Squarespace, acepta: el sitio dejará de estar en ese dominio.
   - El correo no depende del sitio.
   - Si después cancelas la suscripción del sitio, **no canceles el dominio** ni el correo.

La propagación suele tardar de minutos a unas horas.

## 3. Supabase: URL del sitio

En Supabase → proyecto de producción → **Authentication → URL Configuration**:

- **Site URL:** `https://www.energysolec.com`
- **Redirect URLs:** agrega `https://www.energysolec.com/**`. Conserva las que ya existan.

## 4. Servicios externos con dominio

- **Turnstile** (Cloudflare), si se activa más adelante: agrega `energysolec.com` y `www.energysolec.com` a los hostnames del widget.
- **Resend:** si el dominio de envío ya está verificado, no cambia nada. Sus registros se conservan con la regla de la sección 2.

## 5. Verificación (después de la propagación)

- `https://www.energysolec.com` debe cargar el sitio nuevo con candado: certificado válido emitido por Let's Encrypt a través de Vercel.
- `https://energysolec.com` y `http://energysolec.com` deben redirigir con **308** a `https://www.energysolec.com`.
- En Vercel → Domains, los dos dominios deben aparecer con **Valid Configuration**.
- Envía un correo de prueba hacia y desde la cuenta corporativa: debe entrar y salir sin cambios.
- Haz un recorrido real:
  1. Calculadora.
  2. Desbloqueo del estudio con tu correo.
  3. Descarga del PDF.
  4. Lead visible en `/admin/leads`.
  5. Botón de WhatsApp.
  6. Pedido de prueba en la tienda, si hay productos publicados.
  7. Marca como «Perdido» o archiva los registros de prueba.

## Flujo de trabajo desde el lanzamiento

- `main` es la versión pública y estable. Cada push a `main` despliega producción.
- El trabajo nuevo va en ramas (`mejora/…`, `correccion/…`). Cada rama genera su propio Preview en Vercel.
- La revisión y aprobación se hace sobre el Preview. Se fusiona a `main` solo lo aprobado, mediante un PR con CI en verde.
- Ojo: **Preview y producción comparten la misma base de Supabase.** Lo que se cree o se publique desde el panel de un Preview queda en producción.
- Los cambios de esquema se aplican con el procedimiento de `supabase/produccion/LEEME.md`.
