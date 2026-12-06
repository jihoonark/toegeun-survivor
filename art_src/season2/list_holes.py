# 흰 배경을 지운 뒤에도 남은 "갇힌 순백 덩어리"의 위치와 크기를 보여 준다 (지울 곳을 고르는 용도)
#   python -I list_holes.py <시트 png> x0 y0 x1 y1
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, r'D:\AI_WORK\youtube-content-2\tools')
from char_tools import cutout  # noqa: E402

sheet, *box = sys.argv[1:]
box = tuple(int(v) for v in box)
tmp = Path(__file__).resolve().parent / '_holes_tmp.png'
Image.open(sheet).convert('RGB').crop(box).save(tmp)
im = cutout(tmp)
tmp.unlink()
a = np.asarray(im)
rgb = a[..., :3].astype(np.int16)
pure = (rgb.min(axis=2) >= 244) & ((rgb.max(axis=2) - rgb.min(axis=2)) <= 10) & (a[..., 3] > 0)
h, w = pure.shape
seen = np.zeros((h, w), bool)
print('size', w, h)
for y0, x0 in zip(*np.nonzero(pure)):
    if seen[y0, x0]:
        continue
    comp = [(y0, x0)]
    seen[y0, x0] = True
    q = deque(comp)
    while q:
        y, x = q.popleft()
        for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= ny < h and 0 <= nx < w and pure[ny, nx] and not seen[ny, nx]:
                seen[ny, nx] = True
                q.append((ny, nx))
                comp.append((ny, nx))
    if len(comp) >= 40:
        ys, xs = zip(*comp)
        print(f'area={len(comp):5d} center=({sum(xs)//len(xs)},{sum(ys)//len(ys)}) box=({min(xs)},{min(ys)})-({max(xs)},{max(ys)}) seed=({ys[0]},{xs[0]})')
