# 상사 걷기(3줄 x 4칸)·액션(1줄 x 3칸) 그림을 오려 같은 크기·같은 발 위치로 맞춰 내보낸다
# 흰 배경 지우기: 바깥 흰색 + 갇힌 흰 덩어리 중 "둘레가 대부분 검은 외곽선"인 것만 (다리 사이·팔과 몸 사이)
#   셔츠·블라우스의 흰 부분은 둘레가 밝은 명암이라 남고, 눈 흰자는 그림 위쪽(머리)이라 남긴다 (12-06 사람 지적 반영)
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, r'D:\AI_WORK\youtube-content-2\tools')
from char_tools import cutout  # noqa: E402

D = Path(__file__).resolve().parent
S2 = D.parent
CUT = S2 / 'cut'
OUT = S2.parents[1] / 'public' / 's2'
R = 2
HEIGHT = 34  # export_game.py 의 상사 기준 높이 (몬스터 데이터 scale 로 커진다)


def clear_dark_ringed(im, keep_top=0.33, min_area=30, dark_ratio=0.4, legs_from=0.68):
    """legs_from: 그림 아래쪽 이 비율 밑(무릎 아래)의 갇힌 흰 덩어리는 둘레와 상관없이 지운다
    (다리 사이 흰 삼각형이 바닥 그림자와 맞닿아 둘레가 어둡지 않은 경우. 옷의 흰 부분은 무릎 아래에 없다)"""
    a = np.asarray(im).copy()
    rgb = a[..., :3].astype(np.int16)
    luma = rgb.mean(axis=2)
    white = (rgb.min(axis=2) >= 236) & ((rgb.max(axis=2) - rgb.min(axis=2)) <= 18) & (a[..., 3] > 0)
    h, w = white.shape
    seen = np.zeros((h, w), bool)
    kill = np.zeros((h, w), bool)
    for y0, x0 in zip(*np.nonzero(white)):
        if seen[y0, x0]:
            continue
        comp = [(y0, x0)]
        seen[y0, x0] = True
        q = deque(comp)
        ring = set()
        while q:
            y, x = q.popleft()
            for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if not (0 <= ny < h and 0 <= nx < w):
                    continue
                if white[ny, nx]:
                    if not seen[ny, nx]:
                        seen[ny, nx] = True
                        q.append((ny, nx))
                        comp.append((ny, nx))
                else:
                    ring.add((ny, nx))
        if len(comp) < min_area:
            continue
        ys = [p[0] for p in comp]
        cy = sum(ys) / len(ys)
        if cy < h * keep_top:
            continue
        if cy >= h * legs_from:
            for y, x in comp:
                kill[y, x] = True
            continue
        # 둘레 바로 바깥 2칸까지 보고 어두운(외곽선) 비율
        dark = 0
        total = 0
        for (y, x) in ring:
            for dy, dx in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
                yy, xx = y + dy, x + dx
                if 0 <= yy < h and 0 <= xx < w and not white[yy, xx]:
                    total += 1
                    dark += luma[yy, xx] < 110
        if total and dark / total >= dark_ratio:
            for y, x in comp:
                kill[y, x] = True
    grow = kill.copy()
    grow[1:] |= kill[:-1]; grow[:-1] |= kill[1:]; grow[:, 1:] |= kill[:, :-1]; grow[:, :-1] |= kill[:, 1:]
    a[grow & (rgb.min(axis=2) >= 215), 3] = 0
    return Image.fromarray(a)


def drop_edge_bits(im, ratio=0.05):
    """왼쪽·오른쪽 끝에 닿은 작은 덩어리(옆 자세에서 넘어온 조각)를 지운다. 던진 서류·상자처럼 끝에 안 닿은 건 남긴다"""
    a = np.asarray(im).copy()
    solid = a[..., 3] > 20
    h, w = solid.shape
    seen = np.zeros((h, w), bool)
    comps = []
    for y0, x0 in zip(*np.nonzero(solid)):
        if seen[y0, x0]:
            continue
        comp = [(y0, x0)]
        seen[y0, x0] = True
        q = deque(comp)
        while q:
            y, x = q.popleft()
            for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= ny < h and 0 <= nx < w and solid[ny, nx] and not seen[ny, nx]:
                    seen[ny, nx] = True
                    q.append((ny, nx))
                    comp.append((ny, nx))
        comps.append(comp)
    if not comps:
        return im
    biggest = max(len(c) for c in comps)
    for c in comps:
        xs = [p[1] for p in c]
        if len(c) < biggest * ratio and (min(xs) <= 2 or max(xs) >= w - 3):
            for y, x in c:
                a[y, x, 3] = 0
    out = Image.fromarray(a)
    return out.crop(out.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox())


def cut_cell(sheet, box, name):
    tmp = CUT / f'_tmp_{name}.png'
    sheet.crop(box).save(tmp)
    im = drop_edge_bits(clear_dark_ringed(cutout(tmp)))
    tmp.unlink()
    return im


def normalize(frames):
    """같은 묶음은 같은 높이·너비 캔버스에 발 위치(아래 끝)를 맞춘다"""
    hmax = max(f.height for f in frames)
    wmax = max(f.width for f in frames)
    out = []
    for f in frames:
        c = Image.new('RGBA', (wmax, hmax))
        c.alpha_composite(f, ((wmax - f.width) // 2, hmax - f.height))
        out.append(c)
    return out


def export(name, im, scale):
    im.save(CUT / f'{name}.png')
    im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS).save(OUT / f'{name}.png')


check = []
for boss, art in (('teamlead', 'team-lead'), ('neighbor', 'neighbor-manager'), ('facilitator', 'facilitator')):
    walk = Image.open(D / f'{boss}_walk.png').convert('RGB')
    W, H = walk.size
    row_h, col_w, x0 = H / 3, (W - 450) / 4, 225
    rows = {}
    for r, dirn in enumerate(('down', 'up', 'side')):
        cells = [cut_cell(walk, (int(x0 + c * col_w), int(r * row_h), int(x0 + (c + 1) * col_w), int((r + 1) * row_h)), f'{boss}{r}{c}') for c in range(4)]
        rows[dirn] = normalize(cells)
    scale = HEIGHT * R / rows['down'][0].height
    for dirn, cells in rows.items():
        for i, im in enumerate(cells):
            export(f'enemy-{art}-walk-{dirn}-{i}', im, scale)
    acts = Image.open(D / f'{boss}_actions.png').convert('RGB')
    AW = acts.size[0]
    # 세 자세 사이의 빈 세로줄(가장 넓은 빈 띠 두 곳)에서 자른다 (똑같이 3등분하면 옆 자세의 팔·던진 물건이 끼어든다)
    arr = np.asarray(acts).astype(np.int16)
    # 바닥 그림자끼리 닿는 수가 있어 아래쪽 12%는 빼고 본다
    body = arr[: int(arr.shape[0] * 0.88)]
    filled = ((body.min(axis=2) < 236) | ((body.max(axis=2) - body.min(axis=2)) > 18)).sum(axis=0) > 3
    runs, start = [], None
    for x in range(AW):
        if not filled[x] and start is None:
            start = x
        if (filled[x] or x == AW - 1) and start is not None:
            runs.append((start, x))
            start = None
    inner = [r for r in runs if r[0] > 0 and r[1] < AW - 1]
    cuts = sorted(sorted(inner, key=lambda r: r[1] - r[0], reverse=True)[:2])
    bounds = [0] + [(a + b) // 2 for a, b in cuts] + [AW]
    if len(bounds) != 4:
        # 빈 띠가 없으면(던진 서류·팔이 이어져 있으면) 1/3·2/3 근처에서 가장 덜 칠해진 세로줄
        count = ((body.min(axis=2) < 236) | ((body.max(axis=2) - body.min(axis=2)) > 18)).sum(axis=0)
        bounds = [0]
        for t in (1 / 3, 2 / 3):
            lo, hi = int(AW * (t - 0.12)), int(AW * (t + 0.12))
            bounds.append(lo + int(np.argmin(count[lo:hi])))
        bounds.append(AW)
    act_cells = [cut_cell(acts, (bounds[i], 0, bounds[i + 1], acts.size[1]), f'{boss}a{i}') for i in range(3)]
    # 액션 자세는 걷기와 같은 키가 되게 (팔을 뻗어 넓어도 키 기준)
    for i, im in enumerate(act_cells):
        s = HEIGHT * R / im.height * 1.05
        export(f'enemy-{art}-act-{i}', im, s)
    check += rows['down'] + rows['side'] + act_cells

# 확인용: 어두운 바탕
cell = 240
cols = 11
rows_n = (len(check) + cols - 1) // cols
sheet = Image.new('RGBA', (cols * cell, rows_n * cell), (40, 34, 56, 255))
for i, im in enumerate(check):
    t = im.copy()
    t.thumbnail((cell - 10, cell - 10))
    sheet.alpha_composite(t, ((i % cols) * cell + (cell - t.width) // 2, (i // cols) * cell + cell - t.height - 5))
sheet.convert('RGB').save(S2 / 'check_boss_motion.png')
print('ok')
