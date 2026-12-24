"""Recorte del retrato de la portada: conserva el pelo. Compara la foto con la luz del estudio (el fondo) y deduce cuánto tapa cada mechón.
Uso: python3 corte.py  → img/w/n9jc0VO4B4hvn7rXDMTeAYSJr8-recorte-{640,800,1250}.{webp,avif}"""
import os, sys
import cv2, numpy as np
from PIL import Image
R = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
N = "n9jc0VO4B4hvn7rXDMTeAYSJr8"
I8 = cv2.imread(f"{R}/img/{N}.jpg", 0); I = I8.astype(np.float32); H, W = I.shape
m = np.asarray(Image.open(f"{R}/img/w/{N}-corte-1250.webp").split()[3]).astype(np.float32) / 255
G = lambda a, s: cv2.GaussianBlur(a, (0, 0), s); el = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n)); ss = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
fuera = (cv2.dilate(m, el(71)) < .02).astype(np.float32); B = np.maximum((G(I * fuera, 70) + .02 * G(I * fuera, 260)) / (G(fuera, 70) + .02 * G(fuera, 260)), 1)   # luz del estudio, también detrás de la cabeza
lim = cv2.fastNlMeansDenoising(cv2.convertScaleAbs(I, alpha=5), None, 22, 5, 17).astype(np.float32) / 5              # sin grano (sombras x5)
osc = ss(G((B - lim) / B, 1.1), .2, .46); cla = ss(lim - B, 3.5, 15)
masa = ss(G((B - lim) / B, 5), .1, .2)                                                                             # pelo oscuro sobre fondo oscuro: se ve en conjunto, no píxel a píxel
cerca = ss(G(cv2.dilate((m > .5).astype(np.float32), el(61)), 6), .3, .9); loc = np.maximum(osc, cla) * cerca
# silueta maciza
s = ((loc > .45) | (masa * cerca > .5) | (cv2.erode(m, el(31)) > .95)).astype(np.uint8); s = cv2.morphologyEx(s, cv2.MORPH_CLOSE, el(35)); s = cv2.morphologyEx(s, cv2.MORPH_OPEN, el(9))
# contorno del pelo repasado a mano donde el pelo oscuro y el fondo casi no se distinguen
for pts in ([(560, 118), (640, 108), (720, 114), (790, 128), (850, 150), (893, 182), (925, 222), (948, 268), (972, 322), (996, 385), (700, 420)], [(440, 190), (376, 214), (322, 252), (286, 296), (262, 350), (246, 410), (420, 480)], [(212, 660), (236, 730), (252, 800), (262, 850), (292, 894), (322, 940), (334, 1000), (420, 900)]):
    cv2.fillPoly(s, [np.array(pts)], 1)
s = (G(s.astype(np.float32), 7) > .47).astype(np.uint8)
n, lab, st, _ = cv2.connectedComponentsWithStats(s); s = (lab == 1 + np.argmax(st[1:, 4])).astype(np.uint8)
inv = np.pad(1 - s, 1, constant_values=1); inv[-1, :] = 0; n, lab = cv2.connectedComponents(inv); s = (lab[1:-1, 1:-1] != lab[0, 0]).astype(np.float32)
mac = G(cv2.erode(s, el(7)), 2.4)
# lejos de la silueta solo quedan mechones unidos a ella
cer2 = ss(G(cv2.dilate(s, el(25)), 4), .25, .85); a = np.maximum(mac, loc * cer2)
k = (a > .22).astype(np.uint8); n, lab = cv2.connectedComponents(k); a = np.where(lab == lab[H // 2, W // 2], a, a * 0); a = np.maximum(a, mac)
# hombros y borde iluminado de la cara: ahí el corte antiguo es limpio
y, x = np.mgrid[0:H, 0:W].astype(np.float32); ab = np.maximum(ss(y, 1080, 1130), ss(x, 900, 930) * ss(y, 470, 500)); a = a * (1 - ab) + m * ab
F = np.clip((I - (1 - a) * B) / np.maximum(a, .08), 0, 255); F = np.where(a > .97, I, F); F = np.where(a < .02, 0, F)
out = Image.fromarray(np.dstack([F, F, F, a * 255]).round().astype("uint8"), "RGBA")
for w in (640, 800, 1250):
    t = out if w == W else out.resize((w, round(H * w / W)), Image.LANCZOS); b = f"{R}/img/w/{N}-recorte-{w}"
    t.save(b + ".webp", quality=80, method=6, alpha_quality=90); t.save(b + ".avif", quality=54, speed=4)
