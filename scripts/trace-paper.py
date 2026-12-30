# Traces the time histories in Figures 4 to 6 of the ICCEI 2025 paper into src/data/kobe.json.
# Usage: python3 scripts/trace-paper.py paper.pdf   (needs pymupdf)
import json, sys, pymupdf
g = pymupdf.open(sys.argv[1])[3].get_drawings()
def rdp(P, e):
    if len(P) < 3: return P
    (a, b), (c, d) = P[0], P[-1]; L = ((c-a)**2 + (d-b)**2)**.5 or 1
    m, k = max((abs((d-b)*x - (c-a)*y + c*b - d*a)/L, i) for i, (x, y) in enumerate(P[1:-1], 1))
    return [P[0], P[-1]] if m < e else rdp(P[:k+1], e)[:-1] + rdp(P[k:], e)
out = []
# storeys, plot box in the PDF, axis limits in cm, range drawn on the site, drawing numbers of the four lines
for n, (x0, y0, x1, y1), (lo, hi), R, ids in [(3, (146.3,110.5,480.3,208.4), (-30,40), 40, (3,4,6,7)), (6, (146.3,328.5,480.3,426.4), (-40,40), 40, (16,17,18,19)), (10, (150.8,554.5,480.3,654.5), (-150,150), 120, (28,29,30,31))]:
    m = {}
    for name, i in zip(('fixed', 'pinned', 'springs', 'soil'), ids):
        pts = []
        for it in g[i]['items']: pts += ([it[1]] if not pts else []) + [it[-1]]
        v = [(5 + 15*(q.x-x0)/(x1-x0), hi - (hi-lo)*(q.y-y0)/(y1-y0)) for q in pts]; v = [q for q in v if 5 <= q[0] <= 20]
        pk = max(v, key=lambda q: abs(q[1]))
        s = rdp([((t-5)*24, 80 - y/R*76) for t, y in v], .35)
        m[name] = {'peak': round(abs(pk[1])), 'd': 'M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in s)}
        print(n, name, 'peak', round(pk[1], 1), 'at', round(pk[0], 2), 's', len(v), len(s))
    out.append({'storeys': n, 'range': R, **m})
json.dump(out, open('src/data/kobe.json', 'w'), separators=(',', ':'))
