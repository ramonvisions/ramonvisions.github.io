"""Currículum en PDF. Uso: python3 cv.py [actual|web] salida.pdf
El que enlaza Sobre mí es files/zhYvJEOTLeoQndvHxRXtVa8QVs.pdf (no cambiar el nombre).
(Playwright con Chrome, segno, Pillow, numpy y OpenCV; fuentes: npm i @expo-google-fonts/inter @expo-google-fonts/space-grotesk)"""
import base64, io, os, sys, segno
import cv2
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
ESTILO, SALIDA = sys.argv[1], os.path.abspath(sys.argv[2])
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(os.path.dirname(AQUI))
LUZ = [[0x3a, 0x3f, 0x4a], [0x22, 0x26, 0x2e], [0x10, 0x12, 0x16], [0x08, 0x09, 0x0b]]
WEB = "https://ramonvisions.github.io/"
b64 = lambda b, m: f"data:{m};base64," + base64.b64encode(b).decode()
fich = lambda f, m: b64(open(f, "rb").read(), m)
def png(f, w):
    i = Image.open(f).convert("RGBA"); i = i.resize((w, round(w * i.height / i.width)), Image.LANCZOS); b = io.BytesIO(); i.save(b, "PNG"); return b64(b.getvalue(), "image/png")
q = io.BytesIO(); segno.make(WEB, error="m").save(q, kind="svg", dark="#131313", light="#ffffff", border=2, xmldecl=False, omitsize=True, scale=1); QR = b64(q.getvalue(), "image/svg+xml")
F = os.environ.get("FUENTES", f"{AQUI}/node_modules/@expo-google-fonts")
caras = "".join(f"@font-face{{font-family:{n};font-weight:{p};src:url({fich(f'{F}/{r}', 'font/ttf')})}}" for n, p, r in [
    ("IN", 400, "inter/400Regular/Inter_400Regular.ttf"), ("IN", 500, "inter/500Medium/Inter_500Medium.ttf"), ("IN", 600, "inter/600SemiBold/Inter_600SemiBold.ttf"),
    ("SG", 500, "space-grotesk/500Medium/SpaceGrotesk_500Medium.ttf"), ("SG", 600, "space-grotesk/600SemiBold/SpaceGrotesk_600SemiBold.ttf")])

def fila(t, d, f, x):
    return f'<article><div class="row"><h3>{t} <span class="org">· {d}</span></h3><time>{f}</time></div><p>{x}</p></article>'
def sec(n, c):
    return f"<section><h2>{'<i></i>' if ESTILO == 'actual' else ''}{n}.</h2><div>{c}</div></section>"
a = lambda u, t: f'<a href="{u}">{t}</a>'

CUERPO = sec("Perfil", '<p class="lead">Fotógrafo con formación en iluminación, edición de vídeo y motion graphics. Con experiencia en posproducción fotográfica, conciertos y eventos, y en la imagen de un club de fútbol en redes, me muevo con soltura en equipo y detrás de la cámara.</p>') + sec("Experiencia",
    fila("Ayudante de fotografía (prácticas)", "Interfilm, La Felguera", "2025", "Posproducción digital de archivos fotográficos.") +
    fila("Gráficas para redes sociales", "C.F. Rayo Majadahonda", "2021 – 2024", "Gestión de la identidad visual del club y creación de gráficas para redes: entrenamientos, día de partido, alineaciones y marcadores.") +
    fila("Técnico de iluminación (prácticas)", "SIAPRO", "2026", "Montaje y mantenimiento de equipos de iluminación para conciertos y eventos corporativos.")) + sec("Proyectos",
    fila("Herida Férrea", "Reportaje en equipo, CIFP Cislan", "", "Investigación y contactos, grabación, edición de vídeo y audio, y motion graphics en un reportaje sobre el barrio de El Puente (Langreo).") +
    fila("Estelas en Flor", "Exposición fotográfica", "", "Fotografía botánica que experimenta con la luz, el color y el movimiento.") +
    fila("spainformulaone", "Página propia de Fórmula 1", "", "Diseño y publicación de pósters, estadísticas y noticias, con colaboraciones con ElReyGuiri, en su momento la mayor cuenta de F1 en español.")) + sec("Formación",
    fila("T. S. en Iluminación, Captación y Tratamiento de Imagen", "CIFP Cislan", "2025 – actualidad", "Fotografía, cinematografía, diseño de iluminación, etalonaje y posproducción.") +
    fila("Grado Medio en Vídeo Disc-Jockey y Sonido", "CIFP Cislan", "2023 – 2025", "<b>Premio a uno de los mejores expedientes académicos de Langreo</b> 2024/2025. Nota media: 9,67.") +
    fila("Prevención de Riesgos Laborales, nivel básico (50 h)", "IAPRL", "2024", "Instituto Asturiano de Prevención de Riesgos Laborales.")) + sec("Herramientas",
    "<dl><dt>Foto y diseño</dt><dd>Adobe Photoshop, Adobe Lightroom Classic</dd><dt>Vídeo y motion</dt><dd>DaVinci Resolve, Adobe Premiere Pro, Adobe After Effects</dd><dt>Directo</dt><dd>Resolume Arena</dd><dt>Equipo propio</dt><dd>Sony A6700, 18-135 mm y 70-200 mm f/2.8</dd><dt>Idiomas</dt><dd>Español (nativo), inglés (B2)</dd></dl>")
CONTACTO = f'<address class="contact"><div>{a("tel:+34674535779", "674 535 779")}</div><div>{a("mailto:ramonvisions@gmail.com", "ramonvisions@gmail.com")}</div><div>Langreo, Asturias</div><div>{a("https://www.instagram.com/ramonvisions/", "Instagram: @ramonvisions")}</div><div class="wide"><b>Portfolio: {a(WEB, "ramonvisions.github.io")}</b></div></address>'
BASE = f"""{caras}@page{{size:A4;margin:0}}*{{margin:0;padding:0;box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
body{{background:#efefef;font-family:IN,Arial,sans-serif;color:#131313;font-size:8.6pt;line-height:1.38}}.page{{width:210mm;height:297mm;position:relative;overflow:hidden;display:flex;flex-direction:column;background:#efefef}}a{{color:inherit;text-decoration:none}}
main{{flex:1;padding:0 13mm;display:flex;flex-direction:column;justify-content:space-evenly}}section{{display:grid;grid-template-columns:42mm 1fr;border-top:.25mm solid #d3d3d3;padding-top:2.8mm}}
.lead{{font-size:10pt;font-weight:500;letter-spacing:-.012em}}article+article{{margin-top:2.1mm}}.row{{display:flex;justify-content:space-between;gap:4mm;align-items:baseline}}h3{{font-size:9.2pt;font-weight:600;letter-spacing:-.008em}}.org{{font-weight:500}}time{{white-space:nowrap;font-size:8.2pt;color:#555;font-variant-numeric:tabular-nums}}p,dd{{color:#3d3d3d}}
dl{{display:grid;grid-template-columns:27mm 1fr;row-gap:.9mm}}dt{{font-weight:600}}address{{font-style:normal}}.contact{{margin-top:auto;display:grid;grid-template-columns:52mm 1fr;row-gap:.3mm;font-weight:500}}.wide{{grid-column:1/-1}}.contact b{{font-weight:600}}"""
if ESTILO == "actual":
    CSS = BASE + """header{display:flex;justify-content:space-between;padding:10mm 13mm 0;height:84mm;background-image:radial-gradient(#cfcfcf .28mm,transparent .32mm);background-size:5mm 5mm}.id{display:flex;flex-direction:column;height:68mm;width:118mm}.logo{width:27mm}
h1{font-weight:500;font-size:40pt;line-height:.95;letter-spacing:-.05em;margin-top:5mm}.role{font-size:12.5pt;font-weight:500;letter-spacing:-.02em;margin-top:2.5mm}.photo{width:54.4mm;height:68mm;border-radius:2.6mm;object-fit:cover}
h2{font-size:12pt;font-weight:500;letter-spacing:-.035em;line-height:1.1;display:flex;align-items:flex-start;gap:1.3mm}h2 i{width:.34mm;height:3.9mm;background:#131313;transform:skewX(-20deg);margin:.25mm .5mm 0 .4mm}
footer{background:#131313;color:#fff;height:27mm;padding:0 13mm;display:flex;align-items:center;justify-content:space-between}footer strong{font-weight:500;font-size:19pt;letter-spacing:-.04em;display:block;line-height:1.15}footer span{color:#c2c2c2}footer img{width:19mm;height:19mm;border-radius:1.4mm;background:#fff;display:block}"""
    CAB = f'<header><div class="id"><img class="logo" src="{png(f"{RAIZ}/assets/logo-negro.png", 900)}" alt="ramonvisions"><h1>Ramón<br>Menéndez</h1><div class="role">Fotografía y creación audiovisual</div>{CONTACTO}</div><img class="photo" src="{fich(f"{AQUI}/foto.jpg", "image/jpeg")}" alt="Retrato de Ramón Menéndez"></header>'
    PIE = f'<footer><div><strong>Vamos a trabajar.</strong><span>Mira mis fotos, vídeos y diseños en mi portfolio.</span></div><a href="{WEB}"><img src="{QR}" alt="Código QR del portfolio"></a></footer>'
else:
    # Cabecera en una sola imagen. No se recorta el pelo: fuera de la silueta se cambia solo el fondo de estudio de la foto
    # por el de la cabecera y se conserva lo que la foto añade o quita sobre él, así que no se pierde ningún mechón.
    W, H, ALTO = 2480, 1146, 97
    foto = cv2.imread(f"{RAIZ}/img/n9jc0VO4B4hvn7rXDMTeAYSJr8.jpg", 0).astype(np.float32); fh, fw = foto.shape
    m = np.asarray(Image.open(f"{RAIZ}/img/w/n9jc0VO4B4hvn7rXDMTeAYSJr8-corte-1250.webp").split()[3]).astype(np.float32) / 255
    fuera = (cv2.dilate(m, np.ones((61, 61))) < .02).astype(np.float32)          # estudio limpio, lejos del pelo
    kb = lambda a, k: cv2.GaussianBlur(a, (0, 0), k)
    est = kb(foto * fuera, 90) / np.maximum(kb(fuera, 90), 1e-3)                   # luz del estudio, también detrás de la cabeza
    dentro = cv2.erode((m > .6).astype(np.float32), np.ones((9, 9))); dentro = kb(dentro, 7)
    limpia = cv2.fastNlMeansDenoising(foto.astype("uint8"), None, 9, 5, 21).astype(np.float32)
    junto = np.clip(kb(cv2.dilate(m, np.ones((5, 5))), 5), 0, 1); mezcla = limpia * (1 - junto) + foto * junto   # sin grano alrededor, mechones intactos
    cerca = np.clip(kb(cv2.dilate(m, np.ones((61, 61))), 14), 0, 1)
    e = 1.19 * H / fh; tam = (round(fw * e), round(fh * e)); re = lambda a: cv2.resize(a, tam, interpolation=cv2.INTER_AREA)
    y, x = np.mgrid[0:H, 0:W]; d = np.clip(np.hypot((x / W - .72) / .62, (y / H - .62) / .95), 0, 1)
    ps, cs = [0, .4, .76, 1], np.array(LUZ, float)
    lienzo = np.stack([np.interp(d, ps, cs[:, k]) for k in range(3)], -1)
    x0, y0 = W - tam[0] + round(W * .019), round(H * .02); x1, h1 = W - x0, H - y0
    f_, g_, e_, i_, c_ = (re(a)[:h1, :x1, None] for a in (foto, mezcla, est, dentro, cerca)); z = lienzo[y0:, x0:]
    dif = g_ - e_; dif = np.sign(dif) * np.maximum(np.abs(dif) - 1.5, 0) * c_; estudio = z + np.where(dif > 0, dif, dif * z / np.maximum(e_, 1))
    ruido = np.random.default_rng(1).normal(0, 1.1, (H, W, 1)); lienzo += ruido
    lienzo[y0:, x0:] = estudio * (1 - i_) + f_ * i_ + ruido[y0:, x0:] * (1 - c_)
    im = Image.fromarray(np.clip(lienzo, 0, 255).astype("uint8"))
    b = io.BytesIO(); im.save(b, "JPEG", quality=92); FONDO = b64(b.getvalue(), "image/jpeg")
    CSS = BASE + f"""header{{height:{ALTO}mm;padding:11mm 13mm 8.5mm;color:#ededed;background:#08090b url({FONDO}) center/100% 100%;display:flex;flex-direction:column}}.logo{{width:27mm}}
h1{{font:600 58pt/.87 SG;letter-spacing:-.065em;color:#e9e9e9;margin:5mm 0 0 -1.1mm}}.role{{font-size:12.5pt;font-weight:500;letter-spacing:-.02em;margin-top:4mm}}.contact{{width:118mm;color:#d9d9d9}}.contact b{{color:#d2ff02}}
section{{border-color:#cfcfcf}}h2{{font:600 14pt/1 SG;letter-spacing:-.045em}}h3{{font-family:IN}}section:first-child{{border-top:0}}
footer{{background:#08090b;color:#ededed;height:26mm;padding:0 13mm;display:flex;align-items:center;justify-content:space-between}}footer strong{{font:600 27pt/1 SG;letter-spacing:-.055em;display:flex;align-items:center;gap:3mm}}footer svg{{width:8mm;height:8mm;background:#d2ff02;border-radius:1.6mm;padding:2mm;color:#131313}}footer span{{color:#b9b9b9;display:block;margin-top:1.6mm}}footer img{{width:19mm;height:19mm;border-radius:1.6mm;background:#fff;display:block}}"""
    CAB = f'<header><img class="logo" src="{png(f"{RAIZ}/assets/logo-blanco.png", 900)}" alt="ramonvisions"><h1>Ramón<br>Menéndez</h1><div class="role">Fotografía y creación audiovisual</div>{CONTACTO}</header>'
    PIE = f'<footer><div><strong>Vamos a trabajar.<svg viewBox="0 0 16 16"><path d="M3.5 12.5l9-9M5 3.5h7.5V11" fill="none" stroke="currentColor" stroke-width="2.2"/></svg></strong><span>Mira mis fotos, vídeos y diseños en mi portfolio.</span></div><a href="{WEB}"><img src="{QR}" alt="Código QR del portfolio"></a></footer>'
HTML = f'<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Currículum de Ramón Menéndez</title><style>{CSS}</style></head><body><div class="page">{CAB}<main>{CUERPO}</main>{PIE}</div></body></html>'
with sync_playwright() as p:
    n = p.chromium.launch(executable_path=os.environ.get("CHROME", "/usr/bin/google-chrome")); g = n.new_page(viewport={"width": 794, "height": 1123}); g.set_content(HTML); g.evaluate("document.fonts.ready.then(()=>1)"); g.emulate_media(media="print")
    print(ESTILO, g.evaluate("()=>{const m=document.querySelector('main');return {hueco:m.clientHeight,texto:[...m.children].reduce((a,e)=>a+e.offsetHeight,0)}}"))
    g.pdf(path=SALIDA, prefer_css_page_size=True, print_background=True, tagged=True); n.close()
