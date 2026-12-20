"""Genera los tres modelos GLB de 'Mi equipo' (Sony A6700, E 18-135 y FE 70-200 GM II) por código.
Medidas reales (mm) tomadas de las fichas y proporciones de las fotos de producto. Sin logos ni textos de marca.
Uso: python3 gen_models.py <carpeta_salida>"""
import sys, os
import numpy as np
from glb import Scene, rot

MM = 1e-3

def materials(S):
    S.material('black', '#1c1c1f', 0.0, 0.55)
    S.material('rubber', '#131314', 0.0, 0.88)
    S.material('cavity', '#050506', 0.0, 0.9)
    S.material('metal_dark', '#2d2e33', 0.85, 0.34)
    S.material('silver', '#cfd2d8', 1.0, 0.26)
    S.material('glass', '#0a1220', 0.0, 0.04)
    S.material('lcd', '#06070a', 0.0, 0.07)
    S.material('sensor', '#222f55', 0.55, 0.14)
    S.material('white', '#b9b9b5', 0.0, 0.5)
    S.material('white2', '#a4a5a2', 0.0, 0.55)
    S.material('red', '#d6431f', 0.0, 0.4)
    S.material('mark', '#e8e8e8', 0.0, 0.6)

def transform_all(S, R):
    for g in S.geo.values():
        g['P'] = [p @ R.T for p in g['P']]; g['N'] = [n @ R.T for n in g['N']]

# ------------------------------------------------------------------ A6700
def a6700():
    S = Scene(); materials(S); m = MM
    x0, y0 = .0150, -.0055
    S.rbox('black', (0, -.0025, -.0105), (.061, .032, .027), .005)
    S.rbox('rubber', (-.0435, -.003, 0), (.0175, .0315, .0375), .0115)
    S.rbox('black', (.004, .0305, -.0270), (.026, .004, .0105), .0035)
    S.rbox('metal_dark', (.007, .0351, -.0270), (.0095, .0007, .0090), .0005)
    S.rbox('rubber', (.004, .0270, -.0397), (.0118, .0072, .0022), .0018)
    S.rbox('lcd', (.004, .0272, -.0421), (.0082, .0050, .0003), .0002)
    # ruedas y botones superiores
    S.cyl('metal_dark', 10.5, 0, 6, seg=96, ridge=(40, .45), R=rot('x', -90), t=(-.0415, .0285, -.0120))
    S.cyl('metal_dark', 9, -3, 3, seg=96, ridge=(54, .35), R=rot('y', 90), t=(-.0415, .0222, .0268))
    S.cyl('black', 6.5, 0, 1.2, seg=48, R=rot('x', -90), t=(-.0505, .0285, .0115))
    S.cyl('rubber', 4.0, 1.2, 3.4, seg=48, R=rot('x', -90), t=(-.0505, .0285, .0115))
    # montura E
    t = (x0, y0, .0165)
    S.lathe('black', [(28.8, 0), (28.8, 1.3), (25.0, 1.3)], seg=128, t=t)
    S.lathe('silver', [(25.0, 1.3), (25.0, 5.5), (19.5, 5.5), (19.5, 1.3)], seg=128, t=t)
    S.lathe('cavity', [(19.5, 1.45), (0, 1.45)], seg=96, t=t)
    S.rbox('sensor', (x0, y0, .0165 + .00165), (.0117, .0078, .0003), .0002)
    S.cyl('black', 3.5, 0, 1.6, seg=48, t=(-.0125, -.0185, .0165))
    for xx in (.0017, .0272):
        S.cyl('lcd', 1.8, 0, .5, seg=24, t=(xx, .0274, .0165))
    for sx, rr in ((1, rot('y', 90)), (-1, rot('y', -90))):
        S.cyl('metal_dark', 3.5, 0, 4.5, seg=32, R=rr, t=(sx * .061, .0200, -.0100))
    S.rbox('lcd', (-.004, -.0085, -.0381), (.0455, .0215, .0006), .0004)
    S.rbox('rubber', (-.0545, -.0035, -.0395), (.0065, .0125, .0022), .002)
    S.cyl('silver', 4.5, -.3, .6, seg=48, R=rot('x', 90), t=(x0, -.0345, -.0030))
    S.center(); return S

# ------------------------------------------------------------------ E 18-135
def lens18135():
    S = Scene(); materials(S)
    S.lathe('black', [(0, 1.5), (20, 1.5)], seg=64)
    S.lathe('silver', [(20, 2.0), (20, 0), (26.5, 0), (26.5, 2.5)], seg=128)
    S.lathe('black', [(26.5, 2.5), (29.5, 2.5), (29.5, 31.5)], seg=160)
    S.lathe('rubber', [(29.5, 31.5), (33.2, 31.5)], seg=360, ridge=(90, .4, [0, 1]))
    S.lathe('rubber', [(33.2, 31.5), (33.2, 49.3)], seg=360, ridge=(90, .4, [1, 1]))
    S.lathe('rubber', [(33.2, 49.3), (32.4, 49.3), (32.4, 51.0), (33.4, 51.0)], seg=360, ridge=(90, .4, [1, 0, 0, 0]))
    S.lathe('rubber', [(33.4, 51.0), (33.4, 68.0)], seg=360, ridge=(100, .4, [1, 1]))
    S.lathe('black', [(33.4, 68.0), (33.8, 69.0), (33.8, 86.0), (32.5, 87.2), (30.5, 87.2), (30.5, 82.0), (27.0, 82.0)], seg=160)
    rs = np.array([27, 24, 20, 16, 12, 8, 4, 0.0]); S.lathe('glass', list(zip(rs, 80.0 + 1.8 * (rs / 27) ** 2)), seg=96)
    for zi in (22.0, 24.0, 25.8, 27.2, 28.4, 29.6):
        S.rbox('mark', (0, -.0296, zi * MM), (1.2 * MM, .2 * MM, .15 * MM), .1 * MM)
    S.cyl('red', .9, 0, .9, seg=24, R=rot('x', 90), t=(0, -.0330, 66 * MM))
    S.rbox('black', (-.0299, 0, 24 * MM), (1.2 * MM, 3.5 * MM, 6 * MM), .6 * MM)
    transform_all(S, rot('x', -90)); S.center(); return S

# ------------------------------------------------------------------ FE 70-200 GM II
def lens70200():
    S = Scene(); materials(S)
    S.lathe('cavity', [(0, 1.0), (22, 1.0)], seg=64)
    S.lathe('silver', [(22, 2.0), (22, 0), (29, 0), (29, 4.5)], seg=160)
    S.lathe('black', [(29, 4.5), (31, 4.5), (31, 7.0)], seg=160)
    S.lathe('white', [(31, 7.0), (34, 18), (37.5, 29), (40.5, 38), (41.4, 62), (42.5, 63), (42.5, 89)], seg=240)
    S.lathe('white', [(42.5, 89), (43.2, 89)], seg=480, ridge=(120, .3, [0, 1]))
    S.lathe('white', [(43.2, 89), (43.2, 102)], seg=480, ridge=(120, .3, [1, 1]))
    S.lathe('white', [(43.2, 102), (42.5, 102), (42.5, 108), (43.4, 108)], seg=480, ridge=(120, .3, [1, 0, 0, 0]))
    S.lathe('rubber', [(43.4, 108), (43.4, 141)], seg=480, ridge=(110, .55, [1, 1]))
    S.lathe('white', [(43.4, 141), (44.0, 141), (44.0, 160), (42.8, 160), (42.8, 165), (43.4, 165)], seg=240)
    S.lathe('rubber', [(43.4, 165), (43.4, 193)], seg=480, ridge=(110, .55, [1, 1]))
    S.lathe('black', [(43.4, 193), (41.5, 193), (41.5, 196), (40, 196), (40, 194.5), (37, 194.5)], seg=240)
    rs = np.array([37, 33, 28, 22, 16, 10, 5, 0.0]); S.lathe('glass', list(zip(rs, 193.0 + 1.5 * (1 - (rs / 37) ** 2))), seg=96)
    # parasol
    S.lathe('white', [(43.0, 196), (45.3, 196), (56.5, 276)], seg=240)
    S.lathe('rubber', [(56.5, 276), (56.5, 278), (54.0, 278)], seg=240)
    S.lathe('cavity', [(54.0, 278), (54.0, 276), (43.0, 196)], seg=240)
    # panel de interruptores (parche curvo en el lado +x)
    S.lathe('white2', [(42.9, 65), (42.9, 89)], seg=60, theta=(-63, 63))
    sw = [(27, 'AF'), (15, 'FL'), (7.7, 'FL2'), (-6.7, 'OSS'), (-21, 'MODE')]
    for yy, _ in sw:
        ph = np.degrees(np.arcsin(yy / 43.3)); xx = np.sqrt(43.3 ** 2 - yy ** 2)
        S.rbox('black', (xx * MM, yy * MM, 77 * MM), (.55 * MM, 1.4 * MM, 5.5 * MM), .35 * MM, R=rot('z', ph))
    # botón de bloqueo y escudo G
    S.lathe('white2', [(5.8, 0), (5.8, 1.4), (4.0, 1.4)], seg=64, R=rot('y', 90), t=(43.8 * MM, 0, 150 * MM))
    ph = 22.7; S.rbox('red', (44.4 * np.cos(np.radians(ph)) * MM, 44.4 * np.sin(np.radians(ph)) * MM, 150 * MM), (.6 * MM, 3.4 * MM, 3.9 * MM), .5 * MM, R=rot('z', ph))
    # collar y pie de trípode
    S.lathe('white', [(41.4, 37), (44.6, 37), (44.6, 57), (41.4, 57)], seg=240)
    S.cyl('white2', 7.5, 0, 6, seg=64, ridge=(30, .4), R=rot('y', 90), t=(.029, -.033, .0494))
    S.cyl('white', 5.5, 6, 6.8, seg=48, R=rot('y', 90), t=(.029, -.033, .0494))
    S.rbox('white', (0, -54 * MM, 47 * MM), (13 * MM, 12 * MM, 11 * MM), 3 * MM)
    S.rbox('white', (0, -70 * MM, 76 * MM), (13 * MM, 5.5 * MM, 40 * MM), 3 * MM)
    transform_all(S, rot('y', -90)); S.center(); return S

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '.'
    os.makedirs(out, exist_ok=True)
    for name, fn in (('sony-a6700', a6700), ('sony-e-18-135', lens18135), ('sony-fe-70-200-gm2', lens70200)):
        S = fn(); n = S.save(os.path.join(out, name + '.glb'), name)
        lo, hi = S.bounds(); tris = sum(sum(len(i) for i in g['I']) for g in S.geo.values())
        print(name, f'{n/1024:.0f} KB', f'{tris} tris', 'dim mm', np.round((hi - lo) * 1000, 1))
