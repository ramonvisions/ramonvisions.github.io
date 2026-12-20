"""Texturas procedurales (PIL/numpy): grano de cuero, plástico, vidrio con tratamiento y rótulos."""
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter

FONTS = {
    'inter': '/usr/share/fonts/opentype/inter/Inter-Medium.otf',
    'interb': '/usr/share/fonts/opentype/inter/Inter-SemiBold.otf',
    'narrow': '/usr/share/fonts/truetype/liberation/LiberationSansNarrow-Regular.ttf',
    'narrowb': '/usr/share/fonts/truetype/liberation/LiberationSansNarrow-Bold.ttf',
    'serifb': '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf',
    'serifi': '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Italic.ttf',
}

def font(name, px):
    return ImageFont.truetype(FONTS[name], px)

def _normal(h, strength):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5
    n = np.dstack([-dx * strength, -dy * strength, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    return Image.fromarray(((n * .5 + .5) * 255).astype(np.uint8), 'RGB')

def leather(size=256, seed=3, strength=7.0):
    rng = np.random.default_rng(seed)
    a = gaussian_filter(rng.random((size, size)), 2.0, mode='wrap'); a = (a - a.mean()) / a.std()
    ridge = 1 - np.abs(a) * .9            # red de grietas tipo piel granulada
    ridge = gaussian_filter(ridge, .8, mode='wrap')
    fine = gaussian_filter(rng.random((size, size)), .7, mode='wrap') * .25
    return _normal(ridge + fine, strength)

def grain(size=256, seed=5, strength=1.4):
    rng = np.random.default_rng(seed)
    return _normal(gaussian_filter(rng.random((size, size)), .8, mode='wrap'), strength)

def glass_coating(size=512, base=(8, 12, 24)):
    y, x = np.mgrid[0:size, 0:size]; r = np.hypot(x - size / 2, y - size / 2) / (size / 2)
    ang = np.arctan2(y - size / 2, x - size / 2)
    img = np.zeros((size, size, 3), float); img[:] = base
    rings = .5 + .5 * np.sin(r * 18 + .6 * np.sin(ang * 2))
    tint = np.stack([40 + 50 * rings, 60 + 70 * (1 - rings), 100 + 60 * rings], -1) * (.04 + .13 * np.exp(-((r - .78) ** 2) / .03))[..., None]
    img += tint
    sp = np.exp(-(((x - size * .33) ** 2 + (y - size * .30) ** 2) / (size * .13) ** 2)); img += sp[..., None] * np.array([70, 80, 110])
    img *= (1 - .55 * np.clip(r - .92, 0, 1) / .08)[..., None]
    return Image.fromarray(np.clip(img, 0, 255).astype(np.uint8), 'RGB')

def canvas(w, h, bg=(235, 235, 235, 0)):
    im = Image.new('RGBA', (w, h), bg); return im, ImageDraw.Draw(im)

def text(d, xy, s, fnt, fill=(235, 235, 235, 255), anchor='mm', spacing=0):
    if spacing:
        x, y = xy; total = sum(d.textlength(c, font=fnt) + spacing for c in s) - spacing
        x -= total / 2
        for c in s:
            d.text((x, y), c, font=fnt, fill=fill, anchor='lm'); x += d.textlength(c, font=fnt) + spacing
    else:
        d.text(xy, s, font=fnt, fill=fill, anchor=anchor)

def rotated_text(im, xy, s, fnt, angle, fill=(235, 235, 235, 255)):
    tmp = Image.new('RGBA', (fnt.size * (len(s) + 2), fnt.size * 2), (0, 0, 0, 0)); d = ImageDraw.Draw(tmp)
    d.text((tmp.width / 2, tmp.height / 2), s, font=fnt, fill=fill, anchor='mm')
    tmp = tmp.rotate(angle, resample=Image.BICUBIC, expand=True)
    im.alpha_composite(tmp, (int(xy[0] - tmp.width / 2), int(xy[1] - tmp.height / 2)))
