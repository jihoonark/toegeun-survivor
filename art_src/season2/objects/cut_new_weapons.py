# 새 무기 아이콘 3개와 필살기 컷인(투명 배경, 한 줄 4칸)을 빈 세로줄로 나눠 오려 public/s2 에
from pathlib import Path
import numpy as np
from PIL import Image

D = Path(__file__).resolve().parent
S2 = D.parent
OUT = S2.parents[1] / 'public' / 's2'
R = 2
NAMES = [('proj-lanyard', 'h', 16), ('proj-glasses', 'w', 15), ('proj-slippers', 'w', 15), ('cutin-hero', 'h', 120)]

im = Image.open(D / 'new_weapons.png').convert('RGBA')
alpha = np.asarray(im)[..., 3] > 40
cols = alpha.sum(axis=0) > 2
segs, start = [], None
for x, filled in enumerate(cols):
    if filled and start is None:
        start = x
    if not filled and start is not None:
        if x - start > 40:
            segs.append((start, x))
        start = None
if start is not None:
    segs.append((start, len(cols)))
assert len(segs) == 4, segs
for (name, axis, size), (x0, x1) in zip(NAMES, segs):
    piece = im.crop((x0, 0, x1, im.height))
    piece = piece.crop(piece.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
    piece.save(S2 / 'cut' / f'{name}.png')
    s = size * R / (piece.height if axis == 'h' else piece.width)
    piece.resize((round(piece.width * s), round(piece.height * s)), Image.LANCZOS).save(OUT / f'{name}.png')
print('ok', segs)
