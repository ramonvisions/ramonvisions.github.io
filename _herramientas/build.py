"""Construye la web a partir de las páginas HTML ya existentes (no hace falta nada más que Python 3).

Qué hace en cada página (salvo /redes/ y /presupuestos/, que son independientes):
  1. Pone la cabecera de _partials/cabecera.html y el pie de _partials/pie.html,
     marcando en el menú la sección actual (ACTUAL, abajo).
  2. Carga assets/portada.js y assets/galeria.js solo en las páginas que los usan, y mete
     dentro del HTML el CSS propio de Sobre mí (assets/sobre-mi.css).
  3. Añade ?v=<huella> a los CSS y JS de /assets/ para que, tras publicar, nadie vea versiones viejas.
  4. Mantiene el srcset WebP de cada <img> de img/ al día con img/w/ (ejecuta antes imagenes.py) y pone
     loading="lazy" a todas las fotos salvo la principal de cada página (fetchpriority="high").
  5. Pone en cada página su imagen para compartir (assets/og/, se crean con og.py).
  6. Google Analytics: si _partials/analitica.json tiene un ID ("ga4": "G-XXXXXXXXXX"), añade el aviso de cookies
     (assets/consentimiento.js) y los textos legales que le corresponden. Con el ID vacío no pone nada.
  7. Al final de cada álbum pone el siguiente (SIGUE, abajo) y lleva «Vamos a trabajar» al servicio que corresponde.
  8. Fútbol: escribe las fichas de los partidos y el título de cada uno (_herramientas/partidos.json).
  9. Escribe sitemap.xml con las fotos de cada página y la fecha de su último cambio (_herramientas/sitemap.json).

Uso:  python3 _herramientas/imagenes.py   (solo si hay fotos nuevas)
      python3 _herramientas/build.py
"""
import datetime, glob, hashlib, html, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)

# página -> enlace del menú que se marca como actual
ACTUAL = {"index.html": "/", "works/index.html": "/works", "sobre-mi/index.html": "/sobre-mi",
          "mi-equipo/index.html": "/mi-equipo", "contacto/index.html": "/contacto"}
EXCLUIR = {"redes/index.html", "presupuestos/index.html", "surco/privacidad/index.html"}

# álbumes en el orden de Trabajos: página, nombre (con | si va en dos líneas en el móvil), foto, --k (ancho del nombre en em), servicio de Contacto
ALBUMES = json.load(open("_herramientas/albumes.json"))
SIGUE = [(a["pagina"], a["nombre"], a["foto"], a["k"] + (";--k2:" + a["k2"] if "k2" in a else ""), a["servicio"]) for a in ALBUMES["albumes"]]
EXCLUIR |= set(ALBUMES["redirigidas"])

cab = open("_partials/cabecera.html").read().strip()
pie = open("_partials/pie.html").read().strip()
man = json.load(open("img/w/manifest.json")) if os.path.exists("img/w/manifest.json") else {}


FICHAS = json.load(open("_herramientas/visor/fichas.json"))
PARTIDOS = json.load(open("_herramientas/partidos.json"))
for _p in PARTIDOS["partidos"]:
    _p["competicion"] = _p["competicion"].replace("jornada ", "jornada\u00a0")  # el número no se queda solo en otra línea
FUTBOL = "fotografia-deportiva/futbol"
PAGPAR = [p["pagina"] for p in PARTIDOS["partidos"]]
WEB = "https://ramonvisions.github.io/"

# Google Analytics 4: textos legales sin él y con él. En el HTML van entre <!--ga:clave--> y <!--/ga-->
GA = json.load(open("_partials/analitica.json"))["ga4"].strip()
if GA and not re.fullmatch(r"G-[A-Z0-9]{6,12}", GA):
    raise SystemExit("El ID de _partials/analitica.json tiene que ser como G-XXXXXXXXXX")
TEXTOS = {
    "cookies-propias": ("Esta web no usa cookies de análisis ni de publicidad.",
                        "Las cookies de análisis solo se usan si las aceptas, y no hay cookies de publicidad. Tu respuesta al aviso se guarda en tu navegador (almacenamiento local «rv-consentimiento-analitica», propio, 12 meses) para no volver a preguntarte."),
    "cookies-menu": ("", '<a href="#que-usa-solo-si-aceptas-google-analytics">Qué usa solo si aceptas: Google Analytics</a>'),
    "cookies-lista": ("", f"""<h2 id="que-usa-solo-si-aceptas-google-analytics">Qué usa solo si aceptas: Google Analytics</h2><p>Google Analytics me dice cuánta gente entra en la web, desde qué país, con qué dispositivo, qué páginas ve y qué hace en ellas: hasta dónde baja, si descarga un archivo, si pulsa un enlace o si envía el formulario (nunca lo que escribe). No se carga nada de Google hasta que pulsas «Aceptar» en el aviso.</p><p>_ga · distinguir a un visitante de otro · 13 meses · de Google, guardada en esta web.</p><p>_ga_{GA[2:]} · mantener el estado de la visita · 13 meses · de Google, guardada en esta web.</p>"""),
    "cookies-boton": ("", ' <button class="btn" type="button" data-cookies>Cambiar mi respuesta sobre Google Analytics</button>'),
    "privacidad": ("No uso herramientas de análisis ni cookies de seguimiento.",
                   'Si lo aceptas en el aviso de cookies, uso Google Analytics para saber cuánta gente visita la web, qué páginas ve y qué pulsa. No recibe lo que escribes en el formulario. Base legal: tu consentimiento (art. 6.1.a RGPD), que puedes retirar cuando quieras en la <a href="/cookies">Política de cookies</a>. Google Ireland Limited trata esos datos por encargo mío y los guarda 14 meses como máximo.'),
}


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


def fecha(iso):
    """2026-12-06 -> ('Domingo, 6 de diciembre de 2026', '6 de diciembre de 2026')"""
    d = datetime.date.fromisoformat(iso)
    m = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split()[d.month - 1]
    c = f"{d.day} de {m} de {d.year}"
    return "Lunes Martes Miércoles Jueves Viernes Sábado Domingo".split()[d.weekday()] + ", " + c, c


def equipos(p):
    return [PARTIDOS["equipos"][p[k]] for k in ("local", "visitante")]


def escudo(k):
    if os.path.exists(f"assets/escudos/{k}.webp"):
        return f'<img src="/assets/escudos/{k}.webp" alt="" width="100" height="120">'
    return ('<svg viewBox="0 0 100 110"><path d="M8 11q22 7 42-5 20 12 42 5v46c0 26-20 39-42 48C28 96 8 83 8 57z"/>'
            f'<text x="50" y="62" text-anchor="middle">{PARTIDOS["equipos"][k]["corto"]}</text></svg>')


def signo(p, i):
    g, o = p["goles"][i], p["goles"][1 - i]
    return "ga" if g > o else "pe" if g < o else "em"


def partidos():
    """/fotografia-deportiva/futbol/: una ficha rectangular por partido; al pulsarla se abren sus fotos."""
    out = []
    for n, p in enumerate(PARTIDOS["partidos"]):
        a, b = equipos(p)
        v = open(p["pagina"] + "/index.html").read()
        fs = re.findall(r'<figure.*?\ssrc="/img/([^"]+)"', v, re.S)
        k = p.get("foto") or (fs[0] if fs else next(x[2] for x in SIGUE if x[0] == FUTBOL))  # sin fotos todavía: la de Fútbol
        pri = 'loading="lazy"' if n else 'fetchpriority="high"'
        gol = lambda i: f'<b class="{signo(p, i)}" style="--g:{p["goles"][i]}"><i>' + "".join(f"<u>{x}</u>" for x in range(p["goles"][i] + 1)) + "</i></b>"
        eq = lambda c, e: f'<span class="pt__e"><span class="pt__s">{escudo(p[c])}</span><strong>{e["nombre"]}</strong></span>'
        out.append(f'<a class="pt" href="/{p["pagina"]}">'
                   f'<span class="pt__d"><time datetime="{p["fecha"]}">{fecha(p["fecha"])[0]}</time>'
                   f'<span class="pt__m">{eq("local", a)}<span class="sr-only">{p["goles"][0]}–{p["goles"][1]}</span><span class="pt__r" aria-hidden="true">{gol(0)}<span>–</span>{gol(1)}</span>{eq("visitante", b)}</span>'
                   f'<span class="pt__p"><span>{p["campo"]}<br>{p["competicion"]}</span><span class="btn">Ver {len(fs)} fotos</span></span></span>'
                   f'<span class="pt__f"><img {pri} src="/img/{k}" alt="" width="{man[k][0]}" height="{man[k][1]}" style="object-position:{p.get("encuadre", "50% 40%")}" sizes="(max-width: 809px) 66vw, 48vw"></span></a>')
    return "\n".join(out)


def partido(s, f):
    """Página de un partido: el título enorme es el propio marcador, y arriba van los escudos, la fecha y el campo."""
    p = next(x for x in PARTIDOS["partidos"] if x["pagina"] == os.path.dirname(f))
    a, b = equipos(p)
    n = iter(range(99))
    let = lambda t, c="": "".join(f'<b aria-hidden="true"{f" class={chr(34)}{c}{chr(34)}" if c else ""} style="--n:{next(n)}">{x}</b>' for x in t)
    h = (f'<h1 class="es-w w2 es-w--p" aria-label="{a["nombre"]} {p["goles"][0]}–{p["goles"][1]} {b["nombre"]}"><span>{let(a["titulo"])}{let([p["goles"][0]], "go " + signo(p, 0))}{let("–", "gu")}</span>'
         f'<span>{let([p["goles"][1]], "go " + signo(p, 1))}{let(b["titulo"])}</span><small class="es-s"><i data-n></i></small></h1>')
    s = re.sub(r'<h1 class="es-w.*?</h1>', lambda m: h, s, count=1, flags=re.S)
    d = (f'<div class="es-le pt-d"><span aria-hidden="true">{escudo(p["local"])}{escudo(p["visitante"])}</span><p><time datetime="{p["fecha"]}">{fecha(p["fecha"])[1]}</time><br>{p["campo"]}<br>{p["competicion"]}</p></div>')
    s = re.sub(r'<p class="es-le">.*?</p>|<div class="es-le pt-d">.*?</div>', lambda m: d, s, count=1, flags=re.S)
    return re.sub(r'(<main[^>]*style=")[^"]*', lambda m: f'{m.group(1)}--ar:3/4;--k1:{p["k"]};--k2:{p["k2"]}', s, count=1)


def fichas(s, f):
    """Visor: data-ficha en la galería (_herramientas/visor/fichas.json) y data-p con los parámetros en cada foto."""
    d = dict(FICHAS[f])
    d.update({"fecha": fecha(p["fecha"])[1] for p in PARTIDOS["partidos"] if p["pagina"] == os.path.dirname(f)})
    a = html.escape(json.dumps(d, ensure_ascii=False, separators=(",", ":")), quote=True)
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
        z = "(max-width: 809px) 62vw, 47vw" if c else "(max-width: 809px) 33vw, 24vw"  # en el móvil se pide 2/3 del ancho real: con pantallas 3x sobra nitidez y pesa la mitad
        x = re.sub(r'(<img\b[^>]*?\ssizes=")[^"]*"', lambda k: f'{k.group(1)}{z}"', x)
        return x.replace("<figure", f'<figure class="{c}"', 1) if c else x
    return re.sub(r"<figure.*?</figure>", fig, s, flags=re.S)



def enteros(s, f):
    """Diseño gráfico: un diseño con otra forma que su hueco (los cuadrados de spainformulaone) se enseña entero, con su propio color desenfocado alrededor, para no cortarle el texto."""
    ar = re.search(r'<main[^>]*--ar:(\d+)/(\d+)', s)
    def fig(m):
        x = re.sub(r' data-en style="[^"]*"', "", m.group(0))
        k = re.search(r'<img\b[^>]*?\ssrc="/img/([^"?]+)\.\w+"[^>]*?\swidth="(\d+)" height="(\d+)"', x)
        if not k or not ar or not f.startswith("diseno-grafico/"):
            return x
        a = int(k.group(2)) / int(k.group(3)) / (int(ar.group(1)) / int(ar.group(2)))
        return x if min(a, 1 / a) > .92 else x.replace("<img ", f'<img data-en style="--en:url(/img/amb/{k.group(1)}.webp)" ', 1)
    return re.sub(r"<figure.*?</figure>", fig, s, flags=re.S)


def huella(path):
    return hashlib.sha1(open(path, "rb").read()).hexdigest()[:8]


def siguiente(n):
    """Bloque final de un álbum: el nombre del siguiente, enorme, detrás de su foto."""
    p, w, k, kk, _ = SIGUE[(n + 1) % len(SIGUE)]  # el último partido lleva al álbum que sigue a Fútbol
    b = os.path.splitext(k)[0]
    c = ("" if not re.search("[gjpqy]", w) else " ba") + (" w2" if "|" in w else "")
    t = "Siguiente álbum" if p.startswith("foto") else "Siguiente proyecto"
    pal = "".join(f"<span>{x}</span>" for x in w.split("|"))
    ancha = man[k][0] > man[k][1]
    return (f'<a class="sg{" sg--a" if ancha else ""}" href="/{p}" style="--k:{kk}"><i class="sg__am" aria-hidden="true" style="background-image:url(/img/amb/{b}.webp)"></i>'
            f'<span class="sg__c"><small>{t}</small> <strong class="sg__w{c}">{pal}</strong></span>'
            f'<img loading="lazy" src="/img/{k}" alt="" width="{man[k][0]}" height="{man[k][1]}" sizes="(max-width: 809px) 52vw, 40vw"></a><a class="sg-t" href="/works">Todos los trabajos</a>')


def compartir(s, f):
    """Imagen que sale al compartir la página en WhatsApp, Instagram, X… (assets/og/, og.py)."""
    k = "inicio" if f == "index.html" else os.path.dirname(f).replace("/", "-")
    if not os.path.exists(f"assets/og/{k}.jpg"):
        if "assets/og" not in s:  # Estelas en Flor ya lleva la suya
            return s
        k = "inicio"
    u = f"{WEB}assets/og/{k}.jpg"
    t = re.search(r'<meta property="og:title" content="([^"]*)"', s)
    s = re.sub(r'<meta property="og:image:(?:width|height|alt)"[^>]*>', "", s)
    s = re.sub(r'<meta property="og:image" content="[^"]*">', lambda m: f'<meta property="og:image" content="{u}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="{t.group(1) if t else "ramonvisions"}">', s, count=1)
    return re.sub(r'<meta name="twitter:image" content="[^"]*">', lambda m: f'<meta name="twitter:image" content="{u}">', s, count=1)


def analitica(s):
    s = re.sub(r"<!--ga:([\w-]+)-->.*?<!--/ga-->", lambda m: f"<!--ga:{m.group(1)}-->{TEXTOS[m.group(1)][bool(GA)]}<!--/ga-->", s, flags=re.S)
    s = re.sub(r'<script src="/assets/consentimiento\.js[^>]*></script>', "", s)
    if GA:
        s = re.sub(r'(<script src="/assets/app\.js(?:\?v=\w+)?" defer></script>)', lambda m: f'{m.group(1)}<script src="/assets/consentimiento.js" data-ga="{GA}" defer></script>', s, count=1)
    return s


def sitemap(fs):
    """Solo páginas indexables. La fecha cambia cuando cambia el contenido (título, descripción o <main>), no con cada publicación."""
    reg = "_herramientas/sitemap.json"
    v = json.load(open(reg)) if os.path.exists(reg) else {}
    hoy, n, out = datetime.date.today().isoformat(), {}, []
    for f in fs:
        s = open(f).read()
        if f == "404.html" or re.search(r'name="robots" content="[^"]*noindex', s):
            continue
        c = "".join(re.findall(r'<title>.*?</title>|<meta name="description"[^>]*>|<main.*?</main>', s, re.S))
        h = hashlib.sha1(re.sub(r"\?v=\w+", "", c).encode()).hexdigest()[:12]
        k = "" if f == "index.html" else os.path.dirname(f) + "/"
        n[k] = v[k] if v.get(k, [""])[0] == h else [h, hoy]
        im = list(dict.fromkeys(re.findall(r'<figure.*?\ssrc="/(img/[^"?]+\.(?:jpg|jpeg|png))"', s, re.S)))
        out.append(f"  <url><loc>{WEB}{k}</loc><lastmod>{n[k][1]}</lastmod>" + "".join(f"<image:image><image:loc>{WEB}{i}</image:loc></image:image>" for i in im) + "</url>")
    open("sitemap.xml", "w", newline="\n").write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' + "\n".join(out) + "\n</urlset>\n")
    json.dump(n, open(reg, "w", newline="\n"), indent=0)
    return len(out)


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
    n = next((i for i, x in enumerate(SIGUE) if x[0] == (FUTBOL if os.path.dirname(f) in PAGPAR else os.path.dirname(f))), None)
    p = pie
    if n is not None:
        s = re.sub(r'<section class="es-ci">.*?</section>|<a class="sg".*?</a>(?:<a class="sg-t".*?</a>)?|<a class="sg .*?</a>(?:<a class="sg-t".*?</a>)?', lambda m: siguiente(n), s, count=1, flags=re.S)
        if SIGUE[n][4]:
            u = f'href="/contacto#{SIGUE[n][4]}"'
            h, p = h.replace('hdr__cta" href="/contacto"', f'hdr__cta" {u}').replace('nav__ha" href="/contacto"', f'nav__ha" {u}'), p.replace('<h2><a href="/contacto"', f"<h2><a {u}")
    if 'class="es-ci"' in s or f.startswith("contacto/"):
        p = re.sub(r"<h2>.*?</h2>\n?", "", p, count=1, flags=re.S)  # ya hay una llamada justo encima (o es la propia página de contacto)
    if f.startswith("contacto/"):
        h = re.sub(r'<a class="nav__ha".*?</a>', "", h, count=1)
    s = re.sub(r'<header class="hdr">.*?</header>', lambda m: h, s, count=1, flags=re.S)
    s = re.sub(r'<footer class="ftr">.*?</footer>', lambda m: p, s, count=1, flags=re.S)
    # 2. scripts por página
    necesita = {"marca.js": 'class="ftr"' in s,
                "portada.js": bool(re.search(r'class="intro-wrap', s)),
                "galeria.js": bool(re.search(r'class="[^"]*\b(masonry|strip)\b', s)),
                "regla.js": "data-rg=" in s,
                "fichas.js": bool(re.search(r'<main[^>]*class="[^"]*\bwk\b|<section class="ca ca--(?!t\b)', s))}
    for js, si in necesita.items():
        tag = f'<script src="/assets/{js}" defer></script>'
        s = re.sub(rf'<script src="/assets/{re.escape(js)}(\?v=\w+)?" defer></script>', "", s)
        if si:
            s = re.sub(r'(<script src="/assets/efectos\.js(?:\?v=\w+)?" defer></script>)', lambda m: m.group(1) + tag, s, count=1)
    # 2a. visor de fotos: su CSS solo en las galerías, y las fichas de cada álbum
    if necesita["galeria.js"] and 'data-src="/assets/visor.css"' not in s:
        s = s.replace("</head>", '<style data-src="/assets/visor.css"></style></head>', 1)
    if necesita["regla.js"] and 'data-src="/assets/regla.css"' not in s:
        s = s.replace("</head>", '<style data-src="/assets/regla.css"></style></head>', 1)
    if necesita["fichas.js"] and 'data-src="/assets/fichas.css"' not in s:
        s = s.replace("</head>", '<style data-src="/assets/fichas.css"></style></head>', 1)
    if f in FICHAS:
        s = fichas(s, f)
    if os.path.dirname(f) in PAGPAR:
        s = partido(s, f)
    if f == FUTBOL + "/index.html":
        s = re.sub(r'(<section class="pts"[^>]*>).*?(</section>)', lambda m: f"{m.group(1)}\n{partidos()}\n{m.group(2)}", s, count=1, flags=re.S)
    if re.search(r'<main[^>]*class="[^"]*\bal\b', s) and 'class="wrap masonry"' in s:
        s = enteros(mosaico(s), f)
    # 2b. CSS pequeño de una sola página: va dentro del HTML (<style data-src="/assets/x.css">) y no bloquea con otra petición
    s = re.sub(r'<link rel="stylesheet" href="/assets/(sobre-mi\.css)(?:\?v=\w+)?">', lambda m: f'<style data-src="/assets/{m.group(1)}"></style>', s)
    s = re.sub(r'<style data-src="/assets/([\w\-]+\.css)">.*?</style>', lambda m: f'<style data-src="/assets/{m.group(1)}">{open("assets/" + m.group(1)).read().strip()}</style>', s, flags=re.S)
    # 2c. Trabajos: número de fotos de cada álbum
    def cuenta(m):
        n = sum(len(re.findall(r'<img\b[^>]*\ssrc="/img/', re.search(r'<section class="wrap masonry".*?</section>', open(x + "/index.html").read(), re.S).group(0))) for x in (PAGPAR if m.group(1) == FUTBOL else [m.group(1)]))
        u = m.group(2)
        t = m.group(3)
        return f'<{t} data-cuenta="{m.group(1)}" data-unidad="{u}">{n} {u if n == 1 else u + ("es" if u == "cartel" else "s")}</{t.split()[0]}>'
    s = re.sub(r'<(?=(?:p class="tr__n"|small) data-cuenta="([^"]+)" data-unidad="([^"]+)")(p class="tr__n"|small)[^>]*>.*?</(?:p|small)>', cuenta, s)
    s = re.sub(r'<i data-n>\d*</i>', lambda m: f'<i data-n>{len(re.findall("<figure", s))}</i>', s)
    s = analitica(compartir(s, f))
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
        open(f, "w", newline="\n").write(s)
        return True
    return False


if __name__ == "__main__":
    try:
        import sys; sys.path.insert(0, "_herramientas"); from ambientes import crea; crea(man)  # fondos desenfocados de las fotos nuevas
    except ImportError:
        pass
    fs = [f for f in sorted(x.replace(os.sep, "/") for x in glob.glob("**/*.html", recursive=True)) if not f.startswith("_") and f not in EXCLUIR]
    cambios = [f for f in fs if pagina(f)]
    for _ in range(2):  # los contadores de Trabajos y la portada dependen de los álbumes: se repasa hasta que nada cambia
        cambios += [f for f in fs if pagina(f) and f not in cambios]
    print(f"{len(fs)} páginas, {len(cambios)} actualizadas, {sitemap(fs)} en el sitemap, Analytics {GA or 'sin ID'}")
