# Herramientas de la web

Estas carpetas que empiezan por `_` no se publican.

- `_partials/cabecera.html` y `_partials/pie.html`: cabecera y pie comunes. Se editan aquí, nunca en cada página.
- `python3 _herramientas/imagenes.py`: crea las versiones WebP (400, 640, 800, 1280, 1920 px) de las fotos nuevas de `img/` (necesita Pillow). Convierte a sRGB las fotos en Adobe RGB.
  Si sustituyes una foto manteniendo el nombre, borra antes sus copias en `img/w/`.
- `python3 _herramientas/build.py`: aplica cabecera y pie, carga los JS de cada página, mete `sobre-mi.css` dentro de su página,
  pone versión a CSS/JS, mantiene los `srcset` al día y pone `loading="lazy"` a todas las fotos menos la principal
  (la que lleva `fetchpriority="high"`). Ejecutarlo siempre antes de publicar.
- `python3 _herramientas/unir_css.py`: se usó una vez para unir style.css + efectos.css en `assets/site.css`.
  Ahora los estilos se editan directamente en `assets/site.css`.

JS: `efectos.js` (todas las páginas), `portada.js` (inicio), `galeria.js` (galerías), `app.js`, `sobre-mi.js`.

Rendimiento:
- En cada página solo una foto lleva `fetchpriority="high"`: la más grande que se ve al abrir en móvil.
- Las fuentes de `fonts/*-latin-*` están recortadas a los caracteres del español (U+0020-007E, U+00A0-00FF, comillas, rayas, flechas, €).
  Si un texto usa un símbolo raro, se verá con la fuente del sistema.
- Shaders y mosaico se inician después de la carga (`RV.tras` en efectos.js).
- Los `!important` que quedan en `site.css` son necesarios: vencen estilos que pone el JS o aplican el modo de movimiento reducido
  (comprobado quitándolos uno a uno en todas las páginas).

Portada: el retrato es un recorte con transparencia (`img/w/*-corte-*.webp`, hecho a mano aparte: `imagenes.py` no lo genera).
El texto partido está en `index.html` (`.tajo`); `--n` es el orden de salida de cada letra y `--fd`/`--fm` el tamaño en ordenador/móvil.

El apartado «Mi equipo» se llama «Mi cámara» desde el 30-12-2026 (menú, pie, página y Sobre mí), porque se podía leer como «mi club». La dirección sigue siendo `/mi-equipo`: no cambiarla. El software está solo ahí; en Sobre mí se quitó por repetido.

Mi cámara (`/mi-equipo`, fichas en 3D, 30-12-2026):
- Tres fichas (`.tri__c`) con la cámara y los dos objetivos flotando; se giran con el ratón, el dedo o las flechas. Los textos se editan en `mi-equipo/index.html`.
- Código: `_herramientas/equipo-3d/piezas-3d.js` (pose, tamaño y luces de cada pieza en `PIEZAS`) → `bash _herramientas/equipo-3d/construir.sh` → `assets/piezas-3d.js`. Estilos en `assets/piezas-3d.css`. Lo arranca `assets/mi-equipo.js`.
- Mientras carga, sin WebGL 2 o con ahorro de datos se ven `img/3d/pieza-*.webp`, en la misma pose. Si cambian la pose, las luces o el modelo: `python3 _herramientas/equipo-3d/fichas.py` y `build.py`.
- La trasera del modelo es lisa: la pantalla y los botones se añaden en `trasera()`. La foto de la pantalla es `img/3d/pantalla.webp` (3:2).
- **Volver a la escena 3D guiada por el scroll**: es la versión del commit `3974892`. `git checkout 3974892 -- mi-equipo/index.html assets/mi-equipo.css assets/mi-equipo.js` y `build.py`. Sus archivos siguen en el repositorio (`assets/equipo-3d.js`, `assets/equipo-3d.css`, `_herramientas/equipo-3d/equipo-3d.js`, `camera-experience.js`, `cartel.py` e `img/3d/a6700-*`); si Ramón se queda con las fichas, se pueden borrar.

Visor de fotos (galerías):
- `assets/galeria.js` y `assets/visor.css` (`build.py` mete el CSS solo en las galerías).
- Lugar, equipo y programa de cada álbum: `_herramientas/visor/fichas.json`. Quita un dato y su línea no sale; un álbum que no esté ahí se ve sin fichas.
- Parámetros de cada foto: `build.py` los lee de los metadatos del archivo (necesita Pillow) o del `<figcaption>`, y los deja en `data-p`. Sin datos, la ficha no aparece.
- Mapas: `assets/mapas.json`, creado con `_herramientas/visor/mapas.mjs` (calles de OpenStreetMap en `calles.json`, concejos del IGN). Hay que mantener el crédito «© OpenStreetMap, IGN».

Contacto:
- `assets/contacto.css` y `assets/contacto.js`. Cada opción de «¿Qué necesitas?» lleva en `contacto/index.html` su foto (`data-foto`, nombre en `img/w/`)
  y su texto de ayuda (`data-ayuda`). La palabra enorme es el `<span data-p>` que indica `data-palabra`; `--k` es su ancho en letras (más alto = más pequeña).

Trabajos (`/works/`), desde el 30-12-2026:
- Fichas agrupadas por tipo (Fotografía, Diseño gráfico, Audiovisual). Apagadas en gris; al pasar el ratón se encienden, se inclinan y el fondo toma su color. En táctil, siempre a color.
- `assets/fichas.css` y `assets/fichas.js` (también las categorías; `build.py` los pone solo donde hacen falta). Cada proyecto es un `<article class="tr__p">` dentro del `.wk__c` de su tipo. La foto de la ficha es la `.a`. `data-g`: 0 deportiva, 1 eventos, 2 estudio, 3 diseño gráfico, 4 audiovisual.
- Añadir un proyecto es poner su `<article>`: las filas se reparten solas (CSS) y nunca queda un hueco. Lo hace el Panel.
- El número de fotos (`data-cuenta`) lo pone `build.py` contando las del álbum.
- El `<article>` conserva la palabra enorme (`.tr__w`) y las fotos `.b` y `.c`, ocultas: eran de la versión anterior (un proyecto por pantalla, al desplazarse) y las usa el Panel para las categorías.
  Para volver a ella: `works/index.html`, `assets/trabajos.css` y `assets/trabajos.js` de la versión `a33aa8b` (y quitar `fichas.js` de esa página), con los proyectos que haya nuevos.

Sobre mí:
- Arriba, tres fotos de Ramón (`.ft`: `ramon-calle`, `ramon-visor` y `ramon-rodaje`): una abierta y dos en franja. Se turnan solas; se abre la que se señala, y al tocar una o deslizar se queda fija. `--k` es la parte de la foto que se ve en la franja (para que salga la cara).

Mi cámara (resto de la página):
- `assets/mi-equipo.css` y `assets/mi-equipo.js`: portada y Software (`.sof`): una ficha por programa en `mi-equipo/index.html`, con un dibujo propio en SVG de para qué lo usa (no los logos de las marcas).
- El 30-12-2026 Ramón pidió quitar el anillo de focales («De 18 a 200 mm»), que estaba en ese sitio. Para recuperarlo: `mi-equipo/index.html`, `assets/mi-equipo.css` y `assets/mi-equipo.js` en el commit `5e70114`.

Estilo común (portada, categorías, álbumes, Herida Férrea, legales y 404):
- `assets/escena.css` y `assets/escena.js`: palabra enorme, fondo que toma el color de la foto, abanicos, mosaico y bloque verde de cierre.
  `assets/paginas.css`: detalles de Herida Férrea, legales, 404 y Estelas. `assets/portada.css`: la portada (la animación de la foto y la firma sigue en `site.css` y `efectos.js`).
- La palabra enorme lleva `--k` = su ancho en letras (más alto = más pequeña).
- Álbum: basta con añadir su `<figure>` dentro de `.masonry`. `build.py` reparte el mosaico (`g1`, `g2`, `g3` = foto grande), pone el número junto a la palabra
  y actualiza los contadores de Trabajos, las categorías y la portada. `--ar` en `<main>` es la proporción de las fotos.
- Categoría: cada álbum es un `<a class="ca__m">` y se ve como una ficha, igual que en Trabajos (`fichas.css`). Lleva de 1 a 3 fotos (se ve la `.a`) y su palabra, `<p class="ca__w" data-w="N">`, que ya no se enseña ahí: las usan la tira de la portada y el Panel.
- Los botones «Escríbeme» abren Contacto con la opción ya marcada: `/contacto#foto-deportiva` (el nombre de la opción en minúsculas, sin tildes y con guiones).
- `surco/privacidad/index.html` es la política de privacidad de la app Surco. Es independiente, como Redes: lleva dentro su CSS y sus fuentes, y `build.py` no la toca. No está enlazada desde el resto de la web ni sale en Google (`noindex`): solo se llega con la dirección. Google Play y la app enlazan a esa dirección: no cambiarla.
- `redes/index.html` es independiente: lleva su propio CSS y `build.py` no la toca. Es la página de enlaces de la bio de Instagram (no la indexa Google y no lleva Analytics).
  Solo el logo y cinco botones. El efecto es el ojo del logo: se abre en grande, pasa a su sitio, parpadea, mira alrededor y sigue al dedo o al ratón. El logo va en dos imágenes sin el ojo (`assets/logo-ramon.webp` y `assets/logo-visi-ns.webp`) y el ojo está dibujado en SVG dentro de la página. Por el fondo se mueven despacio dos manchas suaves del color de acento (`.ac`). Con «reducir movimiento» todo se queda quieto.

Servicios y presupuestos (`/presupuestos/`, 1-1-2027):
- Independiente, como Redes: `build.py` no la toca, no está enlazada desde ninguna página, no sale en el sitemap y lleva `noindex`. No añadirla a `robots.txt`: ahí quedaría anunciada.
- **Precios, servicios, packs, extras y condiciones: solo en `presupuestos/tarifas.js`.** Las fichas, la calculadora y la hoja del cliente salen de ahí. Las instrucciones están al principio del archivo.
- Si `tarifas.js` queda mal escrito, la página dice la línea. También avisa de packs más caros que por separado, extras que no existen y `id` repetidos.
- La cantidad coge sola el pack que mejor sale (`coste()` en `presupuestos.js`). Orden del cálculo: trabajo y extras, urgencia, descuento por meses, desplazamiento, cliente habitual, IVA.
- El presupuesto en curso se guarda en el navegador (`localStorage`, clave `rv-presupuesto`): no sale del dispositivo. Sin Analytics.
- «Enviar a Ramón» abre su WhatsApp con el presupuesto escrito (número en `general.whatsapp` de `tarifas.js`; si se borra, el botón no sale). «Compartir» deja elegir a quién mandarlo: en el móvil abre el menú de compartir y en el ordenador, WhatsApp.
- Si se cambia `presupuestos.css` o `presupuestos.js`, subir el número de `?v=` en `presupuestos/index.html`. Con `tarifas.js` no hace falta.
- Es un archivo público, como toda la web: nada de costes ni márgenes ahí.

Aspecto general:
- La web es siempre oscura (`--bg:#08090b` en `site.css`), también con el dispositivo en modo claro.
- El menú de móvil sale también con el móvil tumbado. Las reglas de «móvil tumbado» están en `trabajos.css`, `sobre-mi.css` y `contacto.css`.
- Los objetos 3D están en `img/3d/` y se generan con `_herramientas/3d/`. La mano de Contacto y de Redes son tres capas: manga, mano y puño.

Rendimiento (importante para el móvil):
- Nada de `filter:blur` ni `backdrop-filter` sobre fondos: los fondos de color son `img/amb/<foto>.webp`, ya desenfocados (`ambientes.py`, lo lanza `build.py`).
- En el scroll solo se cambian `transform` y `opacity`, y las posiciones se miden una vez (`mide()` en `efectos.js`), no en cada fotograma.
- 3D de Mi equipo: `models/*-v2.glb`, aligerados con `_herramientas/3d/aligerar-glb.mjs` (un 60 % menos de triángulos, sin diferencia a la vista). El giro de la cámara es la función `gira` de `equipo-3d.js`.
- La mano: malla de `@webxr-input-profiles/assets` (licencia MIT) con postura, piel y manga propias. Ver `_herramientas/3d/`.

## Palabras grandes sobre las fotos

- La foto solo tapa el borde de abajo de las letras (.07em). Si la palabra lleva g, j, p, q o y, añade la clase `ba`: la foto empieza donde acaban sus colas.
- Nombres de dos palabras (Rayo Majadahonda, Herida Férrea): clase `w2`, con un `<span>` por palabra; `--k` es el ancho en una línea y `--k2` el de la palabra más larga (en `em`).
- Ninguna palabra debe llegar a la barra superior (ni a «Volver», que solo está en categorías, álbumes y legales): los topes de tamaño están en `escena.css`, `trabajos.css` y `contacto.css`.

## Barra superior

- En ordenador y tableta, enlaces en una fila (`site.css`, al final). Se va al bajar y vuelve al subir (`app.js`: clases `hd-fx`, `hd-on` en `<html>`).
- En móvil, menú a pantalla completa con el botón de dos rayas.

## Lista de comprobación de la web (23-12-2026)
- **Google Analytics 4**: escribe el ID en `_partials/analitica.json` (`{"ga4": "G-XXXXXXXXXX"}`) y lanza `build.py`. Aparecen solos el aviso de cookies (`assets/consentimiento.js`, «Rechazar» y «Aceptar» iguales, nada de Google antes de aceptar) y los textos de Privacidad y Cookies. Mide `generate_lead` (formulario enviado) y `contact` (WhatsApp, correo, Instagram). Con el ID vacío no se carga nada.
- **Imágenes para compartir**: `python3 _herramientas/og.py [página]` crea `assets/og/*.jpg`; `build.py` las pone en cada página.
- **Sitemap**: lo escribe `build.py`; la fecha de cada página cambia solo si cambia su contenido.
- **Formulario** (`assets/app.js`): errores en español junto a cada campo, trampa para robots, 3 segundos mínimo, 3 mensajes cada 10 minutos y 3 enlaces como mucho.
- **Retrato de la portada**: en AVIF (`img/w/…-corte-*.avif`), con el WebP de reserva.

## 24-12-2026
- **Mi equipo**: la cámara se ve al momento como imagen (`img/3d/a6700-*.webp`, se dibuja con `equipo-3d/cartel.py`) y se funde con el 3D cuando llega el modelo. Si cambia la vista inicial o el modelo, vuelve a lanzar `cartel.py` y copia los porcentajes en `assets/equipo-3d.css`. Modelo de móvil: `equipo-3d/movil.mjs`. La fuente `equipo-3d/equipo-3d.js` vuelve a ser la misma que la publicada: cambia siempre la fuente y lanza `construir.sh`.
- **Siguiente álbum**: orden, nombres y fotos en `SIGUE` (`build.py`).
- **Visor**: abre una entrada en el historial, así «atrás» cierra la foto.
- **Aviso de cookies**: sale al bajar o a los 6 segundos.
- El lima queda para lo que se pulsa y para etiquetas de texto; nada de pastillas lima que no sean botones.
- **Visor sin descarga**: quitado el botón de descargar fotos (24-12-2026), porque el permiso de quienes salen es solo verbal. Condiciones y Cookies ya no hablan de descargar fotos.

- Portada, texto de presentación y Estelas en Flor: van dentro de `.pu`, con la malla de puntos detrás (`.pu__d`, estilos en `portada.css`). La reacción al ratón y al dedo está en `efectos.js`; en táctil el lienzo es solo un cuadrado alrededor del dedo.
- Regla del lateral (`assets/regla.css` y `assets/regla.js`): sale sola en las páginas que tengan secciones con `data-rg="Nombre"` (portada y Sobre mí), solo en ordenador y con 1280 px o más de ancho; ahí sustituye a la línea de avance de arriba. La regla entera es la página: cada nombre tiene su sitio; los que faltan esperan apilados abajo y suben letra a letra al acercarse su parte. Las cifras (18-135, como el objetivo) son solo fondo y se esconden donde hay un nombre. «Inicio» y «Contacto» se añaden solos.
- Desplazamiento suave: `rvIr(destino)` en `efectos.js` (lo usan «Volver arriba» y la regla) y, con ratón, la rueda convertida en movimiento continuo. Con «reducir movimiento», nada de esto.

Google Search Console:
- La etiqueta `google-site-verification` de `index.html` demuestra a Google que la web es de Ramón. No quitarla: se perdería el acceso a Search Console.

Icono de la web (círculo negro con el ojo verde):
- `favicon-192.png` y `favicon.ico` son los que enlazan las páginas; `assets/apple-touch-icon.png` es el del móvil. Google no admite iconos SVG en sus resultados:
  no volver a enlazar solo `favicon.svg`. Tampoco cambiarles el nombre a menudo: Google tarda días o semanas en actualizarlos.

## 27-12-2026
- `assets/marca.js` (todas las páginas con pie): el logo vivo del pie (`data-logo`) y el mapa de Asturias (`data-mapa`, en la portada y en Contacto). Se montan al acercarse; estilos `.mk-*` en `site.css`. Los trazados del logo se regeneran con `_herramientas/marca.py logo.json` y se pegan en `D`. Junto a cada mapa va «© IGN».
- Pie: `build.py` quita «Vamos a trabajar» en las páginas que ya acaban con la ficha verde (`.es-ci`) y en Contacto. En el móvil el pie no repite el menú.
- Redes (Instagram, TikTok, YouTube): están en `_partials/pie.html`, `_partials/cabecera.html` (menú del móvil) y en la lista de «Mis redes» de `efectos.js`. `/redes` lleva las suyas aparte.
- Estelas en Flor: barrido con WebGL en `portada.js`. Solo dibuja mientras hay movimiento; sin WebGL queda la foto quieta.
- `sizes` en el móvil: se pide 2/3 del ancho real (62vw para una foto a todo el ancho) para que en pantallas 3x no se descarguen fotos del doble de peso.
- Aviso de cookies: en las escenas fijas (Trabajos y Mi equipo en el móvil) espera a que termine la escena, porque tapaba «Ver álbum» y el selector. Al comprobar páginas, no ocultar `.ck`: es lo que ve un visitante nuevo.
- Trabajos: la primera pantalla es el índice (`.tr__in`, cinco nombres a cada lado; el número lo pone `build.py` desde el álbum). «Ver álbum» (`.tr__b`) va a caballo de la foto. Los tipos (`.tr__na`) son los cinco de la portada y van en el orden de `data-g` (0 a 4). Se pasa de proyecto bajando, con las flechas de la pantalla (`.tr__fl`) o con las del teclado. Al añadir un proyecto: su `<article>`, su línea en el índice y `--N`.
- El cartel de Vornix está en Pósters. `/diseno-grafico/conciertos/` se queda solo para redirigir allí (no borrarla: puede haber enlaces antiguos).

### Fútbol: una ficha por partido

Trabajos → `/fotografia-deportiva/futbol/` (las fichas) → la página de cada partido con sus fotos. Los datos están en `_herramientas/partidos.json`; `build.py` escribe las fichas (`.pt`), el título y la cabecera de cada partido. No editarlos a mano: se regeneran.

Lo normal es añadirlos con el **Panel** (abajo). A mano: `python3 _herramientas/panel.py equipo '{"nombre": …, "archivo": "escudo.png"}'`, `… partido '{"local": "tuilla", "visitante": …, "goles": [1, 0], "fecha": "AAAA-MM-DD", "campo": …, "localidad": …, "competicion": …}'`, `… anade_fotos '{"pagina": …, "rutas": […]}'`, `og.py <página>` y `build.py`. Escudos en `assets/escudos/<clave>.webp` (sin archivo sale uno neutro). `encuadre` mueve la foto de la ficha: "50% 40%".

Con un número impar de partidos la primera ficha ocupa todo el ancho; el resto van de dos en dos. Datos del 4-1 al Tineo: futbolasturiano.es (6-12-2026, jornada 13). Al escudo del Tineo se le ha rellenado de blanco el arco sobre el león, como en su camiseta.

## Panel ramonvisions (app de Windows)

App para llevar la web sin tocar código: ver álbumes, crear álbumes y partidos, subir, ordenar y quitar fotos, portada, descripciones, vista previa, publicar y deshacer. Guarda una copia de este repositorio en `%LOCALAPPDATA%\\Panel ramonvisions\\web`, trabaja ahí y publica con Git.

- **La app solo es la ventana.** Todo lo que cambia páginas está aquí, en `_herramientas/panel.py`, y la app usa siempre la versión publicada. Si se cambia el diseño de Trabajos, de las categorías, de la portada o de los álbumes, hay que revisar `panel.py` y `_herramientas/plantillas/`.
- `_herramientas/albumes.json`: álbumes, orden y «Siguiente álbum» (antes estaba en `build.py`). `redirigidas`: páginas quitadas que llevan a otra; no borrarlas.
- Un álbum creado con el Panel lleva `data-panel` en su `<main>`: su título se puede cambiar y su hueco de foto sigue la forma de la mayoría de sus fotos.
- Las fotos entran en `img/<álbum>/<huella>.jpg` a 2048 px, en sRGB, sin ubicación ni número de serie; solo quedan cámara, objetivo y parámetros.
- Comprobación después de tocar `panel.py`: crear un álbum y un partido, montar, quitarlos y montar; Trabajos, categorías y portada tienen que quedar idénticas (`git diff`).
- `estado()` devuelve `"app": 1`. Subirlo solo si la app instalada deja de servir: avisará de que hace falta una nueva.
- `build.py`, `imagenes.py`, `og.py` y `panel.py` tienen que funcionar igual en Windows (rutas con `/`, archivos con `\n`, sin depender de nada más que Pillow).

## 30-12-2026
- Diseño gráfico: los diseños con otra forma que su hueco (los cuadrados de spainformulaone) se enseñan enteros, con su color desenfocado alrededor (`enteros()` en `build.py`, `img[data-en]` en `escena.css`). Sale solo, también con los que se suban con el Panel.
- Fechas de los álbumes: «11 de diciembre de 2026, Lugones», igual que en los partidos.
- Herida Férrea usa el vídeo del canal de ramonvisions (`data-yt`).
- Rayo Majadahonda fue un encargo del club: la página lo dice, porque el Aviso legal da por no oficial lo que no lo indique.
- Barra superior: al subir un poco vuelve también en el móvil (`hd-fx` / `hd-on`, en `app.js` y `site.css`).
- Portada: botón «Ver trabajos» (`.intro__ir`, en `portada.css`); se va en cuanto empieza la animación.
- Proyectos en vídeo: El Polígrafo (`proyectos-audiovisuales/entrevista-pelayo-del-dago`) y Tráfico de apuntes (`proyectos-audiovisuales/trafico-de-apuntes`), con el diseño de Herida Férrea (`.al--x`, `.hv` con `data-yt`). Los dos son ficción y tienen que decirlo siempre: entradilla, ficha, descripción e imagen de compartir. Textos y equipo, de las descripciones del canal de YouTube; portadas en `img/audiovisual/`, sacadas de las miniaturas y sin rótulos. Para otro vídeo: copiar una de esas páginas y añadir su ficha en `works/index.html` y `proyectos-audiovisuales/index.html`, su entrada en `albumes.json` y en `og.py`.
- Final de los álbumes: debajo del siguiente, «Todos los trabajos» (`.sg-t`, lo escribe `siguiente()` en `build.py`).
- Visor: después de la última foto sale el álbum siguiente (`.v-fin`, en `galeria.js` y `visor.css`; coge los datos del enlace `.sg` de la página). Pasar otra vez abre ese álbum. Los enlaces con `data-rep` cambian la entrada del historial en vez de añadir otra (`efectos.js`), para que «atrás» vuelva al álbum de una vez.
