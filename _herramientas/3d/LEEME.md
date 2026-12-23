# Objetos 3D (mano, pulgar, trofeo, marcador)
- Mano y pulgar: `real.py` carga la malla `generic-hand/left.glb` de `@webxr-input-profiles/assets` (npm, licencia MIT), `piel.py` pone la piel y los pliegues
  y `hola3.py salida.png 1000 130 hola|ok mano|manga|frente|todo` da la postura y renderiza (pip install bpy). La mano de «Hola» sale en tres capas para que gire por la muñeca.
  `exp2.py` recorta y guarda los WebP en img/3d/ (desde la raíz de la web; lee /tmp/m3/g_*.png).
- La manga es de `mano.py hola .008` (crea /tmp/m3/hola.npz).
- `cosas.py trofeo salida.png 900 140 n` y `cosas.py pin salida.png 260 200`: modelos propios.
- `aligerar-glb.mjs entrada.glb salida.glb 0.36 0.05 0.6 0.6`: reduce triángulos respetando normales y texturas.
Copiar esta carpeta a /tmp/m3 antes de usarla.
