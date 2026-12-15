# 10층 그림을 오려 게임 크기로 public/s2 에 내보낸다 (12층 cut12.py 와 같은 방식)
#   바닥(floor-10), 진열장·임원 책상·트로피 받침(props_10), 회식 마이크·명함(monsters_10), 실적왕 과장 걷기·액션
from pathlib import Path
import numpy as np
from PIL import Image, ImageEnhance

D = Path(__file__).resolve().parent
S2 = D.parent
CUT = S2 / 'cut'
OUT = S2.parents[1] / 'public' / 's2'
R = 2


def load(name):
    im = Image.open(D / name).convert('RGBA')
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
        print('split fallback', n, segs)
        w = im.width
        segs = [(w * i // n, w * (i + 1) // n) for i in range(n)]
    return [trim(im.crop((a, 0, b, im.height))) for a, b in segs]


def export(name, im, axis, size):
    im.save(CUT / f'{name}.png')
    s = size * R / (im.height if axis == 'h' else im.width)
    im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS).save(OUT / f'{name}.png')


def normalize(frames):
    hmax = max(f.height for f in frames)
    wmax = max(f.width for f in frames)
    out = []
    for f in frames:
        c = Image.new('RGBA', (wmax, hmax))
        c.alpha_composite(f, ((wmax - f.width) // 2, hmax - f.height))
        out.append(c)
    return out


done = []
if (D / 'floor_10.png').exists():
    # 원본은 노랑이 너무 진해서 몬스터가 묻힌다 → 채도·밝기를 낮춘다
    floor = Image.open(D / 'floor_10.png').convert('RGB').resize((96 * R, 96 * R), Image.LANCZOS)
    ImageEnhance.Brightness(ImageEnhance.Color(floor).enhance(0.78)).enhance(0.88).save(OUT / 'floor-10.png')
    done.append('floor')
if (D / 'props_10.png').exists():
    for (name, axis, size), im in zip([('trophy-cabinet', 'w', 64), ('desk-king', 'w', 56), ('trophy-stand', 'h', 40)], split_row(load('props_10.png'), 3)):
        export(name, im, axis, size)
    done.append('props')
if (D / 'monsters_10.png').exists():
    for (name, axis, size), im in zip([('enemy-company-dinner', 'h', 32), ('shot-card', 'w', 24)], split_row(load('monsters_10.png'), 2)):
        if name == 'shot-card':  # 돌면서 날아가므로 아래 그림자는 뺀다 (빈 가로줄 위쪽만)
            full = (np.asarray(im)[..., 3] > 40).any(axis=1)
            im = trim(im.crop((0, 0, im.width, int(np.argmin(full))))) if not full.all() else im
        export(name, im, axis, size)
    done.append('monsters')
if (D / 'king_walk.png').exists():
    walk = load('king_walk.png')
    W, H = walk.size
    rows = {}
    for r, dirn in enumerate(('down', 'up', 'side')):
        rows[dirn] = normalize(split_row(walk.crop((0, int(r * H / 3), W, int((r + 1) * H / 3))), 4))
    scale = 34 * R / rows['down'][0].height
    for dirn, frames in rows.items():
        for i, im in enumerate(frames):
            im.save(CUT / f'enemy-sales-king-walk-{dirn}-{i}.png')
            im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS).save(OUT / f'enemy-sales-king-walk-{dirn}-{i}.png')
    done.append('walk')
if (D / 'king_actions.png').exists():
    for i, im in enumerate(split_row(load('king_actions.png'), 3)):
        export(f'enemy-sales-king-act-{i}', im, 'h', 34 * 1.05)
    done.append('actions')

# 확인용
names = ['trophy-cabinet', 'desk-king', 'trophy-stand', 'enemy-company-dinner', 'shot-card', 'enemy-sales-king-act-0', 'enemy-sales-king-act-1', 'enemy-sales-king-act-2',
         *[f'enemy-sales-king-walk-{d}-{i}' for d in ('down', 'up', 'side') for i in range(4)]]
check = Image.new('RGBA', (8 * 200, 3 * 200), (40, 34, 56, 255))
for i, n in enumerate(names):
    f = CUT / f'{n}.png'
    if not f.exists():
        continue
    t = Image.open(f).convert('RGBA')
    t.thumbnail((180, 180))
    check.alpha_composite(t, ((i % 8) * 200 + (200 - t.width) // 2, (i // 8) * 200 + 200 - t.height - 8))
check.convert('RGB').save(S2 / 'check_10.png')
print('ok', done)
