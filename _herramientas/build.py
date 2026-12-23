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
import glob, hashlib, html, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)

# página -> enlace del menú que se marca como actual
ACTUAL = {"index.html": "/", "works/index.html": "/works", "sobre-mi/index.html": "/sobre-mi",
          "mi-equipo/index.html": "/mi-equipo", "contacto/index.html": "/contacto"}
EXCLUIR = {"redes/index.html"}

cab = open("_partials/cabecera.html").read().strip()
pie = open("_partials/pie.html").read().strip()
man = json.load(open("img/w/manifest.json")) if os.path.exists("img/w/manifest.json") else {}


FICHAS = json.load(open("_herramientas/visor/fichas.json"))


def parametros(fig):
    """Parámetros de una foto: de los metadatos del archivo o, si no los guarda, del <figcaption>. '1/640|5.6|2500|135|20:57'"""
    c = re.search(r"<figcaption>\s*(1/\d+|[\d.]+)s\s+f/([\d.]+)\s+ISO (\d+)\s+(\d+)mm", fig)
    if c:
        return "|".join([c.group(1), f"{float(c.group(2)):g}", c.group(3), c.group(4), ""])
    k = re.search(r'\ssrc="/?img/([^"?]+)"', fig)
    try:
        from PIL import Image
        x = Image.open("img/" + k.group(1)).getexif().get_ifd(0x8769)
        t = float(x[0x829A])
        return "|".join([f"1/{round(1 / t)}" if t < 1 else f"{t:g}", f"{float(x[0x829D]):g}", str(x[0x8827]), str(round(float(x[0x920A]))), str(x.get(0x9003, ""))[11:16]])
    except ImportError:
        m = re.search(r'data-p="([^"]*)"', fig)
        return m.group(1) if m else ""
    except Exception:
        return ""


def fichas(s, f):
    """Visor: data-ficha en la galería (_herramientas/visor/fichas.json) y data-p con los parámetros en cada foto."""
    a = html.escape(json.dumps(FICHAS[f], ensure_ascii=False, separators=(",", ":")), quote=True)
    s = re.sub(r'<section class="(wrap masonry)"[^>]*>', lambda m: f'<section class="{m.group(1)}" data-ficha="{a}">', s, count=1)
    def fig(m):
        p = parametros(m.group(0))
        return re.sub(r"<figure\b[^>]*", lambda t: re.sub(r' data-p="[^"]*"', "", t.group(0)).replace("<figure", f'<figure data-p="{p}"' if p else "<figure", 1), m.group(0), count=1)
    return re.sub(r"<figure.*?</figure>", fig, s, flags=re.S)


def mosaico(s):
    """Álbumes: reparte las fotos en bloques (una grande + cuatro, cuatro pequeñas o dos grandes) para que el mosaico cierre siempre bien."""
    n = len(re.findall(r"<figure", s))
    solo = n % 2 and n < 5
    a = 0 if solo else max(k for k in range(n // 5 + 1) if (n - 5 * k) % 2 == 0)
    r = (n - 1 if solo else n) - 5 * a
    otros = ["b"] * (r // 4) + ["c"] * (r % 4 // 2)
    if r == 8:
        otros = ["b", "c", "c"]
    orden, hueco = [], (a + 1) / (len(otros) + 1) if otros else 0
    for k in range(a):
        orden.append("a")
        while otros and len([x for x in orden if x == "a"]) >= hueco * (len(orden) - orden.count("a") + 1):
            orden.append(otros.pop(0))
    orden += otros + (["s"] if solo else [])
    cl, lado = [], 0
    for b in orden:
        if b == "a":
            cl += ["g2" if lado else "g1"] + [""] * 4
            lado ^= 1
        else:
            cl += {"b": [""] * 4, "c": ["g1", "g2"], "s": ["g3"]}[b]
    it = iter(cl)
    def fig(m):
        c, x = next(it), re.sub(r' class="g\d"', "", m.group(0))
        z = "(max-width: 809px) 94vw, 47vw" if c else "(max-width: 809px) 47vw, 24vw"
        x = re.sub(r'(<img\b[^>]*?\ssizes=")[^"]*"', lambda k: f'{k.group(1)}{z}"', x)
        return x.replace("<figure", f'<figure class="{c}"', 1) if c else x
    return re.sub(r"<figure.*?</figure>", fig, s, flags=re.S)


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
    elif f.split("/")[0] in ("works", "fotografia-deportiva", "fotografia-de-eventos", "fotos-en-estudio", "diseno-grafico", "proyectos-audiovisuales", "herida-ferrea"):
        h = h.replace('<a href="/works">', '<a href="/works" aria-current="true">', 1)  # categorías y álbumes cuelgan de Trabajos
    s = re.sub(r'<header class="hdr">.*?</header>', lambda m: h, s, count=1, flags=re.S)
    s = re.sub(r'<footer class="ftr">.*?</footer>', lambda m: pie, s, count=1, flags=re.S)
    # 2. scripts por página
    necesita = {"portada.js": bool(re.search(r'class="intro-wrap', s)),
                "galeria.js": bool(re.search(r'class="[^"]*\b(masonry|strip)\b', s))}
    for js, si in necesita.items():
        tag = f'<script src="/assets/{js}" defer></script>'
        s = re.sub(rf'<script src="/assets/{re.escape(js)}(\?v=\w+)?" defer></script>', "", s)
        if si:
            s = re.sub(r'(<script src="/assets/efectos\.js(?:\?v=\w+)?" defer></script>)', lambda m: m.group(1) + tag, s, count=1)
    # 2a. visor de fotos: su CSS solo en las galerías, y las fichas de cada álbum
    if necesita["galeria.js"] and 'data-src="/assets/visor.css"' not in s:
        s = s.replace("</head>", '<style data-src="/assets/visor.css"></style></head>', 1)
    if f in FICHAS:
        s = fichas(s, f)
    if re.search(r'<main[^>]*class="[^"]*\bal\b', s) and 'class="wrap masonry"' in s:
        s = mosaico(s)
    # 2b. CSS pequeño de una sola página: va dentro del HTML (<style data-src="/assets/x.css">) y no bloquea con otra petición
    s = re.sub(r'<link rel="stylesheet" href="/assets/(sobre-mi\.css)(?:\?v=\w+)?">', lambda m: f'<style data-src="/assets/{m.group(1)}"></style>', s)
    s = re.sub(r'<style data-src="/assets/([\w\-]+\.css)">.*?</style>', lambda m: f'<style data-src="/assets/{m.group(1)}">{open("assets/" + m.group(1)).read().strip()}</style>', s, flags=re.S)
    # 2c. Trabajos: número de fotos de cada álbum
    def cuenta(m):
        n = len(re.findall(r'<img\b[^>]*\ssrc="/img/', re.search(r'<section class="wrap masonry".*?</section>', open(m.group(1) + "/index.html").read(), re.S).group(0)))
        u = m.group(2)
        t = m.group(3)
        return f'<{t} data-cuenta="{m.group(1)}" data-unidad="{u}">{n} {u if n == 1 else u + ("es" if u == "cartel" else "s")}</{t.split()[0]}>'
    s = re.sub(r'<(?=(?:p class="tr__n"|small) data-cuenta="([^"]+)" data-unidad="([^"]+)")(p class="tr__n"|small)[^>]*>.*?</(?:p|small)>', cuenta, s)
    s = re.sub(r'<i data-n>\d*</i>', lambda m: f'<i data-n>{len(re.findall("<figure", s))}</i>', s)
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
                t = t[:-1].rstrip("/").rstrip() + f' srcset="{srcset(k.group(1))}"' + ("" if " sizes=" in t else ' sizes="(max-width: 809px) 100vw, 50vw"') + ">"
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
    try:
        import sys; sys.path.insert(0, "_herramientas"); from ambientes import crea; crea(man)  # fondos desenfocados de las fotos nuevas
    except ImportError:
        pass
    fs = [f for f in sorted(glob.glob("**/*.html", recursive=True)) if not f.startswith("_") and f not in EXCLUIR]
    cambios = [f for f in fs if pagina(f)]
    for _ in range(2):  # los contadores de Trabajos y la portada dependen de los álbumes: se repasa hasta que nada cambia
        cambios += [f for f in fs if pagina(f) and f not in cambios]
    print(f"{len(fs)} páginas, {len(cambios)} actualizadas")
