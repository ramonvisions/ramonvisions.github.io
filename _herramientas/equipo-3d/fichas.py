"""Imágenes de espera de «Mi cámara» (img/3d/pieza-*.webp): cada pieza en su pose de salida, con fondo transparente. Así el 3D aparece sin salto.
Volver a lanzarlo si cambian el modelo, las luces o PIEZAS en piezas-3d.js. Uso: python3 _herramientas/equipo-3d/fichas.py (Playwright y Chrome o Chromium)"""
import base64, functools, http.server, io, os, sys, threading
from PIL import Image
from playwright.sync_api import sync_playwright
RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
class Mudo(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Mudo, directory=RAIZ)); threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    n = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    g = n.new_page(viewport={"width": 1440, "height": 900}, device_scale_factor=2)
    g.goto(f"http://127.0.0.1:{srv.server_port}/mi-equipo/"); g.wait_for_selector(".tri.vivo", state="attached", timeout=180000)
    for i, m in enumerate(["camara", "zoom", "tele"]):
        x, y, l, d = g.evaluate("(i)=>{const s=document.querySelector('.tri'),r=s.piezas.pon(i);return [...r,s.querySelector('canvas').toDataURL('image/png')]}", i)
        im = Image.open(io.BytesIO(base64.b64decode(d.split(",")[1]))).convert("RGBA").crop((round(x), round(y), round(x + l), round(y + l)))
        borde = [im.getchannel("A").crop(c).getextrema()[1] for c in ((0, 0, im.width, 1), (0, im.height - 1, im.width, im.height), (0, 0, 1, im.height), (im.width - 1, 0, im.width, im.height))]
        for w in (900, 480):
            im.resize((w, w), Image.LANCZOS).save(f"{RAIZ}/img/3d/pieza-{m}-{w}.webp", quality=84, method=6)
        print(m, im.size, "toca el borde" if any(borde) else "entera", os.path.getsize(f"{RAIZ}/img/3d/pieza-{m}-900.webp") // 1024, "KB")
    n.close()
