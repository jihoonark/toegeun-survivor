# 12층 그림을 오려 게임 크기로 public/s2 에 내보낸다
#   바닥(floor-12), 콜센터 책상·울리는 책상·실적판·커피(props_12), 진상 고객·견적서(monsters_12), 콜센터 팀장 걷기·액션
# 배경이 초록(크로마키)이면 초록을 지우고, 이미 투명하면 그대로
from pathlib import Path
import numpy as np
from PIL import Image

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
        # 가장자리 초록 번짐 줄이기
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
if (D / 'floor_12.png').exists():
    Image.open(D / 'floor_12.png').convert('RGB').resize((96 * R, 96 * R), Image.LANCZOS).save(OUT / 'floor-12.png')
    done.append('floor')
if (D / 'props_12.png').exists():
    for (name, axis, size), im in zip([('desk-call', 'w', 56), ('desk-ringing', 'w', 56), ('target-board', 'h', 44), ('coffee-station', 'h', 38)], split_row(load('props_12.png'), 4)):
        export(name, im, axis, size)
    done.append('props')
if (D / 'monsters_12.png').exists():
    for (name, axis, size), im in zip([('enemy-complaint', 'h', 32), ('enemy-quote', 'h', 30), ('enemy-quote-small', 'h', 30)], split_row(load('monsters_12.png'), 3)):
        export(name, im, axis, size)
    done.append('monsters')
if (D / 'lead_walk.png').exists():
    walk = load('lead_walk.png')
    W, H = walk.size
    rows = {}
    for r, dirn in enumerate(('down', 'up', 'side')):
        band = walk.crop((0, int(r * H / 3), W, int((r + 1) * H / 3)))
        rows[dirn] = normalize(split_row(band, 4))
    scale = 34 * R / rows['down'][0].height
    for dirn, frames in rows.items():
        for i, im in enumerate(frames):
            im.save(CUT / f'enemy-callcenter-lead-walk-{dirn}-{i}.png')
            im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS).save(OUT / f'enemy-callcenter-lead-walk-{dirn}-{i}.png')
    done.append('walk')
if (D / 'lead_actions.png').exists():
    for i, im in enumerate(split_row(load('lead_actions.png'), 3)):
        export(f'enemy-callcenter-lead-act-{i}', im, 'h', 34 * 1.05)
    done.append('actions')

# 확인용
names = ['desk-call', 'desk-ringing', 'target-board', 'coffee-station', 'enemy-complaint', 'enemy-quote', 'enemy-quote-small',
         'enemy-callcenter-lead-walk-down-0', 'enemy-callcenter-lead-walk-side-1', 'enemy-callcenter-lead-walk-up-2',
         'enemy-callcenter-lead-act-0', 'enemy-callcenter-lead-act-1', 'enemy-callcenter-lead-act-2']
check = Image.new('RGBA', (7 * 220, 2 * 220), (40, 34, 56, 255))
for i, n in enumerate(names):
    f = CUT / f'{n}.png'
    if not f.exists():
        continue
    t = Image.open(f).convert('RGBA')
    t.thumbnail((200, 200))
    check.alpha_composite(t, ((i % 7) * 220 + (220 - t.width) // 2, (i // 7) * 220 + 220 - t.height - 10))
check.convert('RGB').save(S2 / 'check_12.png')
print('ok', done)
