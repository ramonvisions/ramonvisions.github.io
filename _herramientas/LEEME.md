# Herramientas de la web

Estas carpetas que empiezan por `_` no se publican.

- `_partials/cabecera.html` y `_partials/pie.html`: cabecera y pie comunes. Se editan aquí, nunca en cada página.
- `python3 _herramientas/imagenes.py`: crea las versiones WebP de las fotos nuevas de `img/` (necesita Pillow).
  Si sustituyes una foto manteniendo el nombre, borra antes sus copias en `img/w/`.
- `python3 _herramientas/build.py`: aplica cabecera y pie, carga los JS de cada página, pone versión a CSS/JS
  y añade `srcset` a las fotos nuevas. Ejecutarlo siempre antes de publicar.
- `python3 _herramientas/unir_css.py`: se usó una vez para unir style.css + efectos.css en `assets/site.css`.
  Ahora los estilos se editan directamente en `assets/site.css`.

JS: `efectos.js` (todas las páginas), `portada.js` (inicio), `galeria.js` (galerías), `app.js`, `sobre-mi.js`.
