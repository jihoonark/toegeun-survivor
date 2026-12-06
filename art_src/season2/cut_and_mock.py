# 승인된 기준 그림에서 조각을 오려(cut/) 15층 첫 모습 합성 그림(mock_15.png)을 만든다
#   python -I cut_and_mock.py
import sys
from pathlib import Path
from collections import deque

import numpy as np
from PIL import Image

sys.path.insert(0, r'D:\AI_WORK\youtube-content-2\tools')
from char_tools import cutout  # noqa: E402

S2 = Path(__file__).resolve().parent
CUT = S2 / 'cut'
CUT.mkdir(exist_ok=True)


def clear_holes(im, min_area=60, keep_top=0.0):
    """바깥과 이어지지 않아 남은 흰 배경(다리 사이, 팔과 몸 사이)을 지운다.
    아주 하얀(거의 255) 칸이 min_area 이상 뭉친 곳만 지운다. 셔츠는 명암·외곽선이 있어 이렇게 큰 순백 덩어리가 없다
    keep_top: 그림 위쪽 이 비율 안에 가운데가 있는 덩어리는 지우지 않는다 (사람 캐릭터의 눈 흰자를 지키려고, 12-06 사람 지적)"""
    a = np.asarray(im).copy()
    rgb = a[..., :3].astype(np.int16)
    pure = (rgb.min(axis=2) >= 244) & ((rgb.max(axis=2) - rgb.min(axis=2)) <= 10) & (a[..., 3] > 0)
    h, w = pure.shape
    seen = np.zeros((h, w), bool)
    big = np.zeros((h, w), bool)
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
        if len(comp) >= min_area:
            ys, xs = zip(*comp)
            if sum(ys) / len(ys) < h * keep_top:
                continue
            big[list(ys), list(xs)] = True
    # 지운 자리 가장자리의 흰 테를 한 칸 더 지운다
    grow = big.copy()
    grow[1:] |= big[:-1]; grow[:-1] |= big[1:]; grow[:, 1:] |= big[:, :-1]; grow[:, :-1] |= big[:, 1:]
    a[grow & (rgb.min(axis=2) >= 225), 3] = 0
    return Image.fromarray(a)


def clear_seeds(im, seeds):
    """오려 낸 그림(배경을 지우고 잘라 낸 뒤 좌표)에서 찍은 점과 이어진 흰 칸만 지운다"""
    a = np.asarray(im).copy()
    rgb = a[..., :3].astype(np.int16)
    white = (rgb.min(axis=2) >= 236) & ((rgb.max(axis=2) - rgb.min(axis=2)) <= 18) & (a[..., 3] > 0)
    h, w = white.shape
    gone = np.zeros((h, w), bool)
    q = deque((y, x) for y, x in seeds if white[y, x])
    for y, x in q:
        gone[y, x] = True
    while q:
        y, x = q.popleft()
        for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= ny < h and 0 <= nx < w and white[ny, nx] and not gone[ny, nx]:
                gone[ny, nx] = True
                q.append((ny, nx))
    grow = gone.copy()
    grow[1:] |= gone[:-1]; grow[:-1] |= gone[1:]; grow[:, 1:] |= gone[:, :-1]; grow[:, :-1] |= gone[:, 1:]
    a[grow & (rgb.min(axis=2) >= 215), 3] = 0
    return Image.fromarray(a)


def cut_white(sheet, name, box, seeds=None):
    """흰 배경 그림에서 box 부분을 잘라 배경을 지운다
    seeds: 사람 캐릭터는 지울 갇힌 배경(다리 사이, 팔과 몸 사이)을 [(y, x)] 로 직접 찍는다 (자른 그림 기준 좌표, list_holes.py 로 찾음)
           자동으로 순백을 지우면 눈 흰자·셔츠·사원증까지 지워져서 (12-06 사람 지적 두 번) 사람 캐릭터는 찍은 곳만 지운다
    seeds 가 없으면(가구) 갇힌 순백 덩어리를 자동으로 지운다"""
    tmp = CUT / f'_tmp_{name}.png'
    Image.open(sheet).convert('RGB').crop(box).save(tmp)
    out = cutout(tmp)
    out = clear_seeds(out, seeds) if seeds is not None else clear_holes(out)
    out.save(CUT / f'{name}.png')
    tmp.unlink()
    return out


def cut_alpha(sheet, name, box):
    """이미 투명한 그림에서 box 부분을 잘라 빈 곳을 줄인다"""
    im = Image.open(sheet).convert('RGBA').crop(box)
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox())
    im.save(CUT / f'{name}.png')
    return im


props = S2 / 'world' / 'props_sheet.png'
P = {
    'desk': (40, 0, 430, 315), 'desk_messy': (460, 0, 850, 315), 'desk_mine': (885, 0, 1280, 315),
    'chair': (1340, 10, 1575, 315), 'plant': (100, 320, 360, 610), 'copier': (510, 320, 780, 610),
    'water': (960, 320, 1150, 610), 'cabinet': (1330, 320, 1550, 610), 'shelf': (85, 620, 365, 935),
    'meeting_table': (425, 625, 830, 935), 'whiteboard': (870, 625, 1240, 935), 'exit_door': (1315, 610, 1570, 935),
}
pieces = {k: cut_white(props, k, b) for k, b in P.items()}

mon = S2 / 'enemies' / 'monsters_sheet.png'
M = {
    'm_email': (30, 70, 400, 440), 'm_pptx': (430, 90, 790, 430), 'm_deadline': (810, 40, 1230, 430),
    'm_meeting': (1230, 70, 1660, 440), 'm_postit': (160, 590, 510, 900), 'm_phone': (540, 480, 1040, 900),
    'm_doc': (1080, 520, 1460, 900),
}
mons = {k: cut_alpha(mon, k, b) for k, b in M.items()}
# 사람 캐릭터는 찍은 곳만 지운다: 주인공 다리 사이·양팔과 몸 사이, 팀장 다리 사이
hero = cut_white(S2 / 'hero' / 'hero_sheet.png', 'hero_front', (150, 0, 460, 570), seeds=[(404, 135), (336, 79), (335, 188)])
lead = cut_white(S2 / 'enemies' / 'teamlead_sheet.png', 'boss_teamlead', (290, 20, 760, 900), seeds=[(625, 235)])
bosses = S2 / 'enemies' / 'bosses_sheet.png'
cut_white(bosses, 'boss_neighbor', (570, 160, 816, 820), seeds=[(456, 123)])
cut_white(bosses, 'boss_facilitator', (1100, 160, 1360, 820), seeds=[(424, 139)])

# 15층 첫 모습 (1920x1080 = 게임 960x540 의 2배)
W, H = 1920, 1080
floor = Image.open(S2 / 'world' / 'floor_15.png').convert('RGB').resize((420, 420))
canvas = Image.new('RGBA', (W, H))
for y in range(0, H, 420):
    for x in range(0, W, 420):
        canvas.paste(floor, (x, y))
wall = Image.open(S2 / 'world' / 'window_wall_sunset.png').convert('RGB').crop((0, 228, 1672, 680))
wall = wall.resize((int(wall.width * 300 / wall.height), 300))
for x in range(0, W, wall.width):
    canvas.paste(wall, (x, 0))


def put(im, cx, foot, h):
    s = h / im.height
    im = im.resize((max(1, int(im.width * s)), int(h)))
    canvas.alpha_composite(im, (int(cx - im.width / 2), int(foot - im.height)))


# 뒤에서 앞으로 (아래쪽일수록 앞)
for x in (230, 520, 1400, 1690):
    put(pieces['desk'], x, 520, 190)
put(pieces['plant'], 960, 470, 170)
put(pieces['copier'], 80, 470, 190)
put(pieces['water'], 1850, 470, 190)
put(mons['m_email'], 430, 640, 110)
put(mons['m_postit'], 1500, 620, 80)
put(pieces['desk_mine'], 960, 700, 200)
put(mons['m_meeting'], 1590, 760, 120)
put(lead, 1250, 800, 230)
put(hero, 830, 860, 200)
put(mons['m_phone'], 380, 900, 120)
put(mons['m_pptx'], 620, 1000, 110)
for x in (230, 1690):
    put(pieces['desk_messy'], x, 1080, 200)
put(mons['m_deadline'], 1180, 1040, 110)
canvas.convert('RGB').save(S2 / 'mock_15.png')
print('ok', len(pieces) + len(mons) + 2, 'pieces')
