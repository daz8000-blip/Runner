#!/usr/bin/env python3
"""
Generate the placeholder sprite part set and the manifest that indexes it.

The placeholders are deliberately schematic: they exist so the compositor,
palette swapping and the editor can be built and tested end to end before any
real art lands. Replace them a file at a time (see docs/sprite-pipeline.md) —
nothing in the code needs to change when you do.

    pip install pillow
    python3 scripts/make-placeholder-parts.py

Writes public/sprites/**.png and public/sprites/manifest.json.
"""

import json
import os
from PIL import Image

W, H = 32, 64
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'sprites')

# The ramp key. Art is authored in these exact colours; the compositor swaps
# them for whatever the runner has chosen. Anything else is passed through.
INK = (0, 0, 0)
RAMP = [(0x40, 0x17, 0x3f), (0x7a, 0x2c, 0x78), (0xb4, 0x4f, 0xb0), (0xef, 0x9b, 0xec)]
ACCENT = [(0x06, 0x3b, 0x3b), (0x0d, 0x73, 0x73), (0x19, 0xb3, 0xb3), (0x5f, 0xe6, 0xe6)]

# Shorthand used by the part definitions below.
K = 'ink'
S, B, L, HI = 's', 'b', 'l', 'h'          # primary ramp: shadow, base, light, highlight
AS, AB, AL = 'as', 'ab', 'al'             # accent ramp
COLORS = {
    K: INK,
    S: RAMP[0], B: RAMP[1], L: RAMP[2], HI: RAMP[3],
    AS: ACCENT[0], AB: ACCENT[1], AL: ACCENT[2],
    'white': (255, 255, 255),
    'pupil': (24, 24, 27),
    'gold': (250, 204, 21),
    'gold_lt': (254, 240, 138),
    'gold_dk': (202, 138, 4),
    'led': (34, 197, 94),
}


def img():
    return Image.new('RGBA', (W, H), (0, 0, 0, 0))


def rect(im, x, y, w, h, key):
    r, g, b = COLORS[key]
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            if 0 <= xx < W and 0 <= yy < H:
                im.putpixel((xx, yy), (r, g, b, 255))


def save(im, rel):
    path = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.save(path, optimize=True)
    return rel


# ---------------------------------------------------------------------------
# Body template. Every part is drawn against these landmarks, which is what
# keeps the parts registered to each other.
#
#   head    x 9..23   y  8..26
#   ears    x 7..9 / 23..25   y 16..20
#   neck    x14..18   y 26..28
#   torso   x10..22   y 28..44
#   arms    x 7..10 / 22..25  y 29..44
#   hips    x10..22   y 44..50
#   legs    x12..15 / 17..20  y 50..58
#   feet    x10..15 / 17..22  y 58..63
# ---------------------------------------------------------------------------

parts = {}


def body(face_shape):
    im = img()
    rect(im, 9, 8, 14, 18, B)                       # head
    rect(im, 10, 9, 12, 2, L)                       # forehead light
    rect(im, 9, 24, 14, 2, S)                       # jaw shadow
    if face_shape == 'chibi_oval':
        rect(im, 9, 23, 1, 3, K)
        rect(im, 22, 23, 1, 3, K)
    if face_shape == 'chibi_cute':
        rect(im, 9, 24, 2, 2, K)
        rect(im, 21, 24, 2, 2, K)
    rect(im, 7, 16, 2, 4, B)                        # ears
    rect(im, 23, 16, 2, 4, B)
    rect(im, 14, 26, 4, 2, S)                       # neck
    rect(im, 10, 28, 12, 16, B)                     # torso
    rect(im, 7, 29, 3, 15, B)                       # arms
    rect(im, 22, 29, 3, 15, B)
    rect(im, 7, 44, 3, 3, B)                        # hands
    rect(im, 22, 44, 3, 3, B)
    rect(im, 12, 50, 3, 8, B)                       # legs
    rect(im, 17, 50, 3, 8, B)
    rect(im, 12, 54, 1, 4, S)
    rect(im, 17, 54, 1, 4, S)
    return im


for fid in ('chibi_round', 'chibi_oval', 'chibi_cute'):
    parts.setdefault('body', {})[fid] = save(body(fid), f'body/{fid}.png')


def eyes(style):
    im = img()
    if style == 'zen':
        rect(im, 11, 18, 4, 1, K)
        rect(im, 17, 18, 4, 1, K)
        return im
    if style == 'happy':
        rect(im, 11, 18, 1, 1, K); rect(im, 12, 17, 2, 1, K); rect(im, 14, 18, 1, 1, K)
        rect(im, 18, 18, 1, 1, K); rect(im, 19, 17, 2, 1, K); rect(im, 21, 18, 1, 1, K)
        return im
    if style == 'cool_shades':
        rect(im, 9, 16, 14, 4, 'pupil')
        rect(im, 10, 17, 2, 1, 'white')
        return im
    rect(im, 11, 16, 4, 4, 'white')                 # sclera
    rect(im, 17, 16, 4, 4, 'white')
    if style == 'wink':
        rect(im, 17, 16, 4, 4, (0, 0, 0, 0) and 'white')
        rect(im, 17, 18, 4, 1, K)
    if style in ('determined', 'focused'):
        rect(im, 10, 15, 5, 1, K)                   # brows
        rect(im, 17, 15, 5, 1, K)
    rect(im, 12, 17, 2, 2, 'pupil')
    if style != 'wink':
        rect(im, 18, 17, 2, 2, 'pupil')
    if style == 'sparkle':
        rect(im, 12, 17, 1, 1, 'white')
        rect(im, 18, 17, 1, 1, 'white')
    return im


for eid in ('determined', 'happy', 'focused', 'wink', 'sparkle', 'zen', 'cool_shades'):
    parts.setdefault('eyes', {})[eid] = save(eyes(eid), f'eyes/{eid}.png')


# Hair — front (over the head) and back (tails behind the body).
HAIR_FRONT = {
    'crop':           [(9, 6, 14, 6, B), (10, 6, 12, 1, L), (8, 8, 1, 6, S), (23, 8, 1, 6, S)],
    'crew_cut':       [(9, 7, 14, 4, B), (10, 7, 12, 1, L)],
    'fade':           [(9, 5, 14, 5, B), (10, 5, 12, 1, L), (8, 10, 1, 4, S), (23, 10, 1, 4, S)],
    'spiky':          [(9, 7, 14, 4, B), (10, 3, 3, 4, B), (14, 2, 4, 5, B), (19, 3, 3, 4, B), (9, 7, 14, 1, L)],
    'bob':            [(8, 6, 16, 6, B), (7, 10, 2, 10, B), (23, 10, 2, 10, B), (9, 6, 14, 1, L)],
    'ponytail':       [(9, 6, 14, 5, B), (10, 6, 12, 1, L)],
    'flowing':        [(8, 5, 16, 6, B), (9, 5, 14, 1, L)],
    'curly_bun':      [(9, 6, 14, 5, B), (13, 1, 6, 5, B), (14, 1, 4, 1, L)],
    'afro':           [(6, 3, 20, 9, B), (5, 5, 22, 7, B), (7, 4, 18, 1, L)],
    'headband_curls': [(8, 4, 16, 5, B), (9, 3, 4, 2, B), (14, 2, 4, 2, B), (19, 3, 4, 2, B),
                       (8, 9, 16, 2, AB), (9, 9, 14, 1, AL), (8, 11, 2, 5, B), (22, 11, 2, 5, B)],
}
HAIR_BACK = {
    'ponytail':  [(23, 9, 5, 12, B), (23, 8, 3, 2, AB)],
    'flowing':   [(24, 9, 4, 20, B), (4, 9, 4, 18, B)],
    'curly_bun': [(23, 10, 2, 6, B), (7, 10, 2, 6, B)],
}
for hid, rects in HAIR_FRONT.items():
    im = img()
    for r in rects:
        rect(im, *r)
    parts.setdefault('hair_front', {})[hid] = save(im, f'hair_front/{hid}.png')
for hid, rects in HAIR_BACK.items():
    im = img()
    for r in rects:
        rect(im, *r)
    parts.setdefault('hair_back', {})[hid] = save(im, f'hair_back/{hid}.png')


FACIAL = {
    'stubble':     [(11, 22, 1, 1, S), (14, 23, 1, 1, S), (17, 22, 1, 1, S), (20, 23, 1, 1, S), (15, 24, 2, 1, S)],
    'mustache':    [(12, 21, 8, 2, B), (13, 22, 6, 1, S)],
    'short_beard': [(13, 23, 6, 3, B), (12, 21, 8, 1, B), (14, 25, 4, 1, S)],
    'beard':       [(10, 20, 2, 6, B), (20, 20, 2, 6, B), (11, 23, 10, 3, B), (12, 21, 8, 1, B), (12, 25, 8, 1, S)],
}
for fid, rects in FACIAL.items():
    im = img()
    for r in rects:
        rect(im, *r)
    parts.setdefault('facial_hair', {})[fid] = save(im, f'facial_hair/{fid}.png')


EYEWEAR = {
    'glasses':        [(10, 15, 5, 1, B), (10, 20, 5, 1, B), (10, 16, 1, 4, B), (14, 16, 1, 4, B),
                       (17, 15, 5, 1, B), (17, 20, 5, 1, B), (17, 16, 1, 4, B), (21, 16, 1, 4, B),
                       (15, 17, 2, 1, B), (11, 16, 1, 1, 'white')],
    'sunglasses':     [(9, 15, 14, 5, K), (10, 16, 5, 3, B), (17, 16, 5, 3, B), (11, 16, 2, 1, 'white')],
    'retro_aviators': [(10, 15, 5, 5, B), (17, 15, 5, 5, B), (15, 16, 2, 1, L), (10, 15, 5, 1, L), (11, 16, 1, 1, 'white')],
    'visor':          [(9, 15, 14, 5, B), (9, 15, 14, 1, L), (10, 18, 4, 1, 'white')],
}
for eid, rects in EYEWEAR.items():
    im = img()
    for r in rects:
        rect(im, *r)
    parts.setdefault('eyewear', {})[eid] = save(im, f'eyewear/{eid}.png')


TOPS = {
    'tech_tee':        [(10, 28, 12, 16, B), (11, 29, 10, 1, L), (7, 29, 3, 5, B), (22, 29, 3, 5, B)],
    'singlet':         [(12, 28, 8, 16, B), (13, 29, 6, 1, L)],
    'retro_tank':      [(12, 28, 8, 16, B), (12, 33, 8, 1, AB), (12, 36, 8, 1, AB)],
    'crop_top':        [(12, 28, 8, 8, B), (13, 29, 6, 1, L)],
    'finisher_jersey': [(10, 28, 12, 16, B), (10, 33, 12, 4, AB), (10, 33, 12, 1, AL),
                        (7, 29, 3, 5, B), (22, 29, 3, 5, B), (14, 35, 4, 1, B)],
    'hoodie':          [(10, 28, 12, 16, B), (11, 26, 10, 3, S), (13, 38, 6, 3, S),
                        (7, 29, 3, 9, B), (22, 29, 3, 9, B), (15, 29, 1, 4, 'white'), (17, 29, 1, 4, 'white')],
    'windbreaker':     [(10, 28, 12, 16, B), (11, 28, 10, 1, AB), (15, 28, 1, 16, AB), (16, 28, 1, 16, S),
                        (7, 29, 3, 9, B), (22, 29, 3, 9, B)],
}
for tid, rects in TOPS.items():
    im = img()
    for r in rects:
        rect(im, *r)
    parts.setdefault('top', {})[tid] = save(im, f'top/{tid}.png')


OUTER = {
    'hydration_vest': [(9, 28, 4, 13, B), (19, 28, 4, 13, B), (9, 28, 1, 13, S), (22, 28, 1, 13, S),
                       (10, 32, 2, 3, S), (20, 32, 2, 3, S), (13, 31, 6, 1, K), (15, 31, 2, 1, L)],
    'windbreaker':    [(9, 28, 4, 16, B), (19, 28, 4, 16, B), (9, 28, 1, 16, S), (22, 28, 1, 16, S),
                       (12, 27, 8, 1, L)],
}
for oid, rects in OUTER.items():
    im = img()
    for r in rects:
        rect(im, *r)
    parts.setdefault('outerwear', {})[oid] = save(im, f'outerwear/{oid}.png')


BOTTOMS = {
    'split_shorts':   [(10, 44, 12, 6, B), (10, 43, 12, 1, S), (10, 47, 1, 3, S), (21, 47, 1, 3, S), (15, 48, 2, 2, K)],
    'track_shorts':   [(10, 44, 12, 8, B), (10, 43, 12, 1, S), (15, 49, 2, 3, K)],
    'retro_shorties': [(10, 44, 12, 5, B), (10, 43, 12, 1, S), (10, 48, 12, 1, AB), (15, 47, 2, 2, K)],
    'spats_2in1':     [(10, 44, 12, 6, B), (10, 43, 12, 1, S), (12, 50, 3, 4, S), (17, 50, 3, 4, S), (15, 48, 2, 2, K)],
    'tights':         [(10, 44, 12, 6, B), (10, 43, 12, 1, S), (12, 50, 3, 8, B), (17, 50, 3, 8, B),
                       (12, 50, 1, 8, L), (17, 50, 1, 8, L), (15, 48, 2, 2, K)],
}
for bid, rects in BOTTOMS.items():
    im = img()
    for r in rects:
        rect(im, *r)
    parts.setdefault('bottom', {})[bid] = save(im, f'bottom/{bid}.png')


SHOES = {
    'daily_trainer': [(10, 58, 6, 3, B), (17, 58, 6, 3, B), (10, 61, 6, 2, 'white'), (17, 61, 6, 2, 'white'),
                      (10, 58, 2, 1, L), (17, 58, 2, 1, L)],
    'trail_shoes':   [(10, 58, 6, 4, B), (17, 58, 6, 4, B), (10, 62, 6, 1, AS), (17, 62, 6, 1, AS),
                      (11, 63, 1, 1, AS), (13, 63, 1, 1, AS), (18, 63, 1, 1, AS), (20, 63, 1, 1, AS)],
    'carbon_racer':  [(10, 58, 6, 3, B), (17, 58, 6, 3, B), (10, 61, 6, 1, 'white'), (17, 61, 6, 1, 'white'),
                      (10, 62, 6, 1, AB), (17, 62, 6, 1, AB)],
    'cyber_kicks':   [(10, 58, 6, 3, B), (17, 58, 6, 3, B), (10, 61, 6, 1, AL), (17, 61, 6, 1, AL),
                      (10, 62, 6, 1, K), (17, 62, 6, 1, K), (11, 60, 1, 1, AL), (18, 60, 1, 1, AL)],
    'gold_spikes':   [(10, 58, 6, 3, 'gold'), (17, 58, 6, 3, 'gold'), (10, 61, 6, 1, 'gold_lt'),
                      (17, 61, 6, 1, 'gold_lt'), (10, 62, 6, 1, 'gold_dk'), (17, 62, 6, 1, 'gold_dk'),
                      (11, 63, 1, 1, 'white'), (18, 63, 1, 1, 'white')],
}
for sid, rects in SHOES.items():
    im = img()
    for r in rects:
        rect(im, *r)
    parts.setdefault('shoes', {})[sid] = save(im, f'shoes/{sid}.png')


HEADGEAR = {
    'cap':          [(9, 5, 14, 6, B), (10, 4, 12, 2, B), (11, 5, 10, 1, L), (7, 10, 18, 2, S),
                     (8, 10, 16, 1, B), (15, 3, 2, 1, S)],
    'backward_cap': [(9, 5, 14, 6, B), (10, 4, 12, 2, B), (11, 5, 10, 1, L), (23, 7, 5, 2, B),
                     (10, 10, 12, 1, S), (13, 10, 6, 1, 'white')],
    'visor':        [(8, 9, 16, 2, B), (6, 11, 20, 2, B), (7, 11, 18, 1, L)],
    'headband':     [(8, 9, 16, 3, B), (9, 9, 14, 1, L)],
    'beanie':       [(8, 4, 16, 7, B), (9, 4, 14, 1, L), (8, 9, 16, 2, S), (14, 1, 4, 3, L)],
    'headphones':   [(9, 3, 14, 2, S), (10, 2, 12, 1, B), (7, 4, 2, 4, S), (23, 4, 2, 4, S),
                     (6, 15, 3, 6, B), (23, 15, 3, 6, B), (7, 17, 1, 1, 'led'), (24, 17, 1, 1, 'led')],
    'halo_crown':   [(10, 0, 12, 2, 'gold'), (9, 1, 14, 1, 'gold_lt'), (9, 2, 14, 1, 'gold_dk')],
}
for aid, rects in HEADGEAR.items():
    im = img()
    for r in rects:
        rect(im, *r)
    parts.setdefault('headgear', {})[aid] = save(im, f'headgear/{aid}.png')


# The watch is a fixed accessory rather than a variant set.
im = img()
rect(im, 6, 42, 4, 3, K)
rect(im, 7, 43, 2, 1, AL)
parts.setdefault('watch', {})['on'] = save(im, 'watch/on.png')


manifest = {
    'version': 1,
    'placeholders': True,
    'canvas': {'width': W, 'height': H},
    'rampKey': {
        'ink': '#000000',
        'primary': ['#40173f', '#7a2c78', '#b44fb0', '#ef9bec'],
        'accent': ['#063b3b', '#0d7373', '#19b3b3', '#5fe6e6'],
    },
    # Draw order, back to front. `configKey` names the field of
    # ChibiAvatarConfig that selects the variant; `palette`/`accent` name the
    # colour roles the two ramps are recoloured with.
    'slots': [
        {'id': 'hair_back', 'z': 0, 'configKey': 'hairStyle', 'palette': 'hair', 'accent': 'accessory'},
        {'id': 'body', 'z': 10, 'configKey': 'faceShape', 'palette': 'skin', 'fallback': 'chibi_round'},
        {'id': 'bottom', 'z': 20, 'configKey': 'bottomType', 'palette': 'bottom', 'accent': 'topAccent'},
        {'id': 'shoes', 'z': 25, 'configKey': 'shoeType', 'palette': 'shoe', 'accent': 'shoeAccent'},
        {'id': 'top', 'z': 30, 'configKey': 'topType', 'palette': 'top', 'accent': 'topAccent'},
        {'id': 'outerwear', 'z': 40, 'configKey': 'outerwear', 'palette': 'outerwear', 'accent': 'topAccent'},
        {'id': 'watch', 'z': 45, 'configKey': 'hasGpsWatch', 'palette': 'skin', 'accent': 'watch'},
        {'id': 'eyes', 'z': 50, 'configKey': 'eyeStyle', 'palette': 'skin', 'accent': 'eye'},
        {'id': 'facial_hair', 'z': 55, 'configKey': 'facialHair', 'palette': 'facialHair', 'accent': 'facialHair'},
        {'id': 'eyewear', 'z': 60, 'configKey': 'eyewear', 'palette': 'eyewear', 'accent': 'eyewear'},
        {'id': 'hair_front', 'z': 70, 'configKey': 'hairStyle', 'palette': 'hair', 'accent': 'accessory'},
        {'id': 'headgear', 'z': 80, 'configKey': 'accessoryType', 'palette': 'accessory', 'accent': 'accessory'},
    ],
    'parts': parts,
}

with open(os.path.join(OUT, 'manifest.json'), 'w') as f:
    json.dump(manifest, f, indent=2, sort_keys=True)
    f.write('\n')

print(f'wrote {sum(len(v) for v in parts.values())} parts + manifest.json to public/sprites/')
