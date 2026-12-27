#!/usr/bin/env python3
"""Genera assets/marca-datos.js (trazados del logo) a partir de logo.json de la skill logo-animado.  Uso: marca.py logo.json"""
import json, math, sys
D = json.load(open(sys.argv[1]))
def rdp(P, e):
    if len(P) < 3: return P
    a, b = P[0], P[-1]; dx, dy = b[0]-a[0], b[1]-a[1]; L = math.hypot(dx, dy); k = mx = 0
    for i in range(1, len(P)-1):
        d = abs(dy*(P[i][0]-a[0])-dx*(P[i][1]-a[1]))/L if L else math.hypot(P[i][0]-a[0], P[i][1]-a[1])
        if d > mx: k, mx = i, d
    return rdp(P[:k+1], e)[:-1]+rdp(P[k:], e) if mx > e else [a, b]
def path(P, e=.06):
    h = len(P)//2; P = rdp(P[:h+1], e)[:-1]+rdp(P[h:]+[P[0]], e)[:-1]; f = lambda v: ('%.1f' % v).rstrip('0').rstrip('.'); px, py = round(P[0][0], 1), round(P[0][1], 1); s = ''
    for x, y in P[1:]:
        dx, dy = round(x-px, 1), round(y-py, 1); px, py = round(px+dx, 1), round(py+dy, 1); s += ('l' if not s else ' ')+f(dx)+' '+f(dy)
    return 'M'+f(P[0][0])+' '+f(P[0][1])+s.replace(' -', '-')+'z'
print(json.dumps({"l": ["".join(path(q) for q in l) if i != D["ojo"] else path(l[0]) for i, l in enumerate(D["l"])], "den": path(D["den"])}, separators=(",", ":")))
