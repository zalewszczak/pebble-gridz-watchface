#!/usr/bin/env python3
"""Draws the bell / bell_off icon art (the source PNGs of the icon atlases).

The Modern source zip this tree was merged from shipped no resources, so the bell art was not available; these
are redrawn in the same pixel style as the other icons. Edit the ASCII shapes below and run this script, then
scripts/generate-icon-atlas.py (node scripts/generate-all.js runs both).  Needs Pillow.
"""
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

SIMPLE16 = """
.......##.......
.....######.....
....########....
....########....
....########....
...##########...
...##########...
..############..
..############..
.##############.
................
......####......
""".split()
HOLLOW16 = """
.......##.......
.....##..##.....
....#......#....
....#......#....
....#......#....
...#........#...
...#........#...
..#..........#..
..#..........#..
.##############.
................
......####......
""".split()
SIMPLE12 = """
.....##.....
....####....
...######...
...######...
..########..
..########..
.##########.
............
....####....
""".split()
HOLLOW12 = """
.....##.....
....#..#....
...#....#...
...#....#...
..#......#..
..#......#..
.##########.
............
....####....
""".split()

GOLD, GOLD_EDGE, RED = (255, 170, 0, 255), (170, 85, 0, 255), (255, 0, 0, 255)


def blank(w, h):
    return Image.new('RGBA', (w, h), (0, 0, 0, 0))


def paint(rows, w, h, color, oy=0):
    im = blank(w, h)
    for y, row in enumerate(rows):
        for x, c in enumerate(row):
            if c == '#':
                im.putpixel((x, y + oy), color)
    return im


def slash(im, w, h, color, thick):
    """Diagonal 'off' stroke from top-left to bottom-right with a clear halo on both sides."""
    px = im.load()
    n = min(w, h) - 2
    pts = [(1 + i, 1 + i) for i in range(n)]
    for (x, y) in pts:
        for dx in range(-1, thick + 1):
            for dy in range(-1, thick + 1):
                xx, yy = x + dx, y + dy
                if 0 <= xx < w and 0 <= yy < h:
                    px[xx, yy] = (0, 0, 0, 0)
    for (x, y) in pts:
        for t in range(thick):
            if x + t < w:
                px[x + t, y] = color
    return im


def fullcolor(off):
    im = blank(16, 16)
    rows = SIMPLE16
    for y, row in enumerate(rows):
        for x, c in enumerate(row):
            if c == '#':
                im.putpixel((x, y + 1), GOLD)
    px = im.load()
    for y in range(16):
        for x in range(16):
            if px[x, y][3]:
                edge = any(not (0 <= x + dx < 16 and 0 <= y + dy < 16) or px[x + dx, y + dy][3] == 0
                           for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
                if edge:
                    px[x, y] = GOLD_EDGE
    if off:
        slash(im, 16, 16, RED, 2)
    return im


def save(im, *parts):
    path = os.path.join(ROOT, 'resources', *parts)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.save(path)


for name, off in (('bell', False), ('bell_off', True)):
    s = paint(SIMPLE16, 16, 16, (0, 0, 0, 255), 1)
    h = paint(HOLLOW16, 16, 16, (0, 0, 0, 255), 1)
    l_s = paint(SIMPLE12, 12, 12, (0, 0, 0, 255), 1)
    l_h = paint(HOLLOW12, 12, 12, (0, 0, 0, 255), 1)
    if off:
        slash(s, 16, 16, (0, 0, 0, 255), 2)
        slash(h, 16, 16, (0, 0, 0, 255), 2)
        slash(l_s, 12, 12, (0, 0, 0, 255), 1)
        slash(l_h, 12, 12, (0, 0, 0, 255), 1)
    save(s, 'common', 'images', 'simple', name + '.png')
    save(h, 'common', 'images', 'hollow', name + '.png')
    save(fullcolor(off), 'common', 'images', 'fullcolor', name + '.png')
print('bell icons written')
