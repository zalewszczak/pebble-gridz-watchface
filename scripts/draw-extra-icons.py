#!/usr/bin/env python3
"""Draws the "extra" icon art (resources/common/images/extra/<name>.png, 16x16, black on clear) that used to be
drawn by code in feature_vector_icons.c: flame, calendar, mountain, compass_sleep, media_note/play/pause.

The shapes are the exact point lists of the old code. The vertical offset each icon had inside its row is baked in
(the atlas draws every icon at ICON_TOP = (row - 16) / 2): mountain +2, flame +1, calendar +1, compass_sleep +2,
media glyphs 0. Edit the PNGs by hand if you want different art; generate-icon-atlas.py packs them into atlas_extra.png.
Needs Pillow."""
import os
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'resources', 'common', 'images', 'extra')


def canvas():
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0))
    return im, ImageDraw.Draw(im)


def line(d, pts, oy):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        d.line([(x0, y0 + oy), (x1, y1 + oy)], fill=(0, 0, 0, 255), width=1)


def flame():
    im, d = canvas()
    pts = [(6, 0), (8, 3), (11, 7), (11, 10), (9, 13), (6, 14), (3, 13), (1, 10), (1, 7), (3, 5), (4, 8), (5, 4)]
    d.polygon([(x, y + 1) for x, y in pts], fill=(0, 0, 0, 255))
    return im


def calendar():
    im, d = canvas()
    k = (0, 0, 0, 255)
    oy = 1
    d.rectangle([0, 2 + oy, 11, 12 + oy], outline=k)                       # page
    d.rectangle([0, 2 + oy, 11, 5 + oy], fill=k)                           # header band
    for x in (3, 7):
        d.rectangle([x, 0 + oy, x + 1, 3 + oy], fill=k)                    # binder rings
        d.rectangle([x, 8 + oy, x + 1, 9 + oy], fill=k)                    # day squares
    return im


def mountain():
    im, d = canvas()
    for tri in ([(4, 1), (0, 11), (9, 11)], [(11, 4), (6, 11), (15, 11)]):
        d.polygon([(x, y + 2) for x, y in tri], fill=(0, 0, 0, 255))
    return im


def compass_sleep():
    im, d = canvas()
    line(d, [(0, 0), (6, 0), (0, 6), (6, 6)], 2)                           # big Z
    line(d, [(5, 6), (9, 6), (5, 10), (9, 10)], 2)                         # small z
    return im


def media_note():
    im, d = canvas()
    k = (0, 0, 0, 255)
    s, x, y, head = 10, 1, 3, 3
    d.ellipse([x + head - head, y + s - 2 * head, x + head + head - 1, y + s - 1], fill=k)   # note head, radius 3
    line(d, [(x + head * 2 - 1, y + s - head), (x + head * 2 - 1, y), (x + s - 1, y + head)], 0)
    return im


def media_play():
    im, d = canvas()
    s, x, y = 10, 1, 3
    d.polygon([(x, y), (x, y + s), (x + s - 1, y + s // 2)], fill=(0, 0, 0, 255))
    return im


def media_pause():
    im, d = canvas()
    s, x, y = 10, 1, 3
    bw = max(s // 3, 2)
    d.rectangle([x, y, x + bw - 1, y + s - 1], fill=(0, 0, 0, 255))
    d.rectangle([x + s - bw, y, x + s - 1, y + s - 1], fill=(0, 0, 0, 255))
    return im


ICONS = {'flame': flame, 'calendar': calendar, 'mountain': mountain, 'compass_sleep': compass_sleep,
         'media_note': media_note, 'media_play': media_play, 'media_pause': media_pause}

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, fn in ICONS.items():
        fn().save(os.path.join(OUT, name + '.png'))
        print('wrote', os.path.relpath(os.path.join(OUT, name + '.png'), ROOT))
