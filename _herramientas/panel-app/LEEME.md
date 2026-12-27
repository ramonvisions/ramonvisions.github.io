# Panel ramonvisions: código de la app

`main.js` (Git, motor de Python, vista previa y publicación), `preload.js` y `ui/` (pantallas). Lo que cambia páginas está en `../panel.py`.

Para montar el instalador (en Linux o Windows, con Node):
1. Copiar esta carpeta fuera del repositorio. En `ui/`: `space-grotesk-latin-wght-normal.woff2` e `inter-latin-wght-normal.woff2` de `/fonts/`, y `/assets/logo-blanco-720.webp` como `logo.webp`. En la raíz, `favicon-192.png`.
2. `rec/python`: python-build-standalone 3.12 para Windows x64 (install_only_stripped) con la rueda `win_amd64` de Pillow en `Lib/site-packages`; se pueden quitar tcl, include, libs, test, idlelib, tkinter y pip.
3. `rec/git`: MinGit para Windows de 64 bits (lleva Git Credential Manager, que abre el inicio de sesión de GitHub en el navegador).
4. `npm i`, `node empaqueta.mjs` y `makensis instalador.nsi`. Al subir la versión, cambiarla en `package.json` e `instalador.nsi`.

Pruebas sin tocar la web de verdad: `PANEL_REMOTO=file:///…/copia.git PANEL_DATOS=/tmp/datos PANEL_RECURSOS=… npx electron .`
