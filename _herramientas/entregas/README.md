# Entregas de ramonvisions

Subes las fotos, compartes el enlace y a los días que elijas caduca y se borran solas.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/ramonvisions/ramonvisions.github.io/tree/main/_herramientas/entregas)

## Ponerlo en marcha

1. Crea una cuenta en Cloudflare y activa el almacén: Storage & databases > R2 > Overview.
2. Pulsa el botón de arriba, conecta GitHub, escribe la contraseña con la que entrarás (`ADMIN_PASSWORD`) y despliega.

Para cambiar la contraseña: el Worker `entregas` > Settings > Variables and Secrets. Al cambiarla se cierran todas las sesiones.

## Cómo funciona

- `src/index.js`: el servidor. `src/paginas.js`: el HTML. `public/`: estilos, interfaz y marca.
- Las fotos se suben dentro de un único ZIP sin comprimir, en trozos de 16 MB que se reintentan solos. Las fotos sueltas se leen de dentro de ese ZIP, así que cada una se guarda una sola vez y sin perder calidad.
- El enlace se cierra en el momento exacto en que caduca. Las fotos se borran del almacén en la limpieza de cada hora.
- `TOPE_GB` (en `wrangler.jsonc`) impide subir más de lo que entra gratis en Cloudflare.

## Probarlo en local

    npm install
    cp .dev.vars.example .dev.vars   # y pon una contraseña
    npm run dev
    npm test
