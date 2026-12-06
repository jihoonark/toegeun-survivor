# 주인공 걷기 그림(3줄 x 4칸, 투명 배경)을 한 장씩 오려 같은 크기·같은 발 위치로 맞춰 내보낸다
#   cut/hero-walk-<down|up|side>-<0..3>.png, public/s2/ 에도 게임 크기로
from pathlib import Path
from PIL import Image

D = Path(__file__).resolve().parent
S2 = D.parent
CUT = S2 / 'cut'
OUT = S2.parents[1] / 'public' / 's2'
R = 2
HEIGHT = 44  # 게임 안 키 (export_game.py 의 hero 와 같게)

sheet = Image.open(D / 'hero_walk.png').convert('RGBA')
W, H = sheet.size
rows = ['down', 'up', 'side']
row_h = H / 3
col_w = (W - 450) / 4  # 그림이 가운데 1222px 안에 4칸
x0 = 225

frames = {}
for r, name in enumerate(rows):
    boxes = []
    for c in range(4):
        cell = (int(x0 + c * col_w), int(r * row_h), int(x0 + (c + 1) * col_w), int((r + 1) * row_h))
        im = sheet.crop(cell)
        a = im.getchannel('A').point(lambda v: 255 if v > 40 else 0)
        bb = a.getbbox()
        boxes.append((cell, bb))
    # 같은 줄은 같은 높이 띠, 같은 너비 (발 위치가 흔들리지 않게)
    top = min(bb[1] for _, bb in boxes)
    bottom = max(bb[3] for _, bb in boxes)
    width = max(bb[2] - bb[0] for _, bb in boxes) + 8
    for c, (cell, bb) in enumerate(boxes):
        cx = (bb[0] + bb[2]) / 2
        left = int(cx - width / 2)
        im = sheet.crop((cell[0] + left, cell[1] + top, cell[0] + left + width, cell[1] + bottom))
        frames[(name, c)] = im
        im.save(CUT / f'hero-walk-{name}-{c}.png')

# 게임 크기: 앞으로 걷는 줄의 높이를 HEIGHT 로 (세 줄 모두 같은 배율)
scale = HEIGHT * R / frames[('down', 0)].height
for (name, c), im in frames.items():
    im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS).save(OUT / f'hero-walk-{name}-{c}.png')

# 확인용: 어두운 바탕에 줄마다
cw = max(f.width for f in frames.values())
ch = max(f.height for f in frames.values())
check = Image.new('RGBA', (cw * 4, ch * 3), (40, 34, 56, 255))
for (name, c), im in frames.items():
    check.alpha_composite(im, (c * cw + (cw - im.width) // 2, rows.index(name) * ch + ch - im.height))
check.convert('RGB').save(S2 / 'check_walk.png')
print('ok', len(frames), 'scale', round(scale, 3))
