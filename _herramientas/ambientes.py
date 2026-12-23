"""Fondos de color ya desenfocados: img/amb/<foto>.webp (≈2 KB), uno por foto de img/w/.
Antes los desenfocaba el navegador en vivo (filter:blur) y en el móvil iba a tirones. Lo lanza build.py; solo crea los que faltan."""
import json, os


def crea(man):
    from PIL import Image, ImageEnhance, ImageFilter
    n = 0
    for k, (w, h, tam) in man.items():
        base = os.path.splitext(k)[0]
        out, src = f"img/amb/{base}.webp", f"img/w/{base}-{tam[0]}.webp"
        if os.path.exists(out) or not os.path.exists(src):
            continue
        i = Image.open(src).convert("RGB")
        i = i.resize((48, max(20, round(48 * i.height / i.width))), Image.LANCZOS)
        p = 12                                                   # se alarga el borde para que no se oscurezca al desenfocar
        g = Image.new("RGB", (i.width + 2 * p, i.height + 2 * p))
        g.paste(i.resize(g.size), (0, 0)); g.paste(i, (p, p))
        g = g.filter(ImageFilter.GaussianBlur(3.75)).crop((p, p, p + i.width, p + i.height))
        g = ImageEnhance.Brightness(ImageEnhance.Color(g).enhance(1.5)).enhance(.42)
        os.makedirs(os.path.dirname(out), exist_ok=True)
        g.save(out, lossless=True, quality=100, method=6)          # sin pérdida: con compresión se veían cuadros en los tonos oscuros
        n += 1
    return n


if __name__ == "__main__":
    print(crea(json.load(open("img/w/manifest.json"))), "fondos")
