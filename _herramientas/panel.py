"""Motor del Panel (la app de Windows para llevar la web). Hace los cambios de contenido sin tocar nada más.

La app lo arranca con «python -X utf8 _herramientas/panel.py servir»: una orden JSON por línea en la entrada
({"id", "orden", "datos"}) y una respuesta por línea en la salida ({"id", "ok", "datos"} o {"id", "ok": false, "error"}).
Está en la web, y no dentro de la app, para que siempre vaya a la par con las páginas: si cambia el diseño, se cambia aquí.
Hace falta Pillow. Git: variable PANEL_GIT (o «git»).
"""
import collections, datetime, hashlib, html, importlib, io, json, math, os, re, shutil, subprocess, sys, unicodedata
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
sys.path.insert(0, "_herramientas")
from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageOps
import imagenes

WEB = "https://ramonvisions.github.io/"
FUTBOL = "fotografia-deportiva/futbol"
#            página              nombre                  tipo en Trabajos, opción de Contacto, qué hay dentro, botón
CATEGORIAS = {
    "fotografia-deportiva": ("Fotografía deportiva", 0, "foto-deportiva", "foto", "Ver álbum"),
    "fotografia-de-eventos": ("Fotografía de eventos", 1, "foto-en-eventos", "foto", "Ver álbum"),
    "fotos-en-estudio": ("Fotografía en estudio", 2, "", "retrato", "Ver álbum"),
    "diseno-grafico": ("Diseño gráfico", 3, "diseno-grafico", "diseño", "Ver diseños"),
    "proyectos-audiovisuales": ("Proyectos audiovisuales", 4, "", "", "Ver reportaje"),
}


class Aviso(Exception):
    """Mensaje para enseñar tal cual en la app."""


def lee(f):
    return open(f, encoding="utf-8").read()


def guarda(f, s):
    os.makedirs(os.path.dirname(f) or ".", exist_ok=True)
    open(f, "w", encoding="utf-8", newline="\n").write(s)


def datos(f):
    return json.loads(lee(f))


J_ALB, J_PAR, J_FIC = "_herramientas/albumes.json", "_herramientas/partidos.json", "_herramientas/visor/fichas.json"


def guarda_albumes(d):
    guarda(J_ALB, '{\n "_": ' + json.dumps(d["_"], ensure_ascii=False) + ',\n "albumes": [\n  ' + ",\n  ".join(json.dumps(a, ensure_ascii=False) for a in d["albumes"])
           + '\n ],\n "redirigidas": ' + json.dumps(d["redirigidas"], ensure_ascii=False) + "\n}\n")


def guarda_partidos(d):
    d["partidos"].sort(key=lambda p: p["fecha"], reverse=True)
    guarda(J_PAR, json.dumps(d, ensure_ascii=False, indent=1) + "\n")


def guarda_fichas(d):
    guarda(J_FIC, "{\n" + ",\n".join(f"  {json.dumps(k)}: " + re.sub(r"^\{(.*)\}$", r"{ \1 }", json.dumps(v, ensure_ascii=False)) for k, v in d.items()) + "\n}\n")


def esc(t):
    return html.escape(t, quote=True).replace("&#x27;", "'")


def limpio(t, maximo, que):
    t = re.sub(r"\s+", " ", str(t or "")).strip()
    if len(t) > maximo:
        raise Aviso(f"{que}: como mucho {maximo} letras (hay {len(t)}).")
    return t


def slug(t):
    t = unicodedata.normalize("NFD", t.lower()).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")


# ---------- palabras enormes ----------
_F = {}


def ancho(t):
    """Ancho de una palabra en em, con la letra y el espaciado de los títulos."""
    if "f" not in _F:
        _F["f"] = ImageFont.truetype("fonts/space-grotesk-latin-wght-normal.woff2", 1000, layout_engine=ImageFont.Layout.BASIC)  # el mismo resultado en Windows y en Linux
        _F["f"].set_variation_by_axes([600])
    return _F["f"].getlength(t) / 1000 - .06 * len(t)


def lineas(t):
    """Un nombre con espacios va en dos partes, lo más parecidas posible (en el móvil, una debajo de otra)."""
    p = t.split(" ")
    if len(p) == 1:
        return [t]
    c = min(range(1, len(p)), key=lambda i: abs(ancho(" ".join(p[:i])) - ancho(" ".join(p[i:]))))
    return [" ".join(p[:c]), " ".join(p[c:])]


def medidas(t, extra=.55):
    """--k y --k2 de un nombre."""
    l = lineas(t)
    k = sum(map(ancho, l)) + extra + .09 * (len(l) - 1)
    return f"{k:.2f}".rstrip("0"), (f"{max(map(ancho, l)) + .25:.2f}".rstrip("0") if len(l) > 1 else None)


def letras(t, b='<b style="--n:{n}">{x}</b>'):
    n, out = 0, []
    for l in lineas(t):
        s = ""
        for x in l:
            s += b.format(n=n, x="&nbsp;" if x == " " else esc(x)); n += 1
        out.append(s)
    return out


def cola(t):
    return " ba" if re.search("[gjpqyç]", t) else ""


def estilo(k, k2):
    return f"--k:{k}" + (f";--k2:{k2}" if k2 else "")


# ---------- fotos ----------
def manifiesto():
    return datos("img/w/manifest.json")


def guarda_manifiesto(m):
    guarda("img/w/manifest.json", json.dumps(m))


def exif(im):
    """Lo que enseña el visor (cámara, objetivo y parámetros). El resto de datos de la foto, incluida la ubicación, no se sube."""
    e = im.getexif(); d = e.get_ifd(0x8769)
    x = Image.Exif(); n = x.get_ifd(0x8769)
    for k in (0x829A, 0x829D, 0x8827, 0x9003, 0x920A, 0xA405, 0xA434):
        if k in d:
            n[k] = d[k]
    if 0x0110 in e:
        x[0x0110] = e[0x0110]
    try:
        t = float(d[0x829A])
        cap = f"{'1/' + str(round(1 / t)) if t < 1 else format(t, 'g')}s   f/{float(d[0x829D]):.1f}   ISO {d[0x8827]}   {round(float(d[0x920A]))}mm"
    except Exception:
        cap = ""
    return x, cap, str(e.get(0x0110, "")).strip("\0 "), str(d.get(0xA434, "")).strip("\0 ")


def importa_una(ruta, carpeta):
    b = open(ruta, "rb").read()
    k = f"{carpeta}/{hashlib.sha1(b).hexdigest()[:12]}.jpg"
    try:
        im = Image.open(io.BytesIO(b)); im.load()
    except Exception:
        raise Aviso("no se puede abrir (vale JPG, PNG, WebP o TIFF)")
    x, cap, cam, obj = exif(im)
    im = ImageOps.exif_transpose(im)
    icc = im.info.get("icc_profile")
    if icc:
        try:
            from PIL import ImageCms
            o = ImageCms.ImageCmsProfile(io.BytesIO(icc))
            if "srgb" not in ImageCms.getProfileDescription(o).lower() and im.mode in ("RGB", "RGBA"):
                im = ImageCms.profileToProfile(im.convert("RGB"), o, imagenes.SRGB, outputMode="RGB")
        except Exception:
            pass
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA"); f = Image.new("RGBA", im.size, (255, 255, 255, 255)); f.alpha_composite(im); im = f
    im = im.convert("RGB")
    if min(im.size) < 400:
        raise Aviso(f"es muy pequeña ({im.width}×{im.height})")
    im.thumbnail((2048, 2048), Image.LANCZOS)
    os.makedirs(os.path.dirname(f"img/{k}"), exist_ok=True)
    im.save(f"img/{k}", "JPEG", quality=90, optimize=True, progressive=True, exif=x)
    r = imagenes.job(os.path.join(ROOT, "img", *k.split("/")))
    return {"k": k, "w": r[1], "h": r[2], "ws": r[3], "cap": cap, "camara": cam, "objetivo": obj}


def usos(k):
    """Páginas y datos que usan una foto."""
    out = []
    for d, ds, fs in os.walk("."):
        ds[:] = [x for x in ds if x not in (".git", "img", "models", "fonts", "files", "og")]
        out += [f for f in (os.path.join(d, x) for x in fs if x.endswith((".html", ".json", ".py", ".js", ".css")))
                if not f.endswith("sitemap.json") and "/img/" + k in lee(f) or f.endswith((".json", ".py", ".js")) and not f.endswith("sitemap.json") and os.path.splitext(k)[0] in lee(f)]
    return out


SOBRAN = set()  # fotos quitadas de un álbum: su archivo se borra al montar la web, si ya no sale en ningún sitio


def borra_foto(k):
    if usos(k):
        return False
    b, man = os.path.splitext(k)[0], manifiesto()
    ws = man.pop(k, [0, 0, []])[2]
    for f in [f"img/{k}", f"img/amb/{b}.webp"] + [f"img/w/{b}-{w}.webp" for w in ws]:
        if os.path.exists(f):
            os.remove(f)
    guarda_manifiesto(man)
    return True


# ---------- leer la web ----------
SEC = re.compile(r'(<section class="wrap masonry"[^>]*>)(.*?)(</section>)', re.S)
FIG = re.compile(r"<figure.*?</figure>", re.S)
MESES = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split()
SRC = re.compile(r'\ssrc="/img/([^"?]+)"')


def pag(p):
    f = p + "/index.html"
    if not re.fullmatch(r"[a-z0-9\-/]+", p) or not os.path.exists(f):
        raise Aviso("Ese álbum ya no existe.")
    return f


def foto_de(fig):
    k = SRC.search(fig).group(1)
    c = re.search(r"<figcaption>(.*?)</figcaption>", fig, re.S)
    return {"k": k, "alt": html.unescape(re.search(r'\salt="([^"]*)"', fig).group(1)), "datos": re.sub(r"\s+", " ", html.unescape(c.group(1))).strip() if c else ""}


def fotos(s):
    m = SEC.search(s)
    return [foto_de(f) for f in FIG.findall(m.group(2))] if m else []


def titulo(s):
    m = re.search(r'<h1 class="es-w[^>]*aria-label="([^"]*)"', s) or re.search(r"<title>(.*?)(?:: fotos| —)", s)
    return html.unescape(m.group(1))


def bloque(s, p, que):
    """Trozo de Trabajos, categoría o portada que corresponde a un álbum."""
    r = {"li": rf'<li[^>]*><a href="/{p}">.*?</a></li>', "article": rf'<article class="tr__p(?:(?!</article>).)*?<a class="tr__f" href="/{p}".*?</article>\n?', "ca": rf'<a class="ca__m" href="/{p}">.*?</a>'}[que]
    return re.search(r, s, re.S)


def portada(p):
    m = bloque(lee("works/index.html"), p, "article")
    if not m:
        return []
    i = {c: k for c, k in re.findall(r'<img class="([abc])"[^>]*?\ssrc="/img/([^"?]+)"', m.group(0))}
    return [i[c] for c in "abc" if c in i]


def paginas_partidos():
    return [p["pagina"] for p in datos(J_PAR)["partidos"]]


def estado(_=None):
    alb, par = datos(J_ALB)["albumes"], datos(J_PAR)
    t = lee("works/index.html"); man = manifiesto(); cats = []
    for c, (nombre, g, _s, _u, _b) in CATEGORIAS.items():
        l = []
        for a in alb:
            m = bloque(t, a["pagina"], "article")
            if not m or f'data-g="{g}"' not in m.group(0)[:200]:
                continue
            s = lee(a["pagina"] + "/index.html"); fs = fotos(s)
            if a["pagina"] == FUTBOL:
                fs = [f for p in par["partidos"] for f in fotos(lee(p["pagina"] + "/index.html"))]
            l.append({"pagina": a["pagina"], "nombre": html.unescape(re.search(r"<h[23]>(.*?)</h[23]>", m.group(0)).group(1)), "n": len(fs), "portada": portada(a["pagina"]),
                      "tipo": "futbol" if a["pagina"] == FUTBOL else "album" if SEC.search(s) else "fijo"})
        cats.append({"pagina": c, "nombre": nombre, "nuevo": c in ("fotografia-deportiva", "fotografia-de-eventos", "diseno-grafico"), "albumes": l})
    ps = []
    for p in par["partidos"]:
        s = lee(p["pagina"] + "/index.html"); fs = fotos(s)
        ps.append({**p, "n": len(fs), "foto": p.get("foto") or (fs[0]["k"] if fs else "")})
    eq = {k: {**v, "escudo": f"/assets/escudos/{k}.webp" if os.path.exists(f"assets/escudos/{k}.webp") else ""} for k, v in par["equipos"].items()}
    tam = sum(os.path.getsize(os.path.join(d, f)) for d, ds, fs in os.walk(".") if ".git" not in d.split(os.sep) for f in fs)
    lug = []
    for f in datos(J_FIC).values():
        if f.get("lugar") and f["lugar"] not in lug:
            lug.append(f["lugar"])
    return {"app": 1, "categorias": cats, "partidos": ps, "equipos": eq, "bytes": tam, "lugares": lug, "campos": sorted({p["campo"] for p in par["partidos"]}), "competiciones": sorted({p["competicion"].split(", jornada")[0] for p in par["partidos"]}),
            "tam": {k: v[:2] for k, v in man.items()}}


def album(d):
    p = d["pagina"]; s = lee(pag(p)); fs = fotos(s)
    m = re.search(r'<p class="es-le[^"]*">(.*?)</p>', s, re.S)
    r = {"pagina": p, "titulo": titulo(s), "texto": html.unescape(re.sub(r"<[^>]+>", " ", m.group(1))).strip() if m else "", "fotos": fs, "portada": portada(p), "propio": "data-panel" in s, "url": WEB + p + "/"}
    x = next((q for q in datos(J_PAR)["partidos"] if q["pagina"] == p), None)
    if x:
        r["partido"] = x; r["portada"] = [x.get("foto") or (fs[0]["k"] if fs else "")]
    return r


# ---------- escribir ----------
def figura(f, alt):
    c = f"<figcaption>{esc(f['cap'])}</figcaption>" if f["cap"] else ""
    return f'<figure><img loading="lazy" src="/img/{f["k"]}" alt="{esc(alt)}" width="{f["w"]}" height="{f["h"]}" sizes="33vw">{c}</figure>'


def pon_figuras(p, figs):
    """Escribe las fotos de un álbum: la primera es la única que se carga con prioridad; el mosaico lo recoloca build.py."""
    f = pag(p); s = lee(f)
    for n, x in enumerate(figs):
        x = re.sub(r' (?:loading="lazy"|fetchpriority="high")', "", x)
        figs[n] = x.replace("<img ", '<img fetchpriority="high" ' if not n else '<img loading="lazy" ', 1)
    s = SEC.sub(lambda m: m.group(1) + "".join(figs) + m.group(3), s, count=1)
    if "data-panel" in s and figs:  # álbumes creados con el Panel: el hueco de cada foto sigue la forma de la mayoría
        man = manifiesto(); r = sorted(man[SRC.search(x).group(1)][0] / man[SRC.search(x).group(1)][1] for x in figs)[len(figs) // 2]
        ar = min(("3/4", "4/5", "2/3", "1/1", "4/3", "3/2"), key=lambda a: abs(math.log(r / eval(a))))
        s = re.sub(r'(<main[^>]*--ar:)[\d/]+', lambda m: m.group(1) + ar, s, count=1)
    guarda(f, s)


def figuras(p):
    return FIG.findall(SEC.search(lee(pag(p))).group(2))


def imgs(viejo, ks, alts):
    """Fotos de portada (delante, izquierda y derecha) dentro de un bloque, con los tamaños que ya usaba ese bloque."""
    man = manifiesto()
    v = {c: t for t, c in re.findall(r'(<img class="([abc])"[^>]*>)', viejo)}
    z = lambda c: (re.search(r'sizes="([^"]*)"', v.get(c) or v["a"]) or [0, "50vw"])[1]
    alta = 'fetchpriority="high"' in v["a"]
    out = ""
    for c, k in sorted(zip("abc", ks), key=lambda x: "bca".index(x[0])):
        out += (f'<img class="{c}" {"fetchpriority" if c == "a" and alta else "loading"}="{"high" if c == "a" and alta else "lazy"}" src="/img/{k}" alt="{esc(alts.get(k, "")) if c == "a" else ""}" '
                f'width="{man[k][0]}" height="{man[k][1]}" sizes="{z(c)}">')
    return re.sub(r'(?:<img class="[abc]"[^>]*>)+', lambda m: out, viejo, count=1)


def alts_de(p):
    ps = paginas_partidos() if p == FUTBOL else [p]
    return {f["k"]: f["alt"] for q in ps for f in fotos(lee(pag(q)))}


def cambia_bloques(p, ks=None, nombre=None):
    """Portada y nombre de un álbum en Trabajos, en su categoría y en la página de inicio."""
    alb = datos(J_ALB); a = next(x for x in alb["albumes"] if x["pagina"] == p); al = alts_de(p)
    cat = next((c for c in CATEGORIAS if p.startswith(c + "/")), None)
    for f in ["works/index.html", "index.html"] + ([cat + "/index.html"] if cat else []):
        s = lee(f)
        for q in ("article", "ca"):
            m = bloque(s, p, q)
            if not m:
                continue
            n = m.group(0)
            if ks:
                n = imgs(n, ks[:1] if f == "index.html" else ks, al)  # en la portada de la web, una sola foto por álbum
            if nombre and q == "article":
                k, k2 = medidas(nombre); l = letras(nombre)
                n = re.sub(r'<article class="tr__p[^"]*" (data-g="\d") style="(--ar:[\d/]+);[^"]*">', lambda x: f'<article class="tr__p{" tr__p--2" if k2 else ""}" {x.group(1)} style="{x.group(2)};{estilo(k, k2)}">', n)
                n = re.sub(r'<p class="tr__w.*?</p>', lambda x: f'<p class="tr__w{" w2" if k2 else ""}{cola(nombre)}" aria-hidden="true">' + ("".join(f"<span>{y}</span>" for y in l) if k2 else l[0]) + "</p>", n, flags=re.S)
                n = re.sub(r"<h[23]>.*?</h[23]>", lambda x: f"<h3>{esc(nombre)}</h3>", n); n = re.sub(r'(<a class="btn tr__b"[^>]*aria-label=")([^":]*)[^"]*', lambda x: f"{x.group(1)}{x.group(2)}: {esc(nombre)}", n)
            if nombre and q == "ca":
                n = re.sub(r"<strong>.*?</strong>", lambda x: f"<strong>{esc(nombre)}</strong>", n)
            s = s[:m.start()] + n + s[m.end():]
            if nombre and q == "ca":
                i = len(re.findall(r'<a class="ca__m"', s[s.rindex('<div class="ca__ti">', 0, m.start()):m.start()]))
                s = re.sub(rf'<p class="ca__w[^"]*" data-w="{i}".*?</p>', lambda x: palabra_ca(nombre, i), s, count=1, flags=re.S)
        if nombre and f == "works/index.html" and (m := bloque(s, p, "li")):
            s = s[:m.start()] + re.sub(r"<span>.*?</span>", lambda x: f"<span>{esc(nombre)}</span>", m.group(0)) + s[m.end():]
        guarda(f, s)
    if ks:
        a["foto"] = ks[0]
    if nombre:
        l = lineas(nombre); k, k2 = medidas(nombre); a.pop("k2", None)
        a.update({"nombre": l[0] + (" |" + l[1] if len(l) > 1 else ""), "k": k, **({"k2": k2} if k2 else {})})
    guarda_albumes(alb)


def palabra_ca(nombre, i):
    k, k2 = medidas(nombre); l = letras(nombre)
    return f'<p class="ca__w{" w2" if k2 else ""}{cola(nombre)}" data-w="{i}" aria-hidden="true" style="{estilo(k, k2)}">' + "".join(f"<span>{y}</span>" for y in l) + "</p>"


def h1(nombre):
    l = letras(nombre, '<b aria-hidden="true" style="--n:{n}">{x}</b>')
    return f'<h1 class="es-w{" w2 es-w--v" if len(l) > 1 else ""}" aria-label="{esc(nombre)}">' + "".join(f"<span>{y}</span>" for y in l) + '<small class="es-s"><i data-n>0</i> </small></h1>'


def renumera(f):
    """Trabajos: número de proyectos y reparto del índice. Categorías e inicio: orden de las palabras y tamaño de la fila."""
    s = lee(f)
    if f == "works/index.html":
        if '<ul class="tr__in"' not in s:
            return  # fichas (30-12-2026): las filas se reparten solas con CSS, no hay nada que numerar
        n = len(re.findall(r'<article class="tr__p[^"]*" data-g="\d"', s)); r = max(5, math.ceil(n / 2))
        s = re.sub(r'<section class="tr" style="[^"]*">', f'<section class="tr" style="--N:{n}' + (f";--fi:{r}" if r > 5 else "") + '">', s)
        i = iter(range(n))
        def li(m):
            k = next(i)
            return "<li>" if k < r else f'<li class="d" style="--f:{r - (n - r) + k - r + 1}">'
        a = s.index('<ul class="tr__in"'); b = s.index("</ul>", a)
        s = s[:a] + re.sub(r"<li[^>]*>", li, s[a:b]) + s[b:]
        s = re.sub(r'(<span class="tr__nu"[^>]*>)\d+ proyectos', lambda m: f"{m.group(1)}{n} proyectos", s)
    else:
        i = iter(range(99)); s = re.sub(r'(<p class="ca__w[^"]*" data-w=")\d+"', lambda m: f'{m.group(1)}{next(i)}"', s)
        if f != "index.html":
            n = len(re.findall(r'<a class="ca__m"', s))
            s = re.sub(r'<section class="ca ca--\w+">', f'<section class="ca ca--{"m" if n > 4 else max(n, 2)}">', s, count=1)
    guarda(f, s)


def pon_textos(p, d):
    """Título y descripción que salen en Google y al compartir."""
    f = pag(p); s = lee(f)
    if "title" in d:
        s = re.sub(r"<title>.*?</title>", lambda m: f"<title>{esc(d['title'])}</title>", s); s = re.sub(r'(<meta property="og:title" content=")[^"]*', lambda m: m.group(1) + esc(d["title"]), s)
    if "desc" in d:
        s = re.sub(r'(<meta (?:name="description"|property="og:description") content=")[^"]*', lambda m: m.group(1) + esc(d["desc"]), s)
    guarda(f, s)


def migas(l):
    return json.dumps({"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": n + 1, "name": a, "item": WEB + b} for n, (a, b) in enumerate(l)]}, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")


def nombre_libre(p):
    if os.path.exists(p):
        raise Aviso("Ya hay una página con ese nombre. Cambia el título.")


def ficha_lugar(lugar, localidad, fecha):
    v = next((f for f in datos(J_FIC).values() if f.get("lugar") and f["lugar"][0].lower() == lugar.lower()), None)
    r = {"lugar": v["lugar"] if v else [lugar, localidad]}
    if v and v.get("mapa"):
        r["mapa"] = v["mapa"]
    if fecha:
        r["fecha"] = fecha
    return {**r, "edicion": ["Lightroom", "Photoshop"]}


def fecha_corta(iso):
    try:
        return datetime.date.fromisoformat(iso).strftime("%d/%m/%Y")
    except ValueError:
        raise Aviso("La fecha no es válida.")


def fecha_larga(iso):
    """2026-12-06 -> 6 de diciembre de 2026, como en los partidos."""
    fecha_corta(iso); f = datetime.date.fromisoformat(iso)
    return f"{f.day} de {MESES[f.month - 1]} de {f.year}"


def nuevo_album(d):
    cat = d["categoria"]; t = limpio(d["titulo"], 28, "Título"); txt = limpio(d.get("texto"), 160, "Descripción")
    lugar, loc = limpio(d.get("lugar"), 60, "Lugar"), limpio(d.get("localidad"), 60, "Localidad")
    if cat not in CATEGORIAS or not t:
        raise Aviso("Falta el título.")
    nc, g, serv, uni, boton = CATEGORIAS[cat]; p = f"{cat}/{slug(t)}"; nombre_libre(p)
    foto = uni == "foto"
    if foto and not lugar:
        raise Aviso("Falta el lugar.")
    s = lee("_herramientas/plantillas/album.html")
    donde = ", ".join(x for x in (lugar, loc) if x)
    desc = txt or (f"Fotos de {t}" + (f" en {donde}" if donde else "") if foto else f"{t}: diseños de Ramón Menéndez")
    for a, b in {"PAGINA": p, "CATEGORIA": cat, "TITULO": esc(f"{t}{' en ' + loc.split('(')[0].split(',')[0].strip() if loc else ''} — ramonvisions"), "DESC": esc(desc.rstrip(".") + ". Por Ramón Menéndez (ramonvisions)."),
                 "TEXTO": esc(txt or ", ".join(x for x in (fecha_larga(d["fecha"]) if d.get("fecha") else "", loc.split(",")[0] if loc else lugar) if x) or nc + "."), "H1": h1(t), "ESTILO": "",
                 "MIGAS": migas([("Inicio", ""), ("Trabajos", "works/"), (nc, cat + "/"), (t, p + "/")])}.items():
        s = s.replace("{{" + a + "}}", b)
    l = len(lineas(t)); base = ancho(t.replace(" ", "")) + 1.1
    st = f"--ar:{'3/4' if foto else '4/5'}" + (f";--k1:{base + .3:.2f};--k2:{max(map(ancho, lineas(t))) + .75:.2f}" if l > 1 else f";--k:{base:.2f}")
    guarda(p + "/index.html", s.replace('class="es al"', f'class="es al{" al--ba" if cola(t) else ""}"').replace("{{MEDIDAS}}", st))
    # Trabajos, categoría e inicio: se copia el bloque del último álbum de la misma categoría y se le cambian los datos
    alb = datos(J_ALB); her = [a["pagina"] for a in alb["albumes"] if a["pagina"].startswith(cat + "/")]
    tr = lee("works/index.html"); m = bloque(tr, her[-1], "article"); i = m.end()
    k, k2 = medidas(t); w = letras(t)
    foto0 = re.search(r'<a class="tr__f".*?</a>', bloque(tr, next(x for x in reversed(her)), "article").group(0), re.S).group(0)
    art = (f'<article class="tr__p{" tr__p--2" if k2 else ""}" data-g="{g}" style="--ar:{"3/4" if foto else "4/5"};{estilo(k, k2)}"><p class="tr__w{" w2" if k2 else ""}{cola(t)}" aria-hidden="true">'
           + ("".join(f"<span>{y}</span>" for y in w) if k2 else w[0]) + "</p>" + foto0.replace(f'"/{her[-1]}"', f'"/{p}"')
           + f'<div class="tr__t"><a class="tr__c" href="/{cat}">{nc}</a><h3>{esc(t)}</h3><p class="tr__n" data-cuenta="{p}" data-unidad="{uni}">0</p></div><a class="btn tr__b" href="/{p}" aria-label="{boton}: {esc(t)}">{boton}</a></article>\n')
    tr = tr[:i] + art + tr[i:]
    if m := bloque(tr, her[-1], "li"):
        tr = tr[:m.end()] + f'<li><a href="/{p}"><span>{esc(t)}</span><small data-cuenta="{p}" data-unidad="{uni}">0</small></a></li>' + tr[m.end():]
    guarda("works/index.html", tr); renumera("works/index.html")
    for f in (cat + "/index.html", "index.html"):
        s = lee(f); m = bloque(s, her[-1], "ca")
        if not m:
            continue
        n = m.group(0).replace(f'href="/{her[-1]}"', f'href="/{p}"').replace('fetchpriority="high"', 'loading="lazy"')
        n = re.sub(r"<strong>.*?</strong><small.*?</small>", lambda x: f'<strong>{esc(t)}</strong><small data-cuenta="{p}" data-unidad="{uni}">0</small>', n, flags=re.S)
        i = len(re.findall(r'<a class="ca__m"', s[s.rindex('<div class="ca__ti">', 0, m.start()):m.start()]))
        s = s[:m.end()] + n + s[m.end():]
        q = re.search(rf'<p class="ca__w[^"]*" data-w="{i}".*?</p>', s, re.S); s = s[:q.end()] + palabra_ca(t, i + 1) + s[q.end():]
        guarda(f, s); renumera(f)
    i = max(n for n, a in enumerate(alb["albumes"]) if a["pagina"] == her[-1]); l = lineas(t)
    alb["albumes"].insert(i + 1, {"pagina": p, "nombre": l[0] + (" |" + l[1] if len(l) > 1 else ""), "foto": alb["albumes"][i]["foto"], "k": k, **({"k2": k2} if k2 else {}), "servicio": serv})
    guarda_albumes(alb)
    if foto:
        fi = datos(J_FIC); fi[p + "/index.html"] = ficha_lugar(lugar, loc, fecha_larga(d["fecha"]) if d.get("fecha") else ""); guarda_fichas(fi)
    return {"pagina": p}


CAMARAS = {"ILCE-6700": "Sony Alpha A6700"}


def pon_equipo(p, nuevas):
    """Cámara y objetivo de la ficha del visor, sacados de las fotos (solo en álbumes que aún no los tienen)."""
    fi = datos(J_FIC); f = fi.get(p + "/index.html")
    if not f or f.get("camara") or not (c := [x for x in nuevas if x["camara"]]):
        return
    cam = collections.Counter(x["camara"] for x in c).most_common(1)[0][0]; obj = collections.Counter(x["objetivo"] for x in c).most_common(1)[0][0]
    o = re.sub(r"(\d)mm F", r"\1 mm f/", obj)
    e = f.pop("edicion"); f.update({"camara": CAMARAS.get(cam, cam), "objetivo": ("Sony " if cam.startswith("ILCE") and re.match("E |FE ", o) else "") + o or "—", "edicion": e}); guarda_fichas(fi)


def anade_fotos(d, avisa=lambda *a: 0):
    p = d["pagina"]; s = lee(pag(p)); rutas = d["rutas"]; ya = {f["k"] for f in fotos(s)}; t = titulo(s)
    car = p.split("/")[-1]; hechas, fallos, repes = [None] * len(rutas), [], 0; n = 0
    with ThreadPoolExecutor(max(2, min(4, os.cpu_count() or 2))) as ex:
        tr = [ex.submit(importa_una, r, car) for r in rutas]
        for i, x in enumerate(tr):
            try:
                hechas[i] = x.result()
            except Aviso as e:
                fallos.append(f"{os.path.basename(rutas[i])}: {e}")
            except Exception as e:
                fallos.append(f"{os.path.basename(rutas[i])}: {type(e).__name__}")
            n += 1; avisa(n, len(rutas))
    man, figs = manifiesto(), figuras(p); nuevas = []
    for f in hechas:
        if not f:
            continue
        if f["k"] in ya:
            repes += 1; continue
        ya.add(f["k"]); man[f["k"]] = [f["w"], f["h"], f["ws"]]; nuevas.append(f)
        figs.append(figura(f, f"{t}, foto {len(figs) + 1}"))
    guarda_manifiesto(man)
    if nuevas:
        pon_figuras(p, figs); pon_equipo(p, nuevas); arregla_portada(p)
    return {"nuevas": len(nuevas), "repetidas": repes, "fallos": fallos}


def arregla_portada(p):
    """La portada de un álbum solo usa fotos que siguen en él (las de un álbum recién creado son prestadas)."""
    if p in paginas_partidos():
        d = datos(J_PAR); x = next(q for q in d["partidos"] if q["pagina"] == p); ks = [f["k"] for f in fotos(lee(pag(p)))]
        if x.get("foto") and x["foto"] not in ks:
            x.pop("foto"); x.pop("encuadre", None); guarda_partidos(d)
        p = FUTBOL
    hay = [k for q in (paginas_partidos() if p == FUTBOL else [p]) for k in (f["k"] for f in fotos(lee(pag(q))))]
    if not hay:
        return
    ks = [k for k in portada(p) if k in hay]
    if len(ks) == len(portada(p)) and len(ks) == min(3, len(hay)):
        return
    ks = (ks + [k for k in hay if k not in ks])[:3]
    cambia_bloques(p, ks=ks)


def ordena(d):
    """Lista completa de fotos del álbum, en orden. Las que falten se quitan."""
    p = d["pagina"]; f = {foto_de(x)["k"]: x for x in figuras(p)}
    ks = [k for k in d["fotos"] if k in f]; fuera = [k for k in f if k not in ks]
    if not ks:
        raise Aviso("Un álbum no puede quedarse sin fotos. Si ya no lo quieres, quita el álbum entero.")
    pon_figuras(p, [f[k] for k in ks]); arregla_portada(p)
    SOBRAN.update(fuera)
    return {"quitadas": len(fuera)}


def pon_alt(d):
    p = d["pagina"]; t = limpio(d["alt"], 180, "Descripción de la foto")
    figs = [re.sub(r'\salt="[^"]*"', lambda m: f' alt="{esc(t)}"', x, count=1) if foto_de(x)["k"] == d["foto"] else x for x in figuras(p)]
    pon_figuras(p, figs)
    q = FUTBOL if p in paginas_partidos() else p
    if d["foto"] in portada(q)[:1]:
        cambia_bloques(q, ks=portada(q))


def pon_portada(d):
    p, k = d["pagina"], d["foto"]
    if p in paginas_partidos():
        j = datos(J_PAR); x = next(q for q in j["partidos"] if q["pagina"] == p); x["foto"] = k; x.pop("encuadre", None); guarda_partidos(j)
        return
    ks = portada(p); ks = [k] + [x for x in ks if x != k]
    hay = [f["k"] for f in fotos(lee(pag(p)))]
    cambia_bloques(p, ks=(ks + [x for x in hay if x not in ks])[:3])


def edita_album(d):
    p = d["pagina"]; s = lee(pag(p))
    if "texto" in d:
        t = limpio(d["texto"], 320, "Descripción"); s = re.sub(r'(<p class="es-le[^"]*">).*?(</p>)', lambda m: m.group(1) + esc(t) + m.group(2), s, count=1, flags=re.S); guarda(pag(p), s)
    if d.get("titulo") and d["titulo"] != titulo(s):
        if "data-panel" not in s:
            raise Aviso("El título de este álbum tiene un diseño propio. Pídele el cambio a Claude.")
        t = limpio(d["titulo"], 28, "Título"); l = lineas(t); viejo = titulo(s)
        s = re.sub(r'<h1 class="es-w.*?</h1>', lambda m: h1(t), s, count=1, flags=re.S)
        ar = re.search(r"--ar:([\d/]+)", s).group(1); base = ancho(t.replace(" ", "")) + 1.1
        st = f"--ar:{ar}" + (f";--k1:{base + .3:.2f};--k2:{max(map(ancho, l)) + .75:.2f}" if len(l) > 1 else f";--k:{base:.2f}")
        s = re.sub(r'<main id="main" tabindex="-1" class="[^"]*" data-panel style="[^"]*">', f'<main id="main" tabindex="-1" class="es al{" al--ba" if cola(t) else ""}" data-panel style="{st}">', s)
        s = re.sub(r"<title>.*?</title>|<meta property=\"og:title\"[^>]*>|<meta name=\"description\"[^>]*>|<meta property=\"og:description\"[^>]*>|<script type=\"application/ld\+json\">.*?</script>", lambda m: m.group(0).replace(esc(viejo), esc(t)), s)
        guarda(pag(p), s); cambia_bloques(p, nombre=t)


def redirige(p, a, nombre):
    shutil.rmtree(p); guarda(p + "/index.html", lee("_herramientas/plantillas/redirige.html").replace("{{A}}", a).replace("{{NOMBRE}}", esc(nombre)))
    j = datos(J_ALB); j["redirigidas"].append(p + "/index.html"); guarda_albumes(j)


def quita_album(d):
    p = d["pagina"]; s = lee(pag(p)); ks = [f["k"] for f in fotos(s)]
    fi = datos(J_FIC); fi.pop(p + "/index.html", None)
    if p in paginas_partidos():
        j = datos(J_PAR)
        if len(j["partidos"]) < 2:
            raise Aviso("Es el único partido. Añade otro antes de quitarlo.")
        j["partidos"] = [x for x in j["partidos"] if x["pagina"] != p]; guarda_partidos(j); guarda_fichas(fi); redirige(p, FUTBOL, "Fútbol"); arregla_portada(FUTBOL)
    else:
        cat = next((c for c in CATEGORIAS if p.startswith(c + "/")), None); j = datos(J_ALB)
        if not cat or p == FUTBOL or not SEC.search(s):
            raise Aviso("Este no se puede quitar desde aquí.")
        if sum(a["pagina"].startswith(cat + "/") for a in j["albumes"]) < 2:
            raise Aviso("Es el único álbum de su sección. Crea otro antes de quitarlo.")
        j["albumes"] = [a for a in j["albumes"] if a["pagina"] != p]; guarda_albumes(j); guarda_fichas(fi)
        for f in ("works/index.html", cat + "/index.html", "index.html"):
            t = lee(f)
            for q in ("article", "li", "ca"):
                if m := bloque(t, p, q):
                    if q == "ca":
                        i = len(re.findall(r'<a class="ca__m"', t[t.rindex('<div class="ca__ti">', 0, m.start()):m.start()]))
                    t = t[:m.start()] + t[m.end():]
                    if q == "ca":
                        t = re.sub(rf'<p class="ca__w[^"]*" data-w="{i}".*?</p>', "", t, count=1, flags=re.S)
            guarda(f, t); renumera(f)
        redirige(p, cat, CATEGORIAS[cat][0])
    for f in (f"assets/og/{p.replace('/', '-')}.jpg",):
        if os.path.exists(f):
            os.remove(f)
    SOBRAN.update(ks)


# ---------- fútbol ----------
def corto(n):
    """«CD Tuilla» -> «Tuilla»: para el título enorme."""
    r = re.sub(r"\b(?:C\.?D\.?|U\.?D\.?|S\.?D\.?|C\.?F\.?|F\.?C\.?|A\.?D\.?|U\.?C\.?|C\.?P\.?|R\.?C\.?|S\.?C\.?|Club|Deportivo|Atlético de|Unión)\b\.?\s*", "", n).strip()
    return r or n


def equipo(d):
    """Crea o cambia un equipo. «archivo»: escudo (PNG, JPG o WebP)."""
    n = limpio(d["nombre"], 30, "Nombre del equipo")
    if not n:
        raise Aviso("Falta el nombre del equipo.")
    j = datos(J_PAR); k = d.get("clave") or next((c for c, e in j["equipos"].items() if e["nombre"].lower() == n.lower()), None) or slug(corto(n)) or slug(n)
    t = limpio(d.get("titulo") or (j["equipos"].get(k) or {}).get("titulo") or corto(n), 14, "Nombre corto")
    j["equipos"][k] = {"nombre": n, "titulo": t, "corto": unicodedata.normalize("NFD", t).encode("ascii", "ignore").decode().upper().replace(" ", "")[:3]}; guarda_partidos(j)
    av = ""
    if d.get("archivo"):
        try:
            im = Image.open(d["archivo"]).convert("RGBA")
        except Exception:
            raise Aviso("No se puede abrir el escudo. Vale PNG, JPG o WebP.")
        a = im.getchannel("A")
        if a.getextrema()[0] > 250:  # sin transparencia: se quita el fondo liso que toca los bordes
            c = [im.getpixel(q)[:3] for q in ((0, 0), (im.width - 1, 0), (0, im.height - 1), (im.width - 1, im.height - 1))]
            if max(max(abs(x - y) for x, y in zip(c[0], q)) for q in c) < 24:
                r = im.convert("RGB"); marca = (1, 254, 3)
                for q in ((0, 0), (im.width - 1, 0), (0, im.height - 1), (im.width - 1, im.height - 1)):
                    ImageDraw.floodfill(r, q, marca, thresh=60)
                dif = ImageChops.difference(r, Image.new("RGB", r.size, marca)).convert("L").point(lambda v: 255 if v else 0); im.putalpha(dif); av = "El escudo no era transparente: le he quitado el fondo. Mira que haya quedado bien."
            else:
                av = "El escudo no tiene fondo transparente. Mejor un PNG sin fondo."
        im = im.crop(im.getchannel("A").getbbox() or (0, 0, *im.size)); im.thumbnail((480, 480), Image.LANCZOS)
        os.makedirs("assets/escudos", exist_ok=True); im.save(f"assets/escudos/{k}.webp", quality=92, alpha_quality=100, method=6)
    return {"clave": k, "aviso": av}


def medidas_partido(j, p):
    a, b = (ancho(j["equipos"][p[x]]["titulo"].replace(" ", "")) + .1 * j["equipos"][p[x]]["titulo"].count(" ") for x in ("local", "visitante")); g = [.54 * len(str(x)) for x in p["goles"]]
    p["k"] = round(a + b + sum(g) + 2.1, 2); p["k2"] = round(max(a + g[0], b + g[1]) + .96, 2)


def partido(d):
    """Partido nuevo, o cambio de datos si lleva «pagina»."""
    j = datos(J_PAR); eq = j["equipos"]
    if d["local"] not in eq or d["visitante"] not in eq or d["local"] == d["visitante"]:
        raise Aviso("Elige dos equipos distintos.")
    try:
        g = [int(x) for x in d["goles"]]; assert all(0 <= x < 100 for x in g)
    except Exception:
        raise Aviso("Pon los goles de los dos equipos.")
    fecha_corta(d["fecha"]); campo, loc = limpio(d["campo"], 40, "Campo"), limpio(d.get("localidad"), 40, "Localidad")
    if not campo:
        raise Aviso("Falta el campo.")
    n = {"local": d["local"], "visitante": d["visitante"], "goles": g, "fecha": d["fecha"], "campo": ", ".join(x for x in (campo, loc) if x), "competicion": limpio(d.get("competicion"), 60, "Competición")}
    A, B = eq[n["local"]]["nombre"], eq[n["visitante"]]["nombre"]; t = f"{A} {g[0]}-{g[1]} {B}"
    if d.get("pagina"):
        x = next(q for q in j["partidos"] if q["pagina"] == d["pagina"]); x.update(n); p = x["pagina"]; viejo = re.search(r"<title>(.*?): fotos", lee(pag(p))).group(1)
        s = lee(pag(p)); guarda(pag(p), s.replace(viejo, esc(t)))
    else:
        p = f"fotografia-deportiva/{slug(A)}-vs-{slug(B)}"
        if os.path.exists(p):
            p += "-" + d["fecha"]
        nombre_libre(p); x = {"pagina": p, **n}; j["partidos"].append(x)
        s = lee("_herramientas/plantillas/partido.html")
        for a, b in {"PAGINA": p, "TITULO": esc(t), "MIGAS": migas([("Inicio", ""), ("Trabajos", "works/"), ("Fotografía deportiva", "fotografia-deportiva/"), ("Fútbol", FUTBOL + "/"), (t, p + "/")])}.items():
            s = s.replace("{{" + a + "}}", b)
        guarda(p + "/index.html", s)
    medidas_partido(j, x); guarda_partidos(j)
    dia = fecha_larga(d["fecha"])
    pon_textos(p, {"desc": f"Fotos del {t} en {campo}, el {dia}, por Ramón Menéndez (ramonvisions): el juego, los gestos y todo lo que ocurre alrededor del campo."})
    fi = datos(J_FIC); v = next((fi[q["pagina"] + "/index.html"] for q in j["partidos"] if q["campo"] == n["campo"] and q["pagina"] + "/index.html" in fi and q["pagina"] != p), None)
    y = fi.get(p + "/index.html", {"edicion": ["Lightroom", "Photoshop"]}); mapa = {k: v[k] for k in ("lugar", "mapa") if k in v} if v else {"lugar": [campo, loc or "Asturias"]}
    if d.get("pagina") and not v and y.get("lugar") and campo.lower() in y["lugar"][0].lower():
        mapa = {k: y[k] for k in ("lugar", "mapa") if k in y}
    y.pop("mapa", None); fi[p + "/index.html"] = {**mapa, **{k: w for k, w in y.items() if k != "lugar"}}; guarda_fichas(fi)
    return {"pagina": p}


# ---------- comprobar, publicar ----------
def git(*a):
    r = subprocess.run([os.environ.get("PANEL_GIT", "git"), "-c", "core.quotepath=off", *a], capture_output=True, creationflags=0x08000000 if os.name == "nt" else 0)
    return r.stdout.decode("utf-8", "replace") if not r.returncode else ""


def construye(_=None):
    vacios = [p for p in [a["pagina"] for a in datos(J_ALB)["albumes"]] + paginas_partidos() if p != FUTBOL and (m := SEC.search(lee(p + "/index.html"))) and not FIG.search(m.group(2))]
    r = subprocess.run([sys.executable, "-X", "utf8", "_herramientas/build.py"], capture_output=True, creationflags=0x08000000 if os.name == "nt" else 0)
    if r.returncode:
        raise Aviso("La web no se ha podido montar: " + r.stderr.decode("utf-8", "replace").strip().split("\n")[-1])
    for k in sorted(SOBRAN):
        if borra_foto(k):
            SOBRAN.discard(k)
    return {"vacios": vacios}


def cambios(_=None):
    """Qué cambia respecto a lo publicado, en frases."""
    tocados = [x[3:].strip('"') for x in git("status", "--porcelain", "-uall").split("\n") if x]; out = []
    antes = {x: git("show", "HEAD:" + x) for x in tocados if x.endswith("/index.html") and not x.startswith("_")}
    n = lambda k, u="foto": f"{k} {u}{'' if k == 1 else 's'}"
    for f, v in antes.items():
        s = lee(f) if os.path.exists(f) else ""
        a, b = fotos(v) if SEC.search(v) else [], fotos(s) if SEC.search(s) else []
        if not SEC.search(v) and not SEC.search(s):
            continue
        if not SEC.search(s):
            out.append({"t": f"Se quita «{titulo(v)}»", "p": f}); continue
        t = titulo(s)
        if not SEC.search(v):
            out.append({"t": f"Nuevo: «{t}», {n(len(b))}", "p": f}); continue
        ka, kb = [x["k"] for x in a], [x["k"] for x in b]; l = []
        if m := len(set(kb) - set(ka)): l.append(f"+{n(m)}")
        if m := len(set(ka) - set(kb)): l.append(f"−{n(m)}")
        if [k for k in ka if k in kb] != [k for k in kb if k in ka]: l.append("otro orden")
        if any(x["alt"] != y["alt"] for x in a for y in b if x["k"] == y["k"]): l.append("descripciones de fotos")
        q = lambda z: re.sub(r"\s+", " ", re.sub(r'<i data-n>\d*</i>|<main[^>]*>', "", "".join(re.findall(r'<h1.*?</h1>|<(?:p|div) class="es-le.*?</(?:p|div)>', z, re.S))))
        if q(v) != q(s): l.append("textos")
        if l: out.append({"t": f"«{t}»: " + ", ".join(l), "p": f})
    par = {q["pagina"]: q for q in json.loads(git("show", "HEAD:" + J_PAR) or '{"partidos":[]}')["partidos"]}
    for q in datos(J_PAR)["partidos"]:
        if q["pagina"] in par and (par[q["pagina"]].get("foto"), ) != (q.get("foto"), ):
            out.append({"t": f"Portada nueva en la ficha de «{titulo(lee(q['pagina'] + '/index.html'))}»", "p": q["pagina"]})
    if "works/index.html" in tocados:
        v, s = antes["works/index.html"], lee("works/index.html")
        for a in datos(J_ALB)["albumes"]:
            x, y = bloque(v, a["pagina"], "article"), bloque(s, a["pagina"], "article"); i = lambda z: re.findall(r'src="/img/([^"]+)"', z.group(0))
            if x and y and i(x) != i(y):
                out.append({"t": f"Portada nueva en «{html.unescape(re.search('<h[23]>(.*?)</h[23]>', y.group(0)).group(1))}»", "p": a["pagina"]})
    for e in [x for x in tocados if x.startswith("assets/escudos/")]:
        c = os.path.splitext(os.path.basename(e))[0]; out.append({"t": f"Escudo de {(datos(J_PAR)['equipos'].get(c) or {}).get('nombre', c)}", "p": e})
    if tocados and not out:
        out.append({"t": "Retoques", "p": ""})
    return {"lista": out, "archivos": len(tocados)}


def og_lista(_=None):
    """Imágenes para compartir que hay que hacer: páginas nuevas o con otra portada u otro título."""
    import og; og = importlib.reload(og); out = []
    tocados = [x[3:].strip('"') for x in git("status", "--porcelain", "-uall").split("\n") if x]
    tr0, tr1 = git("show", "HEAD:works/index.html"), lee("works/index.html")
    for p in [a["pagina"] for a in datos(J_ALB)["albumes"]] + paginas_partidos():
        s = p.replace("/", "-"); f = p + "/index.html"
        if s not in og.P:
            continue
        falta = not os.path.exists(f"assets/og/{s}.jpg")
        x, y = bloque(tr0, p, "article"), bloque(tr1, p, "article")
        otra = bool(x and y and re.findall(r'src="/img/([^"]+)"', x.group(0)) != re.findall(r'src="/img/([^"]+)"', y.group(0)))
        if f in tocados and not falta and not otra:
            v = git("show", "HEAD:" + f); otra = bool(v) and SEC.search(v) is not None and (titulo(v) != titulo(lee(f)) or p in paginas_partidos() and [q["k"] for q in fotos(v)[:3]] != [q["k"] for q in fotos(lee(f))[:3]])
        if falta or otra:
            out.append(s)
    return {"paginas": out, "js": og.JS}


def og_html(d):
    import og
    return {"html": og.html(d["pagina"], *og.P[d["pagina"]])}


ORDENES = {k: globals()[k] for k in ("estado", "album", "nuevo_album", "anade_fotos", "ordena", "pon_alt", "pon_portada", "edita_album", "quita_album", "equipo", "partido", "construye", "cambios", "og_lista", "og_html")}


def servir():
    sys.stdin.reconfigure(encoding="utf-8"); out = sys.stdout; out.reconfigure(encoding="utf-8", newline="\n"); sys.stdout = sys.stderr
    def di(d):
        out.write(json.dumps(d, ensure_ascii=False) + "\n"); out.flush()
    di({"id": 0, "ok": True, "datos": "listo"})
    for l in sys.stdin:
        if not l.strip():
            continue
        q = json.loads(l); i = q["id"]
        try:
            a = (q.get("datos") or {},)
            if q["orden"] == "anade_fotos":
                a += (lambda n, t: di({"id": i, "progreso": [n, t]}),)
            di({"id": i, "ok": True, "datos": ORDENES[q["orden"]](*a)})
        except Aviso as e:
            di({"id": i, "ok": False, "error": str(e)})
        except Exception as e:
            import traceback; traceback.print_exc()
            di({"id": i, "ok": False, "error": f"Algo ha fallado ({type(e).__name__}: {e})."})


if __name__ == "__main__":
    if sys.argv[1:] == ["servir"]:
        servir()
    else:  # a mano: python3 _herramientas/panel.py estado   |   … nuevo_album '{"categoria": …}'
        print(json.dumps(ORDENES[sys.argv[1]](json.loads(sys.argv[2]) if len(sys.argv) > 2 else {}), ensure_ascii=False, indent=1))
