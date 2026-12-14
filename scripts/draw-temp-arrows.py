"""Draws the high / low temperature arrow icons (12 px wide, baked offset +1 like the flame)."""
from PIL import Image, ImageDraw
K = (0, 0, 0, 255)
def arrow(up):
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    head = [(5, 6), (4, 7), (3, 8), (2, 9), (1, 10)]
    if up:
        d.rectangle([0, 1, 11, 2], fill=K)                       # the right-angle line at the top
        for i, (a, b) in enumerate(head): d.rectangle([a, 4 + i, b, 4 + i], fill=K)
        d.rectangle([5, 9, 6, 14], fill=K)
    else:
        d.rectangle([0, 13, 11, 14], fill=K)                     # ... at the bottom
        for i, (a, b) in enumerate(reversed(head)): d.rectangle([a, 7 + i, b, 7 + i], fill=K)
        d.rectangle([5, 1, 6, 6], fill=K)
    return im
if __name__ == '__main__':
    import sys
    for name, up in (('temp_high', True), ('temp_low', False)):
        im = arrow(up); im.save(sys.argv[1] + '/' + name + '.png')
    # enlarged preview
    sheet = Image.new('RGB', (16 * 12 * 2 + 30, 16 * 12 + 20), 'white')
    for n, up in enumerate((True, False)):
        a = arrow(up).resize((192, 192), Image.NEAREST); sheet.paste(a, (10 + n * 212, 10), a)
    sheet.save(sys.argv[2])
