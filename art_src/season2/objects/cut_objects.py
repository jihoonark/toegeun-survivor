# 물건 18종(3줄 x 6칸, 투명 배경)과 선배 걷기(3줄 x 4칸)를 오려 게임 크기로 public/s2 에 내보낸다
from pathlib import Path
from PIL import Image

D = Path(__file__).resolve().parent
S2 = D.parent
CUT = S2 / 'cut'
OUT = S2.parents[1] / 'public' / 's2'
R = 2

# 칸 순서대로: (내보낼 이름, 기준 'w' 너비 / 'h' 높이, 게임 px) — None 은 쓰지 않음
OBJECTS = [
    ('proj-americano', 'h', 13), ('proj-corporate-card', 'w', 13), ('proj-staple', 'w', 10),
    ('proj-resignation', 'w', 14), ('item-energy-drink', 'h', 12), ('item-multivitamin', 'h', 12),
    ('pickup-document', 'h', 11), ('pickup-bomb', 'h', 16), ('benefit-envelope', 'h', 12),
    ('benefit-bonus', 'h', 12), ('benefit-holiday', 'h', 12), ('benefit-welfareCard', 'w', 12),
    ('benefit-mealTicket', 'w', 12), ('stairs', 'w', 32), ('icon-lock', 'h', 9),
    ('icon-alert', 'h', 10), ('npc-folder', 'w', 13), (None, None, None),
]


def trim(im):
    a = im.getchannel('A').point(lambda v: 255 if v > 40 else 0)
    bb = a.getbbox()
    return im.crop(bb) if bb else im


def save(name, im, axis, size):
    im.save(CUT / f'{name}.png')
    s = size * R / (im.height if axis == 'h' else im.width)
    im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS).save(OUT / f'{name}.png')


sheet = Image.open(D / 'objects_sheet.png').convert('RGBA')
W, H = sheet.size
for i, (name, axis, size) in enumerate(OBJECTS):
    if not name:
        continue
    r, c = divmod(i, 6)
    cell = sheet.crop((int(W * c / 6), int(H * r / 3), int(W * (c + 1) / 6), int(H * (r + 1) / 3)))
    save(name, trim(cell), axis, size)

# 선배 걷기: 같은 줄은 같은 크기·같은 발 위치
walk = Image.open(D / 'senior_walk.png').convert('RGBA')
W, H = walk.size
row_h, col_w, x0 = H / 3, (W - 450) / 4, 225
frames = {}
for r, dirn in enumerate(('down', 'up', 'side')):
    cells = []
    for c in range(4):
        cell = walk.crop((int(x0 + c * col_w), int(r * row_h), int(x0 + (c + 1) * col_w), int((r + 1) * row_h)))
        # 아래 칸 경계에 걸친 빨간 부스러기 같은 작은 점은 버린다: 알파 바운딩은 몸 기준
        a = cell.getchannel('A').point(lambda v: 255 if v > 40 else 0)
        cells.append((cell, a.getbbox()))
    top = min(bb[1] for _, bb in cells)
    bottom = max(bb[3] for _, bb in cells)
    width = max(bb[2] - bb[0] for _, bb in cells) + 8
    for c, (cell, bb) in enumerate(cells):
        cx = (bb[0] + bb[2]) / 2
        frames[(dirn, c)] = cell.crop((int(cx - width / 2), top, int(cx - width / 2) + width, bottom))
scale = 40 * R / frames[('down', 0)].height  # 선배 키 40 (주인공 44보다 조금 작게)
for (dirn, c), im in frames.items():
    im.save(CUT / f'npc-senior-walk-{dirn}-{c}.png')
    im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS).save(OUT / f'npc-senior-walk-{dirn}-{c}.png')

# 확인용
check = Image.new('RGBA', (6 * 200, 4 * 200), (40, 34, 56, 255))
for i, (name, _, _) in enumerate(OBJECTS):
    if not name:
        continue
    t = Image.open(CUT / f'{name}.png')
    t.thumbnail((180, 180))
    check.alpha_composite(t, ((i % 6) * 200 + (200 - t.width) // 2, (i // 6) * 200 + (200 - t.height) // 2))
for j, dirn in enumerate(('down', 'side')):
    for c in range(3):
        t = frames[(dirn, c)].copy()
        t.thumbnail((180, 180))
        check.alpha_composite(t, ((j * 3 + c) * 200 + (200 - t.width) // 2, 600 + (200 - t.height) // 2))
check.convert('RGB').save(S2 / 'check_objects.png')
print('ok')
