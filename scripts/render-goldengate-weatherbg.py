#!/usr/bin/env python3
"""
Procedural "Golden Gate Bridge from the Marin overlook" renderer for the weather background style
resources/<square|round>/weatherbg/golden_gate/.

One picture per weather condition and time of day (20 files): <condition>_day.png / <condition>_night.png.
Conditions (index = the watch's detailed weather class): clear_sky, partly_cloudy, overcast, fog, drizzle,
rain, heavy_rain, snow, thunderstorm, sleet.

Composition (picturesque, painterly, stylised -- not a photograph): the near Marin headland with cypress and
grass in the lower corners, the north tower close on the left, the south tower smaller and hazier on the
right, the deck and main cables swinging between them over the Golden Gate strait, the San Francisco
skyline and hills far away on the horizon. International Orange bridge, hazed with distance.

These are generated stand-ins; to use real artwork just overwrite the PNGs (same names and sizes) and run
`python3 scripts/split-gabbro-backgrounds.py` (round) and `node scripts/generate-all.js`.

Usage:  python3 scripts/render-goldengate-weatherbg.py [output_dir]
        WEATHERBG_SIZE=260x260 python3 scripts/render-goldengate-weatherbg.py     # round set
Needs:  Pillow, numpy (reuses the helpers of render-manhattan-weatherbg.py)
"""
import os
import sys
import importlib.util
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("mh", os.path.join(HERE, "render-manhattan-weatherbg.py"))
m = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(m)

W, H, SS, SW, SH, SHAPE = m.W, m.H, m.SS, m.SW, m.SH, m.SHAPE
CONDITIONS = m.CONDITIONS

# sky palettes: (top, horizon)
SKY = {
    "clear_sky":     ((62, 124, 200), (196, 222, 240)),
    "partly_cloudy": ((78, 134, 202), (200, 222, 238)),
    "overcast":      ((146, 156, 170), (206, 210, 214)),
    "fog":           ((186, 192, 198), (224, 226, 228)),
    "drizzle":       ((126, 136, 150), (184, 190, 198)),
    "rain":          ((104, 114, 130), (160, 168, 178)),
    "heavy_rain":    ((76, 84, 100),  (120, 128, 140)),
    "snow":          ((168, 178, 192), (224, 228, 234)),
    "thunderstorm":  ((48, 52, 68),   (96, 100, 114)),
    "sleet":         ((136, 146, 162), (190, 198, 208)),
}
NIGHT_SKY = {
    "clear_sky":     ((8, 14, 40),  (48, 66, 112)),
    "partly_cloudy": ((10, 16, 42), (52, 68, 110)),
    "overcast":      ((22, 28, 46), (62, 70, 92)),
    "fog":           ((38, 44, 62), (84, 90, 108)),
    "drizzle":       ((20, 26, 44), (58, 66, 88)),
    "rain":          ((16, 22, 38), (50, 58, 78)),
    "heavy_rain":    ((10, 14, 28), (38, 44, 62)),
    "snow":          ((34, 40, 62), (84, 92, 116)),
    "thunderstorm":  ((8, 10, 22),  (34, 38, 56)),
    "sleet":         ((24, 30, 50), (66, 74, 98)),
}
HAZE = {"clear_sky": 0.10, "partly_cloudy": 0.14, "overcast": 0.24, "fog": 0.62, "drizzle": 0.30,
        "rain": 0.34, "heavy_rain": 0.44, "snow": 0.38, "thunderstorm": 0.34, "sleet": 0.36}

HORIZON = 0.50       # y of the far horizon
ORANGE = (196, 58, 40)


def hz(c, haze_col, a):
    return tuple(np.array(c, float) * (1 - a) + np.array(haze_col, float) * a)


def P(x, y):
    return (x * SW, y * SH)


def draw_far_land(pil, haze_col, night, a_far, a_sf, cond):
    """Far Marin hills (left behind tower), San Francisco hills and skyline on the right horizon."""
    d = ImageDraw.Draw(pil)
    hill = (64, 84, 78) if not night else (14, 20, 30)
    hill = hz(hill, haze_col, a_far)
    # far hills at the horizon (SF side, right) -- low undulating ridge
    pts = [(0.0, HORIZON + 0.02)]
    for i in range(0, 41):
        x = i / 40
        y = HORIZON - 0.010 - 0.030 * np.sin(x * 5.0 + 0.6) * (0.35 + x) - 0.012 * np.sin(x * 13)
        pts.append((x, y))
    pts.append((1.0, HORIZON + 0.06)); pts.append((0.0, HORIZON + 0.06))
    d.polygon([P(*p) for p in pts], fill=tuple(int(v) for v in hill))
    # SF skyline: small blocks on the right
    rng = np.random.default_rng(11)
    body = hz((120, 124, 132) if not night else (30, 34, 48), haze_col, a_sf)
    x = 0.58
    while x < 1.0:
        w = rng.uniform(0.012, 0.030)
        hgt = rng.uniform(0.012, 0.050) * (1.2 if 0.72 < x < 0.88 else 0.8)
        y0 = HORIZON + 0.004
        d.rectangle([P(x, y0 - hgt), P(x + w, y0 + 0.02)], fill=tuple(int(v) for v in body))
        if night and rng.random() < 0.8:
            for _ in range(int(2 + hgt * 60)):
                wx = x + rng.random() * w
                wy = y0 - rng.random() * hgt
                d.rectangle([P(wx, wy), (wx * SW + SS, wy * SH + SS)], fill=(255, 214, 140))
        x += w * rng.uniform(0.9, 1.4)
    # a pointy tower (Transamerica-ish)
    tx = 0.80
    d.polygon([P(tx - 0.008, HORIZON + 0.004), P(tx, HORIZON - 0.075), P(tx + 0.008, HORIZON + 0.004)],
              fill=tuple(int(v) for v in body))


def bridge(pil, haze_col, night, cond):
    """Golden Gate Bridge seen from the Marin side: two Art Deco towers (each two tapering legs joined by
    horizontal portal struts with diagonal lattice), two main cables (one over each row of legs) swinging
    between the tower tops, vertical suspenders, the stiffened deck truss, and the side spans."""
    d = ImageDraw.Draw(pil)
    a = HAZE[cond]
    base = ORANGE if not night else (96, 34, 28)
    col_near = tuple(int(v) for v in hz(base, haze_col, a * 0.50))
    col_far = tuple(int(v) for v in hz(base, haze_col, min(0.9, a * 0.50 + 0.20)))
    shade_near = tuple(int(v * 0.72) for v in col_near)
    shade_far = tuple(int(v * 0.74) for v in col_far)
    ln = max(1, SS // 2)

    def deck_y(x):          # deck line: rises slightly toward the far (San Francisco) side
        return 0.655 - 0.105 * ((x + 0.15) / 1.3) ** 1.15

    nx, ntop, nw = 0.255, 0.060, 0.115          # north (near) tower: centre, top y, leg spacing
    sx, stop, sw_ = 0.730, 0.285, 0.062         # south (far) tower
    nbase = deck_y(nx) + 0.105
    sbase = deck_y(sx) + 0.040

    def tower(cx, top, bot, w, col, shade, scale):
        """Two tapering legs, stepped Art Deco cap, 8 portal struts with X lattice between them."""
        lw_top, lw_bot = 0.020 * scale, 0.034 * scale
        for sgn in (-1, 1):
            lx = cx + sgn * w / 2
            # leg = tapered column; the inner half in shade gives it volume
            d.polygon([P(lx - lw_top / 2, top + 0.016 * scale), P(lx + lw_top / 2, top + 0.016 * scale),
                       P(lx + lw_bot / 2, bot), P(lx - lw_bot / 2, bot)], fill=col)
            d.polygon([P(lx, top + 0.016 * scale), P(lx + lw_top / 2 * sgn * -1 if False else lx + (lw_top / 2) * (-sgn), top + 0.016 * scale),
                       P(lx + (lw_bot / 2) * (-sgn), bot), P(lx, bot)], fill=shade)
            # stepped cap
            d.rectangle([P(lx - lw_top * 0.62, top + 0.002 * scale), P(lx + lw_top * 0.62, top + 0.020 * scale)], fill=col)
            d.rectangle([P(lx - lw_top * 0.42, top - 0.010 * scale), P(lx + lw_top * 0.42, top + 0.004 * scale)], fill=col)
            d.rectangle([P(lx - lw_top * 0.22, top - 0.020 * scale), P(lx + lw_top * 0.22, top - 0.008 * scale)], fill=col)
        n = 8
        ys = [top + 0.075 * scale + (bot - top - 0.12 * scale) * i / (n - 1) for i in range(n)]
        sh = max(0.007 * scale, 0.0035)
        # leg inner faces at height y (legs taper)
        def inner(y):
            t = (y - top) / (bot - top)
            return w / 2 - (lw_top + (lw_bot - lw_top) * t) / 2
        for i, y in enumerate(ys):
            hw = inner(y) + 0.0
            thick = sh * (1.5 if i in (0, n - 1) else 1.0)
            d.rectangle([P(cx - hw - 0.002, y), P(cx + hw + 0.002, y + thick)], fill=col)
            if i < n - 1:
                y2 = ys[i + 1]
                hw2 = inner(y2)
                wd = max(1, int(ln))
                d.line([P(cx - hw, y + thick), P(cx + hw2, y2)], fill=shade, width=wd)
                d.line([P(cx + hw, y + thick), P(cx - hw2, y2)], fill=shade, width=wd)
        # top ornamental arch between the legs
        hw = inner(top + 0.04 * scale)
        d.rectangle([P(cx - hw, top + 0.030 * scale), P(cx + hw, top + 0.044 * scale)], fill=col)
        # pier at the foot of the tower
        d.rectangle([P(cx - w / 2 - lw_bot * 0.9, bot - 0.012 * scale), P(cx + w / 2 + lw_bot * 0.9, bot + 0.020 * scale)], fill=shade)

    tops = {  # cable attachment points (tower top of each leg)
        'nL': (nx - nw / 2, ntop - 0.006), 'nR': (nx + nw / 2, ntop - 0.006),
        'sL': (sx - sw_ / 2, stop - 0.004), 'sR': (sx + sw_ / 2, stop - 0.004)}

    def main_cable(p0, p1, midclear):
        """parabola from p0 to p1 sagging so the lowest point is midclear above the deck"""
        xm = (p0[0] + p1[0]) / 2
        ym = (p0[1] + p1[1]) / 2
        sag = (deck_y(xm) - midclear) - ym
        pts = []
        for i in range(81):
            t = i / 80
            pts.append((p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t + sag * 4 * t * (1 - t)))
        return pts

    def cable_y(pts, x):
        for i in range(len(pts) - 1):
            if pts[i][0] <= x <= pts[i + 1][0]:
                f = (x - pts[i][0]) / max(1e-9, pts[i + 1][0] - pts[i][0])
                return pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f
        return pts[-1][1]

    # ---- far parts first
    tower(sx, stop, sbase, sw_, col_far, shade_far, 0.50)
    # far-side cable (over the right legs): thinner, further away
    cableF = main_cable(tops['nR'], tops['sR'], 0.030)
    cableN = main_cable(tops['nL'], tops['sL'], 0.034)

    # deck truss (road slab + stiffening truss with verticals)
    steps = 120
    for i in range(steps):
        x0, x1 = i / steps, (i + 1) / steps
        y0, y1 = deck_y(x0), deck_y(x1)
        th = 0.022 - 0.011 * x0            # deck depth shrinks with distance
        c = col_near if x0 < 0.50 else col_far
        s = shade_near if x0 < 0.50 else shade_far
        d.polygon([P(x0, y0), P(x1, y1), P(x1, y1 + th), P(x0, y0 + th)], fill=c)
        d.line([P(x0, y0), P(x1, y1)], fill=s, width=max(1, ln))
        if i % 2 == 0:
            d.line([P(x0, y0 + th), P(x0 + (x1 - x0), y1 + th * 0.2)], fill=s, width=1)
    # road railing line highlight
    # suspenders
    for pts, c, wd in ((cableF, col_far, 1), (cableN, col_near, max(1, SS // 3))):
        for x in np.linspace(tops['nL'][0] + 0.012, tops['sR'][0] - 0.012, 54):
            if not (min(pts[0][0], pts[-1][0]) <= x <= max(pts[0][0], pts[-1][0])):
                continue
            cy = cable_y(pts, x)
            dy = deck_y(x)
            if cy < dy - 0.004:
                cc = c if x < 0.52 else col_far
                d.line([P(x, cy), P(x, dy)], fill=cc, width=wd)
    # the two main cables, thicker than the suspenders
    for pts, c, wd in ((cableF, col_far, max(2, int(2.0 * SS / 3))), (cableN, col_near, max(2, int(2.8 * SS / 3)))):
        d.line([P(*p) for p in pts], fill=c, width=wd)

    # side spans: from the left tower legs down to the shore anchorage (left edge), and from the far tower to the right
    for (tp, c, wd, dy_off) in ((tops['nL'], col_near, max(2, int(2.8 * SS / 3)), 0.0), (tops['nL'], col_near, 1, 0.0)):
        pass
    for key, off in (('nL', 0.0), ('nR', 0.0)):
        tpx, tpy = tops[key]
        pts = [(tpx * (1 - i / 40), tpy + (deck_y(0.0) - 0.050 - off - tpy) * ((i / 40) ** 1.7)) for i in range(41)]
        d.line([P(*p) for p in pts], fill=col_near, width=max(2, int(2.6 * SS / 3)))
        for i in range(2, 40, 3):
            x, y = pts[i]
            yd = deck_y(x)
            if y < yd - 0.004:
                d.line([P(x, y), P(x, yd)], fill=col_near, width=max(1, SS // 3))
    for key in ('sL', 'sR'):
        tpx, tpy = tops[key]
        pts = [(tpx + (1.02 - tpx) * (i / 40), tpy + (deck_y(1.0) - 0.014 - tpy) * ((i / 40) ** 1.5)) for i in range(41)]
        d.line([P(*p) for p in pts], fill=col_far, width=max(1, int(1.8 * SS / 3)))
        for i in range(2, 40, 3):
            x, y = pts[i]
            yd = deck_y(x)
            if y < yd - 0.003:
                d.line([P(x, y), P(x, yd)], fill=col_far, width=1)

    # ---- near tower in front of everything
    tower(nx, ntop, nbase, nw, col_near, shade_near, 1.0)

    if night:
        for x in np.linspace(0.0, 1.0, 52):
            y = deck_y(x) - 0.002
            d.ellipse([P(x - 0.0030, y - 0.003), P(x + 0.0030, y + 0.003)], fill=(255, 205, 120))
        for pts in (cableN, cableF):
            for x in np.linspace(tops['nL'][0] + 0.02, tops['sR'][0] - 0.02, 30):
                if min(pts[0][0], pts[-1][0]) <= x <= max(pts[0][0], pts[-1][0]):
                    cy = cable_y(pts, x)
                    d.ellipse([P(x - 0.0018, cy - 0.002), P(x + 0.0018, cy + 0.002)], fill=(255, 196, 112))
        d.ellipse([P(nx - 0.012, ntop - 0.034), P(nx + 0.012, ntop - 0.012)], fill=(255, 70, 60))
        d.ellipse([P(sx - 0.007, stop - 0.020), P(sx + 0.007, stop - 0.006)], fill=(255, 70, 60))
    return deck_y


def water_and_land(img, rng, cond, night, haze_col):
    """Strait below the horizon, with sheen + ripples; Marin headland foreground."""
    top = int(HORIZON * SH)
    pal = (NIGHT_SKY if night else SKY)[cond]
    base = np.array(pal[1], float) * (0.78 if not night else 0.7)
    deep = np.array(pal[0], float) * (0.55 if not night else 0.8)
    deep = np.array((20, 70, 100), float) * (1.0 if not night else 0.2) * 0.6 + deep * 0.4
    t = np.clip((np.arange(SH) - top) / max(1, SH - top), 0, 1)[:, None, None]
    w = base[None, None, :] * (1 - t) + deep[None, None, :] * t
    w = np.broadcast_to(w, (SH, SW, 3))
    img[top:] = w[top:]
    # ripples
    wet = {"rain": 1.0, "heavy_rain": 1.4, "thunderstorm": 1.4, "drizzle": 0.9}.get(cond, 0.5)
    for _ in range(int(260 * wet)):
        y = top + int((rng.random() ** 1.3) * (SH - top))
        x = int(rng.random() * SW)
        L = int(rng.uniform(4, 16) * SS * (0.4 + (y - top) / max(1, SH - top)))
        c = np.array((255, 255, 255) if not night else (150, 170, 220), float)
        a = 0.14 * (0.5 + rng.random())
        img[y:y + SS // 2 + 1, x:x + L] = img[y:y + SS // 2 + 1, x:x + L] * (1 - a) + c * a
    if night:   # bridge/city reflections
        for _ in range(90):
            x = int(rng.random() * SW); y = top + int(rng.random() * (SH - top) * 0.7)
            L = int(rng.uniform(2, 9) * SS)
            img[y:y + SS // 2 + 1, x:x + L] = img[y:y + SS // 2 + 1, x:x + L] * 0.6 + np.array((255, 200, 120), float) * 0.4


def foreground(pil, night, cond, haze_col):
    """Marin headland: grassy slope bottom-left rising, cypress silhouettes, path rail."""
    d = ImageDraw.Draw(pil)
    grass = (74, 98, 60) if not night else (10, 16, 18)
    dark = (36, 54, 38) if not night else (6, 10, 12)
    if cond == "snow":
        grass = (222, 228, 236) if not night else (96, 104, 122)
        dark = (150, 160, 176) if not night else (60, 66, 84)
    grass = tuple(int(v) for v in hz(grass, haze_col, HAZE[cond] * 0.25))
    dark = tuple(int(v) for v in hz(dark, haze_col, HAZE[cond] * 0.15))
    rng = np.random.default_rng(23)
    # headland slope: from left edge high to the middle-bottom
    pts = [(0.0, 0.70)]
    for i in range(0, 25):
        x = i / 24 * 0.62
        y = 0.70 + 0.30 * (x / 0.62) ** 1.4 + 0.012 * np.sin(x * 26)
        pts.append((x, y))
    pts += [(0.62, 1.0), (0.0, 1.0)]
    d.polygon([P(*p) for p in pts], fill=grass)
    # right-bottom bluff (lower, farther)
    pts = [(1.0, 0.84)]
    for i in range(0, 13):
        x = 1.0 - i / 12 * 0.42
        y = 0.84 + 0.16 * (i / 12) ** 1.3 + 0.008 * np.sin(x * 30)
        pts.append((x, y))
    pts += [(0.58, 1.0), (1.0, 1.0)]
    d.polygon([P(*p) for p in pts], fill=dark)
    # shading ridges on the slope
    for k in range(7):
        y0 = 0.76 + k * 0.035
        d.line([P(0.0, y0), P(0.05 + k * 0.07, y0 + 0.05 + k * 0.012)], fill=dark, width=max(1, SS))
    # cypress trees on the near headland (dark teardrops)
    for cx, base, hgt, wd in [(0.06, 0.78, 0.16, 0.040), (0.15, 0.82, 0.12, 0.032), (0.025, 0.74, 0.11, 0.028),
                              (0.23, 0.90, 0.10, 0.030)]:
        d.polygon([P(cx - wd, base), P(cx - wd * 0.5, base - hgt * 0.6), P(cx, base - hgt),
                   P(cx + wd * 0.5, base - hgt * 0.6), P(cx + wd, base)], fill=dark)
    # the overlook's low stone wall / rail, bottom edge
    d.rectangle([P(0.0, 0.965), P(1.0, 1.0)], fill=tuple(int(v) for v in np.array(dark) * (0.8)))
    for x in np.linspace(0.02, 0.98, 18):
        d.rectangle([P(x - 0.004, 0.93), P(x + 0.004, 0.97)], fill=dark)
    d.rectangle([P(0.0, 0.925), P(1.0, 0.935)], fill=dark)


def fog_banks(img, rng, cond, night, haze_col):
    """Marine layer drifting around the towers (always a little; a lot in 'fog')."""
    amt = {"fog": 0.85, "clear_sky": 0.0, "partly_cloudy": 0.10, "overcast": 0.22, "snow": 0.30}.get(cond, 0.26)
    if amt <= 0:
        return
    n = m.fbm(rng, SW, SH, octaves=4, base=2)
    band = np.exp(-(((np.arange(SH) - SH * (0.58 if cond != "fog" else 0.45)) / (SH * (0.12 if cond != "fog" else 0.30))) ** 2))[:, None]
    a = np.clip((n - 0.38) * 2.2, 0, 1) * band * amt
    img[:] = m.blend(img, haze_col, a)


def painterly(img, seed):
    """Oil-painting look: flow-warped brush strokes, edge-preserving smoothing, soft canvas grain."""
    import cv2
    from scipy.ndimage import gaussian_filter
    rng = np.random.default_rng(seed)
    h, w = img.shape[:2]
    a = np.clip(img, 0, 255).astype(np.uint8)
    # brush-stroke displacement: smooth noise field, stretched horizontally (strokes follow the water/sky)
    dx = gaussian_filter(rng.standard_normal((h, w)), (1.2 * SS, 5.0 * SS))
    dy = gaussian_filter(rng.standard_normal((h, w)), (1.2 * SS, 5.0 * SS))
    dx = dx / (np.abs(dx).max() + 1e-6) * 1.1 * SS
    dy = dy / (np.abs(dy).max() + 1e-6) * 0.6 * SS
    gx, gy = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
    a = cv2.remap(a, gx + dx.astype(np.float32), gy + dy.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    a = cv2.edgePreservingFilter(a, flags=1, sigma_s=22, sigma_r=0.28)
    a = cv2.bilateralFilter(a, 7, 28, 6)
    f = a.astype(float)
    # canvas weave + stroke luminance variation
    yy, xx = np.mgrid[0:h, 0:w]
    weave = 0.5 * np.sin(xx * 2.1 / SS * 1.0) * np.sin(yy * 2.1 / SS * 1.0)
    streak = gaussian_filter(rng.standard_normal((h, w)), (0.8 * SS, 4.0 * SS))
    streak = streak / (streak.std() + 1e-6)
    f = f * (1 + 0.012 * streak[:, :, None]) + weave[:, :, None] * 1.6
    return np.clip(f, 0, 255)


def render(cond, night, seed):
    rng = np.random.default_rng(seed)
    pal = (NIGHT_SKY if night else SKY)[cond]
    haze_col = np.array(pal[1], float)
    img = m.vgrad(pal[0], pal[1], 0, int(SH * HORIZON))

    # celestial
    sun_visible = cond in ("clear_sky", "partly_cloudy")
    if night:
        if sun_visible:
            m.draw_stars(img, rng, 260 if cond == "clear_sky" else 150)
            m.draw_disc(img, SW * 0.84, SH * 0.16, 12 * SS, (245, 245, 225), 90 * SS, (120, 140, 200), 0.45)
        elif cond in ("overcast", "drizzle", "snow", "sleet", "fog"):
            m.draw_disc(img, SW * 0.84, SH * 0.16, 11 * SS, (200, 205, 215), 80 * SS, (120, 130, 160), 0.18)
    elif sun_visible:
        m.draw_disc(img, SW * 0.86, SH * 0.30, 11 * SS, (255, 250, 220), 120 * SS, (255, 240, 190), 0.65)

    cov = {"clear_sky": 0.0, "partly_cloudy": 0.42, "overcast": 1.0, "fog": 0.0, "drizzle": 0.95,
           "rain": 1.0, "heavy_rain": 1.0, "snow": 0.95, "thunderstorm": 1.0, "sleet": 0.95}[cond]
    if cov > 0:
        if night:
            lit, dark = tuple(np.array(pal[1]) * 1.2), tuple(np.array(pal[0]) * 0.9)
        else:
            lit, dark = {
                "partly_cloudy": ((255, 255, 255), (170, 185, 205)),
                "overcast": ((204, 208, 212), (142, 148, 158)),
                "drizzle": ((178, 186, 194), (120, 128, 140)),
                "rain": ((140, 150, 160), (92, 100, 112)),
                "heavy_rain": ((100, 108, 120), (56, 62, 74)),
                "snow": ((226, 230, 238), (176, 184, 198)),
                "thunderstorm": ((78, 84, 96), (30, 34, 44)),
                "sleet": ((170, 180, 192), (116, 126, 140)),
            }[cond]
        m.clouds(img, rng, cov, lit, dark, y_max=0.62 if cond != "partly_cloudy" else 0.5,
                 softness=0.10 if cond == "partly_cloudy" else 0.35, sharp=0.7 if cond == "partly_cloudy" else 1.0)
    if cond == "thunderstorm":
        m.lightning(img, rng, night)

    # horizon haze, far land
    pil = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
    draw_far_land(pil, haze_col, night, min(0.95, HAZE[cond] + 0.30), min(0.95, HAZE[cond] + 0.42), cond)
    img = np.asarray(pil, float)
    hzb = np.exp(-(((np.arange(SH) - SH * HORIZON) / (SH * 0.07)) ** 2))[:, None]
    img = m.blend(img, haze_col, hzb * (0.30 if cond != "fog" else 0.65))

    # water
    water_and_land(img, rng, cond, night, haze_col)

    # bridge, then foreground land
    pil = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
    bridge(pil, haze_col, night, cond)
    img = np.asarray(pil, float)
    fog_banks(img, rng, cond, night, haze_col)
    pil = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
    foreground(pil, night, cond, haze_col)
    img = np.asarray(pil, float)
    if cond == "fog":
        n = m.fbm(rng, SW, SH, octaves=4, base=2)
        img = m.blend(img, haze_col, np.clip(0.25 + n * 0.4, 0, 1) * 0.45)

    # precipitation
    if cond == "drizzle":
        m.rain_layer(img, rng, 520, 9 * SS, 0.18, (205, 215, 225), 0.55)
    elif cond == "rain":
        m.rain_layer(img, rng, 420, 22 * SS, 0.25, (210, 222, 235), 0.45)
    elif cond == "heavy_rain":
        m.rain_layer(img, rng, 1000, 30 * SS, 0.32, (205, 218, 235), 0.42)
    elif cond == "thunderstorm":
        m.rain_layer(img, rng, 800, 28 * SS, 0.34, (190, 205, 228), 0.40)
    elif cond == "snow":
        m.snow_layer(img, rng, 520)
    elif cond == "sleet":
        m.rain_layer(img, rng, 420, 14 * SS, 0.30, (205, 220, 238), 0.55)
        m.snow_layer(img, rng, 130, (230, 238, 250))

    img = painterly(img, seed)

    # soft vignette keeps the watch text readable at the corners
    yy, xx = np.mgrid[0:SH, 0:SW]
    v = 1 - 0.16 * (((xx - SW / 2) / (SW / 2)) ** 2 + ((yy - SH / 2) / (SH / 2)) ** 2) / 2
    img = img * v[:, :, None]
    out = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).resize((W, H), Image.LANCZOS)
    return out


def main():
    out_dir = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "..", "resources", SHAPE, "weatherbg", "golden_gate")
    os.makedirs(out_dir, exist_ok=True)
    seed = 300
    for cond in CONDITIONS:
        for night in (False, True):
            seed += 1
            q = m.pebble_quantize(render(cond, night, seed))
            name = "%s_%s.png" % (cond, "night" if night else "day")
            path = os.path.join(out_dir, name)
            q.save(path, optimize=True)
            print("%-28s %6d bytes" % (name, os.path.getsize(path)))


if __name__ == "__main__":
    main()
