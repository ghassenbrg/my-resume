#!/usr/bin/env python3
"""Build public/globe/land.bin, the land dots of the hero globe.

Usage: python3 scripts/globe/build-land.py <equirectangular-earth-image> [points]

The image is only read to decide "land or sea" for evenly spread points on a
sphere (a Fibonacci lattice); it is not shipped. Any equirectangular Earth map
with a dark blue ocean works. The committed file was built from a 2048x1024
NASA Blue Marble map (public domain).

Output: little-endian Int16 pairs, latitude then longitude, in hundredths of a
degree, one pair per land point.
"""
import math
import struct
import sys
from pathlib import Path

from PIL import Image, ImageFilter

source = Path(sys.argv[1])
total = int(sys.argv[2]) if len(sys.argv) > 2 else 18000
target = Path(__file__).resolve().parents[2] / 'public' / 'globe' / 'land.bin'

image = Image.open(source).convert('RGB').resize((1440, 720), Image.LANCZOS)


def is_land(pixel):
    red, green, blue = pixel
    # Ocean in the source is a flat dark navy; lakes are a bright cyan.
    ocean = blue > red + 18 and blue > green + 12 and red < 70
    lake = blue > red + 40 and green > red + 25
    return not (ocean or lake)


mask = Image.new('L', image.size)
raw = image.tobytes()
mask.putdata([255 if is_land(raw[i:i + 3]) else 0 for i in range(0, len(raw), 3)])
# A light blur and threshold removes single-pixel islands and coastline noise.
mask = mask.filter(ImageFilter.GaussianBlur(1.2))
width, height = mask.size
pixels = mask.load()

golden = math.pi * (3 - math.sqrt(5))
points = []
for index in range(total):
    y = 1 - (index + 0.5) * 2 / total
    lat = math.degrees(math.asin(y))
    lon = (math.degrees(golden * index) + 180) % 360 - 180
    if lat < -60:
        continue  # Antarctica never faces the viewer and only adds weight.
    px = min(width - 1, int((lon + 180) / 360 * width))
    py = min(height - 1, int((90 - lat) / 180 * height))
    if pixels[px, py] >= 128:
        points.append((round(lat * 100), round(lon * 100)))

target.parent.mkdir(parents=True, exist_ok=True)
target.write_bytes(b''.join(struct.pack('<hh', lat, lon) for lat, lon in points))
print(f'{len(points)} land points of {total} -> {target} ({target.stat().st_size} bytes)')
