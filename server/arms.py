"""His suits are painted in one piece, arms included. For a raised arm this makes wear/ga<n>.webp: the suit without its arms, then a left and a right
sleeve laid out straight, the shoulder on top. Run: python3 server/arms.py  (needs numpy and pillow); prints the table for Outfit (SLEEVES)."""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
s = open('outfit.js', encoding='utf-8').read(); GM = json.JSONDecoder().raw_decode(s[s.index('"gm":[') + 5:])[0]
# suit: half width of the body at the armpit, row where the sleeve ends, row where the arm is over, width of the sleeve at the top and at its end
P = {1: (56, 128, 188, 46, 46), 2: (50, 172, 232, 46, 48), 3: (48, 138, 185, 46, 50), 4: (47, 205, 268, 46, 92), 5: (46, 205, 268, 46, 92), 6: (58, 168, 198, 56, 50), 7: (58, 160, 190, 56, 48), 8: (58, 164, 194, 56, 48), 9: (54, 150, 178, 56, 48), 10: (56, 156, 184, 56, 48), 11: (60, 150, 188, 56, 52), 12: (60, 166, 200, 58, 50), 13: (54, 122, 190, 54, 50), 14: (60, 158, 194, 56, 48), 15: (56, 134, 180, 54, 50)}
for n in range(16, 26): P[n] = (56, 0, 264, 0, 0)
LINE = np.array([32, 16, 20, 255.]); table = []
ease = lambda t: (lambda t: t * t * (3 - 2 * t))(np.clip(t, 0, 1))
def row(a, x0, x1, w): # one row of a picture, from x0 to x1, in w steps
    q = np.linspace(x0, x1, w); i = np.clip(np.floor(q).astype(int), 0, a.shape[0] - 2); f = np.clip(q - i, 0, 1)[:, None]; p = a.astype(float); A = p[:, 3:4] / 255; m = np.c_[p[:, :3] * A, p[:, 3]]; r = m[i] * (1 - f) + m[i + 1] * f; r[:, :3] /= np.maximum(r[:, 3:4] / 255, 1e-3); return np.clip(r, 0, 255)
for n in range(1, 26):
    w, h = GM[n - 1][0][0][1:3]; cx = GM[n - 1][2]; a = np.asarray(Image.open(f'wear/gm{n}.webp').convert('RGBA'))[:, :w].astype(float); hw, ye, y1, w0, w1 = P[n]; B = a[:h].copy(); ysh = 14; tone = Image.open(f'wear/gm{n}.webp').size
    out = [[], []]
    for y in range(h):
        x = np.where(a[y, :, 3] > 120)[0]; out[0].append(x[0] if len(x) else cx); out[1].append(x[-1] if len(x) else cx)
    edge = [[], []]
    for y in range(h):
        for s in (0, 1):
            m = 1 if s else -1; full = abs(out[s][y] - cx); base = hw + 3 - 15 * (1 - ease((y - 12) / 32)) - (6 * ease((y - 90) / 50) * (1 - ease((y - 150) / 40)) if n > 15 else 0) + (20 * ease((y - 165) / 60) if n > 15 else 0)
            k = 0 if n > 15 and y < y1 + 8 else ease((y - (y1 - 34)) / 34) if n not in (4, 5) else ease((y - (y1 - 60)) / 60); edge[s].append(min(full, base + (max(full, base) - base) * k) if y > ysh else full)
    sl = []
    for s in (0, 1):
        m = 1 if s else -1
        if ye:
            rows = [y for y in range(30, ye) if abs(out[s][y] - cx) - edge[s][y] > 11]; y0 = rows[0]; H = ye - y0; W = max(w0, w1) + 8; t = np.zeros((H, W, 4))
            for i in range(H):
                y = y0 + i; q = w0 + (w1 - w0) * ease(i / H * 1.15 if w1 < 80 else i / H) ; v = i / 16; q *= np.sqrt(1 - (1 - v) ** 2) * .35 + .65 if v < 1 else 1; q = int(round(q)); e = cx + m * (edge[s][y] - 3); o = out[s][y] + m; r = row(a[y], *((e, o) if s else (o, e)), q); r[:, 3] = np.where(r[:, 3] > 40, 255, 0) if w1 < 80 else r[:, 3]
                bad = r[:, 3] < 200; good = np.where(~bad)[0]
                if w1 < 80 and len(good): r[:, :3] = np.stack([np.interp(np.arange(q), good, r[good, c]) for c in range(3)], 1); r[:, 3] = 255
                j = (W - q) // 2; t[i, j:j + q] = r
            al = t[..., 3] > 120; c = Image.fromarray((al * 255).astype(np.uint8)); inner = np.asarray(c.filter(ImageFilter.MinFilter(5))) > 120; rim = np.asarray(Image.fromarray(((al & ~inner) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.6))).astype(float)[..., None] / 255
            t = t * (1 - rim) + LINE * rim; t[..., 3] = np.asarray(c.filter(ImageFilter.GaussianBlur(.7))); sl.append(t)
        cape = n > 15 and (s or n in (18, 20, 21, 24))
        for y in range(ysh + 1, y1 + (8 if n > 15 and not cape else 0)):
            full = abs(out[s][y] - cx); e = edge[s][y]
            if full - e < 2: continue
            xs = np.arange(w); d = (xs - cx) * m - e; cut = d > 0; line = np.clip(1 - np.abs(d + 1.2) / 1.7, 0, 1)[:, None]; B[y] = B[y] * (1 - line) + LINE * line * 1.
            wide = abs(out[s][min(h - 1, y1 + 3)] - cx)
            B[y, cut, 3] = np.clip(1 - d[cut], 0, 1) * B[y, cut, 3]
            if cape and wide > 88 and y > 58: # a cape hangs on this side: its folds are led up to the shoulder
                v = ease((y - 58) / (y1 - 58)) ** 1.0; q = e + (wide - e) * v * .96; c = int(q - e)
                if c < 2: continue
                src = a[min(h - 1, y1 + 3)]; r = row(src, *((cx + 74, cx + wide) if s else (cx - wide, cx - 74)), c); r[:, :3] *= .94; r[:, 3] = 255; r[(0 if s else -1)] = LINE
                r[(-1 if s else 0)] = LINE; r[(-2 if s else 1)] = LINE * .7 + r[(-2 if s else 1)] * .3; i0 = int(cx + e) if s else int(cx - e) - c
                lo, hi = max(0, i0), min(w, i0 + c); B[y, lo:hi] = r[lo - i0:hi - i0]
    K = np.asarray(Image.open(f'wear/gm{n}.webp').convert('RGBA'))[h:, :w].astype(float); K = K[:h]; K[..., 3] *= (np.pad(B, 0)[:len(K), :, 3] > 60) # which of it is skin
    W = w + sum(t.shape[1] for t in sl); O = np.zeros((h + len(K), W, 4)); O[:h, :w] = B; O[h:, :w] = K; x = w; T = []
    for t in sl: O[:t.shape[0], x:x + t.shape[1]] = t; T.append([x, t.shape[1], t.shape[0]]); x += t.shape[1]
    Image.fromarray(np.clip(O, 0, 255).astype(np.uint8), 'RGBA').save(f'wear/ga{n}.webp', quality=90, method=6); table.append(T or 0)
print(json.dumps(table, separators=(',', ':')))
