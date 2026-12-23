# Objetos 3D (mano, pulgar, trofeo, marcador)
Modelos propios hechos con código: no hay archivos externos ni licencias.
- `mano.py hola|ok .008` crea la malla de la mano en /tmp/m3 (necesita numpy, scipy, scikit-image).
- `hola.py hola|ok '#ffc71f' salida.png 1150 140 [mano|manga|frente]` la renderiza (pip install bpy). «hola» sale en tres capas para que la mano gire por la muñeca.
- `cosas.py trofeo salida.png 900 140 n` y `cosas.py pin salida.png 260 200`.
- `exp.py` recorta y guarda los WebP en img/3d/ (se lanza desde la raíz de la web; lee /tmp/m3/f_*.png).
Copiar esta carpeta a /tmp/m3 antes de usarla.
