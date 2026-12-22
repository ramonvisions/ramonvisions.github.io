"""Construye la web a partir de las páginas HTML ya existentes (no hace falta nada más que Python 3).

Qué hace en cada página (salvo /redes/, que es independiente):
  1. Pone la cabecera de _partials/cabecera.html y el pie de _partials/pie.html,
     marcando en el menú la sección actual (ACTUAL, abajo).
  2. Carga assets/portada.js y assets/galeria.js solo en las páginas que los usan, y mete
     dentro del HTML el CSS propio de Sobre mí (assets/sobre-mi.css).
  3. Añade ?v=<huella> a los CSS y JS de /assets/ para que, tras publicar, nadie vea versiones viejas.
  4. Mantiene el srcset WebP de cada <img> de img/ al día con img/w/ (ejecuta antes imagenes.py) y pone
     loading="lazy" a todas las fotos salvo la principal de cada página (fetchpriority="high").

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
    # 2b. CSS pequeño de una sola página: va dentro del HTML (<style data-src="/assets/x.css">) y no bloquea con otra petición
    s = re.sub(r'<link rel="stylesheet" href="/assets/(sobre-mi\.css)(?:\?v=\w+)?">', lambda m: f'<style data-src="/assets/{m.group(1)}"></style>', s)
    s = re.sub(r'<style data-src="/assets/([\w\-]+\.css)">.*?</style>', lambda m: f'<style data-src="/assets/{m.group(1)}">{open("assets/" + m.group(1)).read().strip()}</style>', s, flags=re.S)
    # 3. versión en CSS/JS
    def ver(m):
        p = m.group(2)
        return f'{m.group(1)}/assets/{p}?v={huella("assets/" + p)}"' if os.path.exists("assets/" + p) else m.group(0)
    s = re.sub(r'((?<![\w-])(?:href|src|data-mod)=")/assets/([\w\-/]+\.(?:css|js))(?:\?v=\w+)?"', ver, s)
    # 4. srcset de las fotos al día con img/w/ (las nuevas reciben tamaños genéricos: ajustar a mano si hace falta)
    def img(m):
        t = m.group(0)
        k = re.search(r'\s(?:data-)?src="/?img/([^"?]+)"', t)
        if k and k.group(1) in man:
            if "data-srcset=" in t:
                t = re.sub(r'data-srcset="[^"]*"', f'data-srcset="{srcset(k.group(1))}"', t)
            elif "srcset=" in t:
                t = re.sub(r'srcset="[^"]*"', f'srcset="{srcset(k.group(1))}"', t)
            else:
                t = t[:-1].rstrip("/").rstrip() + f' srcset="{srcset(k.group(1))}" sizes="(max-width: 809px) 100vw, 50vw">'
            # solo la foto principal (fetchpriority="high") se pide de inmediato; el resto, en diferido
            if 'fetchpriority="high"' not in t and "loading=" not in t:
                t = t.replace("<img ", '<img loading="lazy" ', 1)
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
