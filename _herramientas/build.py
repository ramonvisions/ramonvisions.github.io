"""Construye la web a partir de las páginas HTML ya existentes (no hace falta nada más que Python 3).

Qué hace en cada página (salvo /redes/, que es independiente):
  1. Pone la cabecera de _partials/cabecera.html y el pie de _partials/pie.html,
     marcando en el menú la sección actual (ACTUAL, abajo).
  2. Carga assets/portada.js y assets/galeria.js solo en las páginas que los usan.
  3. Añade ?v=<huella> a los CSS y JS de /assets/ para que, tras publicar, nadie vea versiones viejas.
  4. A cada <img> de img/ sin srcset le añade sus versiones WebP de img/w/ (ejecuta antes imagenes.py).

Uso:  python3 _herramientas/imagenes.py   (solo si hay fotos nuevas)
      python3 _herramientas/build.py
"""
import glob, hashlib, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)

# página -> enlace del menú que se marca como actual
ACTUAL = {"index.html": "/", "works/index.html": "/works", "sobre-mi/index.html": "/sobre-mi",
          "mi-equipo/index.html": "/sobre-mi", "contacto/index.html": "/contacto"}
EXCLUIR = {"redes/index.html"}

cab = open("_partials/cabecera.html").read().strip()
pie = open("_partials/pie.html").read().strip()
man = json.load(open("img/w/manifest.json")) if os.path.exists("img/w/manifest.json") else {}


def huella(path):
    return hashlib.sha1(open(path, "rb").read()).hexdigest()[:8]


def srcset(k):
    w, h, ws = man[k]
    b = os.path.splitext(k)[0]
    return ", ".join(f"/img/w/{b}-{x}.webp {x}w" for x in ws)


def pagina(f):
    s = o = open(f).read()
    # 1. cabecera y pie
    h = cab
    if f in ACTUAL:
        h = h.replace(f'<a href="{ACTUAL[f]}">', f'<a href="{ACTUAL[f]}" aria-current="page">', 1)
    s = re.sub(r'<header class="hdr">.*?</header>', lambda m: h, s, count=1, flags=re.S)
    s = re.sub(r'<footer class="ftr">.*?</footer>', lambda m: pie, s, count=1, flags=re.S)
    # 2. scripts por página
    necesita = {"portada.js": bool(re.search(r'class="mosaic|intro-wrap', s)),
                "galeria.js": bool(re.search(r'class="[^"]*\b(masonry|strip)\b', s))}
    for js, si in necesita.items():
        tag = f'<script src="/assets/{js}" defer></script>'
        s = re.sub(rf'<script src="/assets/{re.escape(js)}(\?v=\w+)?" defer></script>', "", s)
        if si:
            s = re.sub(r'(<script src="/assets/efectos\.js(?:\?v=\w+)?" defer></script>)', lambda m: m.group(1) + tag, s, count=1)
    # 3. versión en CSS/JS
    def ver(m):
        p = m.group(2)
        return f'{m.group(1)}/assets/{p}?v={huella("assets/" + p)}"' if os.path.exists("assets/" + p) else m.group(0)
    s = re.sub(r'((?:href|src)=")/assets/([\w\-/]+\.(?:css|js))(?:\?v=\w+)?"', ver, s)
    # 4. srcset para fotos nuevas (tamaños genéricos: ajustar a mano si hace falta)
    def img(m):
        t = m.group(0)
        k = re.search(r'\ssrc="/?img/([^"?]+)"', t)
        if k and k.group(1) in man and "srcset=" not in t:
            t = t[:-1].rstrip("/").rstrip() + f' srcset="{srcset(k.group(1))}" sizes="(max-width: 809px) 100vw, 50vw">'
        return t
    s = re.sub(r"<img\b[^>]*>", img, s)
    if s != o:
        open(f, "w").write(s)
        return True
    return False


if __name__ == "__main__":
    fs = [f for f in sorted(glob.glob("**/*.html", recursive=True)) if not f.startswith("_") and f not in EXCLUIR]
    cambios = [f for f in fs if pagina(f)]
    print(f"{len(fs)} páginas, {len(cambios)} actualizadas")
