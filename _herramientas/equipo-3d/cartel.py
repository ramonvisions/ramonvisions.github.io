"""Imagen de espera de «Mi equipo»: dibuja la cámara 3D en su postura inicial y la guarda en img/3d/a6700-{alto,ancho}-*.webp.
Se ve al instante mientras se descarga el modelo, justo donde después aparece el 3D (función «cartel» de equipo-3d.js).
Uso: python3 _herramientas/equipo-3d/cartel.py   con la web servida en localhost:8123 (Playwright y Chrome). Copia después los porcentajes que imprime en equipo-3d.css."""
import base64, io, os
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("CHROME", "/usr/bin/google-chrome"), args=["--no-sandbox", "--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    for n, w, h, d0, anchos in (("alto", 780, 1688, 1.45, (420, 760)), ("ancho", 1440, 900, .8, (640, 1200))):
        g = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=2)
        g.goto(os.environ.get("WEB", "http://localhost:8123") + "/mi-equipo/"); g.wait_for_function("document.querySelector('.e3.vivo')", timeout=90000)
        u, v = g.evaluate("()=>{const s=document.querySelector('.e3');s.e3.gira(-.4);s.e3.paso(0);return [s.querySelector('canvas').toDataURL('image/png'),s.e3.vista()]}")
        im = Image.open(io.BytesIO(base64.b64decode(u.split(",")[1]))).convert("RGBA"); e = im.height / v["H"]
        lado = v["H"] * d0 / v["d"] * e; cx, cy = (.5 + v["ox"]) * v["W"] * e, (.5 - v["oy"]) * v["H"] * e
        x0, y0, x1, y1 = im.getchannel("A").point(lambda a: 255 * (a > 4)).getbbox()
        rec = im.crop((x0, y0, x1, y1))
        print(n, f"d={v['d']:.3f} img {rec.size}", "left:%.3f%%;top:%.3f%%;width:%.3f%%;aspect-ratio:%d/%d" % ((x0 - cx + lado / 2) / lado * 100, (y0 - cy + lado / 2) / lado * 100, (x1 - x0) / lado * 100, x1 - x0, y1 - y0))
        for a in anchos:
            f = f"{ROOT}/img/3d/a6700-{n}-{a}.webp"; rec.resize((a, round(rec.height * a / rec.width)), Image.LANCZOS).save(f, quality=82, alpha_quality=90, method=6); print("  ", f[len(ROOT):], os.path.getsize(f) // 1024, "KB")
        g.close()
    b.close()
