"""Imágenes para compartir (WhatsApp, Instagram, X…): crea assets/og/<página>.jpg de 1200×630 con el mismo estilo que la web.

Hace falta Playwright con Chrome. Solo hay que volver a lanzarlo si cambia el título o las fotos de una página.
Uso:  python3 _herramientas/og.py [página …]      build.py pone después cada imagen en su página.
"""
import http.server, os, sys, threading

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TRIO = ["a2wOhOc6RPDz1ayjRJpuqkkRV4", "4VQ9weTyOGZoA6oK48LG5vX8Ck", "qEcdehY52a5rBY7ckJnTrWN70B8"]
# página: (palabra, texto pequeño, fotos: izquierda, centro, derecha)
P = {
    "inicio": ("Otra mirada", "Fotografía y vídeo en Asturias", TRIO),
    "sobre-mi": ("Ramón", "Fotógrafo en Langreo, Asturias", ["8MU43L3hVoSPl9hfiPu9yuovL7Y", "7oP2cOtoWBjtFlo4AUkEf0ssDU", "rodajes/01"]),
    "works": ("Trabajos", "Fotografía, diseño gráfico y vídeo", TRIO),
    "mi-equipo": ("Mi equipo", "Sony A6700, 18-135 y 70-200 mm", "/img/a6700-18-135.webp"),
    "contacto": ("Hola", "¿Necesitas fotos, vídeo o diseño? Escríbeme", "chat"),
    "fotografia-deportiva": ("Deportiva", "Fotografía deportiva en Asturias", []),
    "fotografia-de-eventos": ("Eventos", "Fotografía de eventos en Asturias", []),
    "diseno-grafico": ("Diseño", "Pósters, carteles y diseño para redes", []),
    "proyectos-audiovisuales": ("Audiovisual", "Reportajes y piezas en vídeo", ["AiZ9f7SFUd8Qqp2IpdFApenAYJg"]),
    "fotografia-deportiva-futbol": ("Fútbol", "Partidos de fútbol en Asturias", ["a2wOhOc6RPDz1ayjRJpuqkkRV4", "ELtofETHcQB4XMKwQLiEJmWNMcI", "DlW0jwVkrHWzMdokpdsAUE"]),
    "fotografia-deportiva-cd-tuilla-vs-tineo": ("Tuilla 4–1 Tineo", "6 de diciembre de 2026", []),
    "fotografia-deportiva-hurbax": ("Hurbax", "Competición de fitness en Gijón", []),
    "fotografia-de-eventos-conciertos": ("Conciertos", "Fotografía de conciertos en Asturias", []),
    "fotografia-de-eventos-rodajes": ("Rodajes", "Fotografía de rodaje y detrás de cámaras", []),
    "fotos-en-estudio": ("Estudio", "Fotografía en estudio en Asturias", []),
    "diseno-grafico-posters-deportivos": ("Pósters", "Fórmula 1, fútbol, tenis y música", []),
    "diseno-grafico-rayo-majadahonda": ("Rayo Majadahonda", "Rebranding 2024-2025", []),
    "diseno-grafico-spainformulaone": ("F1", "Diseños para spainformulaone", []),
    "herida-ferrea": ("Herida Férrea", "Reportaje social en Langreo", ["AiZ9f7SFUd8Qqp2IpdFApenAYJg"]),
    "proyectos-audiovisuales-entrevista-pelayo-del-dago": ("El Polígrafo", "Entrevista de ficción", ["audiovisual/entrevista-pelayo"]),
    "proyectos-audiovisuales-trafico-de-apuntes": ("Tráfico de apuntes", "Noticia de ficción", ["audiovisual/trafico-de-apuntes"]),
}
# álbumes y partidos creados con el Panel: su nombre y las tres primeras fotos
def _nuevas():
    import json, re
    lee = lambda f: open(os.path.join(ROOT, *f.split("/")), encoding="utf-8").read()
    j = json.loads(lee("_herramientas/partidos.json")); e = j["equipos"]
    for a in json.loads(lee("_herramientas/albumes.json"))["albumes"]:
        k = a["pagina"].replace("/", "-")
        if k not in P:
            t = re.search(r'<p class="es-le[^"]*">(.*?)</p>', lee(a["pagina"] + "/index.html"), re.S)
            P[k] = (a["nombre"].replace("|", ""), t.group(1) if t and len(t.group(1)) < 60 else "ramonvisions", [])
    for p in j["partidos"]:
        k = p["pagina"].replace("/", "-"); y, m, d = p["fecha"].split("-")
        P.setdefault(k, (f'{e[p["local"]]["titulo"]} {p["goles"][0]}–{p["goles"][1]} {e[p["visitante"]]["titulo"]}', f"{int(d)}/{int(m)}/{y}", []))


_nuevas()
CSS = """*{box-sizing:border-box;margin:0}@font-face{font-family:SG;src:url(/fonts/space-grotesk-latin-wght-normal.woff2);font-weight:300 700}@font-face{font-family:IN;src:url(/fonts/inter-latin-wght-normal.woff2);font-weight:100 900}
body{width:1200px;height:630px;overflow:hidden;position:relative;background:radial-gradient(ellipse 60% 76% at 50% 62%,#3a3f4a 0,#22262e 42%,#101216 76%,#08090b 100%);color:#ededed}
.am{position:absolute;inset:-12%;background:center/cover;opacity:.9}.am+i{position:absolute;inset:0;background:radial-gradient(ellipse 70% 90% at 50% 50%,rgba(8,9,11,0),rgba(8,9,11,.72))}
.w{position:absolute;left:0;right:0;text-align:center;font:600 100px/1 SG;letter-spacing:-.06em;white-space:nowrap;color:#e4e4e4}
.f{position:absolute;top:var(--y);height:var(--h);aspect-ratio:var(--ar,.75);object-fit:cover;border-radius:16px;box-shadow:0 30px 70px -16px rgba(0,0,0,.8);left:50%;transform:translateX(-50%)}
.b{transform:translate(-128%,9%) rotate(-7deg) scale(.86)}.c{transform:translate(28%,9%) rotate(7deg) scale(.86)}
.g{position:absolute;inset:auto 0 0;height:190px;background:linear-gradient(rgba(8,9,11,0),rgba(8,9,11,.94) 78%)}
.l{position:absolute;left:52px;bottom:44px;width:172px}.t{position:absolute;right:52px;bottom:46px;font:500 27px/1.2 IN;letter-spacing:-.018em;text-align:right}"""


def fotos(slug):
    """Las tres primeras fotos del álbum, o la portada de cada álbum en las categorías."""
    import re
    for d, _, fs in os.walk(ROOT):
        if "index.html" in fs and os.path.relpath(d, ROOT).replace(os.sep, "-") == slug:
            s = open(d + "/index.html", encoding="utf-8").read()
            r = re.findall(r'<img class="a"[^>]*\ssrc="/img/([^"]+)\.\w+"', s) or re.findall(r'<figure.*?\ssrc="/img/([^"]+)\.\w+"', s, re.S)
            r = r[:3]
            return [r[1], r[0], r[2]] if len(r) == 3 else r
    return []


def html(slug, w, t, f):
    f = f or fotos(slug)
    if f == "chat":
        am, img = "", """<div class="m"><p class="tu">Busco fotógrafo para un partido.</p><p>¡Hola! ¿Qué deporte es y dónde se juega?</p></div><style>.w{color:rgba(228,228,228,.2)}.m{position:absolute;left:50%;top:236px;width:860px;margin-left:-430px;display:flex;flex-direction:column;gap:20px}
.m p{align-self:flex-start;padding:24px 34px 27px;border-radius:40px 40px 40px 11px;background:#f1f1ef;color:#131313;font:500 41px/1.2 SG;letter-spacing:-.03em}.m .tu{align-self:flex-end;border-radius:40px 40px 11px 40px;background:#d2ff02}</style>"""
    elif isinstance(f, str):
        am, img = "", f'<img src="{f}" style="position:absolute;left:50%;top:248px;width:560px;transform:translateX(-50%);filter:drop-shadow(0 30px 40px rgba(0,0,0,.6))">'
    else:
        c = f[1] if len(f) == 3 else f[0]
        am = f'<div class="am" style="background-image:url(/img/amb/{c}.webp)"></div><i></i>'
        cl = {1: ["a"], 2: ["b2", "c2"], 3: ["b", "a", "c"]}[len(f)]
        o = [0, 2, 1] if len(f) == 3 else range(len(f))
        img = "".join(f'<img class="f {cl[k]}" src="/img/{f[k]}.jpg">' for k in o) + "<style>.b2{transform:translate(-94%,3%) rotate(-5deg)}.c2{transform:translate(-6%,3%) rotate(5deg)}</style>"
        if len(f) == 1 and (slug == "herida-ferrea" or slug.startswith("proyectos-audiovisuales")):
            img += "<style>.f{--ar:1.5;--h:400px}</style>"
    return f'<!doctype html><base href="/"><style>{CSS}</style><body style="--y:236px;--h:440px">{am}<p class="w">{w}</p>{img}<div class="g"></div><img class="l" src="/assets/logo-blanco-720.webp"><p class="t">{t}</p>'


# la palabra se ajusta a 1080 px de ancho (250 px de alto como mucho) y se apoya en la foto; con g, j, p, q o y queda por encima
JS = """async()=>{await document.fonts.load('600 100px SG');await document.fonts.load('500 27px IN');await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));
const w=document.querySelector('.w'),r=document.createRange();r.selectNodeContents(w);const a=r.getBoundingClientRect().width/100,t=w.textContent,ba=/[gjpqy]/.test(t),alto=ba?200:226,fs=Math.min(1080/a,alto/(ba?.93:.72));w.style.fontSize=fs+'px';
const y=document.querySelector('.f')?236:document.querySelector('.m')?330:270;const base=ba?y-.2*fs:y+.07*fs;w.style.top=(base-.846*fs)+'px';return [t,Math.round(fs),Math.round(base-.71*fs)]}"""

if __name__ == "__main__":
    from playwright.sync_api import sync_playwright
    class H(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
        def log_message(self, *a): pass
        def do_GET(self):
            if self.path.startswith("/__og/"):
                s = self.path[6:]; b = html(s, *P[s]).encode()
                self.send_response(200); self.send_header("Content-Type", "text/html; charset=utf-8"); self.end_headers(); self.wfile.write(b)
            else:
                super().do_GET()
    sv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H)
    threading.Thread(target=sv.serve_forever, daemon=True).start()
    os.makedirs(ROOT + "/assets/og", exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get("CHROME", "/usr/bin/google-chrome"))
        g = b.new_page(viewport={"width": 1200, "height": 630})
        for s in sys.argv[1:] or P:
            g.goto(f"http://127.0.0.1:{sv.server_port}/__og/{s}")
            print(s, g.evaluate(JS))
            g.wait_for_timeout(150)
            g.screenshot(path=f"{ROOT}/assets/og/{s}.jpg", type="jpeg", quality=84)
        b.close()
