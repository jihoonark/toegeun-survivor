# 11층 그림을 오려 게임 크기로 public/s2 에 내보낸다
#   바닥(floor-11), 영업 책상·실적 그래프 판·영업 화이트보드(props_11), 실적 그래프·실적 압박 몬스터(monsters_11)
# 배경이 초록(크로마키)이면 초록을 지우고, 이미 투명하면 그대로 (12층 cut12.py 와 같은 방식)
from pathlib import Path
import numpy as np
from PIL import Image

D = Path(__file__).resolve().parent
S2 = D.parent
CUT = S2 / 'cut'
OUT = S2.parents[1] / 'public' / 's2'
R = 2


def load_from(path):
    im = Image.open(path).convert('RGBA')
    a = np.asarray(im).copy()
    if a[0, 0, 3] > 200:  # 초록 배경
        r, g, b = a[..., 0].astype(int), a[..., 1].astype(int), a[..., 2].astype(int)
        green = (g > 150) & (g - np.maximum(r, b) > 60)
        a[green, 3] = 0
        edge = (g - np.maximum(r, b) > 25) & ~green
        a[edge, 1] = np.maximum(r, b)[edge]
    return Image.fromarray(a)


def trim(im):
    bb = im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()
    return im.crop(bb) if bb else im


def split_row(im, n):
    """빈 세로줄로 n 덩어리로 나눈다 (못 나누면 n 등분)"""
    filled = (np.asarray(im)[..., 3] > 40).sum(axis=0) > 2
    segs, start = [], None
    for x, f in enumerate(filled):
        if f and start is None:
            start = x
        if not f and start is not None:
            if x - start > 30:
                segs.append((start, x))
            start = None
    if start is not None:
        segs.append((start, len(filled)))
    if len(segs) != n:
        print('split fallback', segs)
        w = im.width
        segs = [(w * i // n, w * (i + 1) // n) for i in range(n)]
    return [trim(im.crop((a, 0, b, im.height))) for a, b in segs]


def export(name, im, axis, size):
    im.save(CUT / f'{name}.png')
    s = size * R / (im.height if axis == 'h' else im.width)
    im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS).save(OUT / f'{name}.png')

done = []
if (D / 'floor_11.png').exists():
    Image.open(D / 'floor_11.png').convert('RGB').resize((96 * R, 96 * R), Image.LANCZOS).save(OUT / 'floor-11.png')
    done.append('floor')
if (D / 'props_11.png').exists():
    for (name, axis, size), im in zip([('desk-sales', 'w', 56), ('graph-board', 'h', 46), ('sales-whiteboard', 'h', 44)], split_row(load_from(D / 'props_11.png'), 3)):
        export(name, im, axis, size)
    done.append('props')
if (D / 'monsters_11.png').exists():
    for (name, axis, size), im in zip([('enemy-sales-chart', 'h', 32), ('enemy-sales-pressure', 'h', 30)], split_row(load_from(D / 'monsters_11.png'), 2)):
        export(name, im, axis, size)
    done.append('monsters')

names = ['desk-sales', 'graph-board', 'sales-whiteboard', 'enemy-sales-chart', 'enemy-sales-pressure']
check = Image.new('RGBA', (5 * 220, 220), (40, 34, 56, 255))
for i, n in enumerate(names):
    f = CUT / f'{n}.png'
    if not f.exists():
        continue
    t = Image.open(f).convert('RGBA')
    t.thumbnail((200, 200))
    check.alpha_composite(t, (i * 220 + (220 - t.width) // 2, 220 - t.height - 10))
check.convert('RGB').save(S2 / 'check_11.png')
print('ok', done)
