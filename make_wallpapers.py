#!/usr/bin/env python3
"""Phone wallpapers (1179x2556, iPhone size) for every kit in build.py.
   python3 make_wallpapers.py   -> assets/wallpapers/ID.jpg + ID-thumb.jpg"""
import os, sys
import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
os.chdir(ROOT)
sys.path.insert(0, ROOT)
from build import KITS  # noqa: E402

W, H = 1179, 2556
OUT = 'assets/wallpapers'
os.makedirs(OUT, exist_ok=True)
FONT = '/tmp/syncopate-latin-700-normal.ttf'


def hex2rgb(h):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def spaced(draw, text, y, font, track, fill):
    widths = [draw.textlength(c, font=font) for c in text]
    total = sum(widths) + track * (len(text) - 1)
    x = (W - total) / 2
    for c, w in zip(text, widths):
        draw.text((x, y), c, font=font, fill=fill); x += w + track


def background(color):
    r, g, b = hex2rgb(color)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    base = np.full((H, W, 3), 10, np.float32)
    # floodlight from above + colour pool behind the shirt
    beam = np.clip(1 - np.abs(xx - W / 2) / (W * 0.55), 0, 1) ** 2 * np.clip(1 - yy / (H * 0.75), 0, 1) ** 1.5
    pool = np.exp(-(((xx - W / 2) / (W * 0.42)) ** 2 + ((yy - H * 0.58) / (H * 0.2)) ** 2))
    floor = np.exp(-(((xx - W / 2) / (W * 0.5)) ** 2 + ((yy - H * 0.86) / (H * 0.05)) ** 2))
    col = np.array([b, g, r], np.float32)  # BGR
    img = base + beam[..., None] * 26 + pool[..., None] * col * 0.42 + floor[..., None] * col * 0.18
    noise = np.random.default_rng(7).normal(0, 4.5, (H, W, 1)).astype(np.float32)
    img = np.clip(img + noise, 0, 255).astype(np.uint8)
    return Image.fromarray(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))


def make(k):
    bg = background(k['color'])
    kit = Image.open('assets/kits/%s.webp' % k['id']).convert('RGBA')
    kw = int(W * 0.8); kh = int(kit.height * kw / kit.width)
    kit = kit.resize((kw, kh), Image.LANCZOS)
    x, y = (W - kw) // 2, int(H * 0.58 - kh / 2)
    # soft drop shadow
    sh = Image.new('RGBA', kit.size, (0, 0, 0, 0)); sh.putalpha(kit.getchannel('A').point(lambda a: int(a * 0.65)))
    sh = Image.fromarray(cv2.GaussianBlur(np.array(sh), (0, 0), 28))
    bg.paste(sh, (x, y + 40), sh)
    bg.paste(kit, (x, y), kit)
    d = ImageDraw.Draw(bg)
    f = ImageFont.truetype(FONT, 30)
    ink = (239, 239, 236)
    ly = int(H * 0.905)
    spaced(d, 'KIT', ly + 18, f, 22, ink)
    spaced(d, 'DESIGNA', ly + 62, f, 11, ink)
    bg.save('%s/%s.jpg' % (OUT, k['id']), quality=90)
    bg.resize((360, 780), Image.LANCZOS).save('%s/%s-thumb.jpg' % (OUT, k['id']), quality=80)


if __name__ == '__main__':
    for k in KITS:
        make(k); print('wallpaper', k['id'])
