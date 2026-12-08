# 진화 아이콘 시트(evolve_icons.png, 투명 배경, 한 줄 6칸)를 오려 public/s2 에
#   proj-<진화 무기>: 무기 칸·카드 아이콘, evo-<진화 무기>: "진화!" 화면·도감용 큰 그림, item-<짝 아이템>
from pathlib import Path
import numpy as np
from PIL import Image

D = Path(__file__).resolve().parent
S2 = D.parent
CUT = S2 / 'cut'
OUT = S2.parents[1] / 'public' / 's2'
R = 2

im = Image.open(D / 'evolve_icons.png').convert('RGBA')
alpha = np.asarray(im)[..., 3]
cols = (alpha > 40).sum(axis=0)
# 빛 번짐 때문에 칸이 붙어 있을 수 있어, 6등분 경계 근처에서 가장 비어 있는 세로줄로 자른다
W = im.width
cuts = [0]
for i in range(1, 6):
    guess = W * i // 6
    lo, hi = guess - W // 18, guess + W // 18
    cuts.append(lo + int(np.argmin(cols[lo:hi])))
cuts.append(W)


def trim(piece):
    bb = piece.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()
    return piece.crop(bb) if bb else piece


def export(name, piece, size):
    s = size * R / piece.height
    piece.resize((max(1, round(piece.width * s)), max(1, round(piece.height * s))), Image.LANCZOS).save(OUT / f'{name}.png')


NAMES = ['cold-brew', 'access-vortex', 'overtime-glasses', 'commute-jump', 'item-tumbler', 'item-access-card']
for name, x0, x1 in zip(NAMES, cuts, cuts[1:]):
    piece = trim(im.crop((x0, 0, x1, im.height)))
    piece.save(CUT / f'{name}.png')
    if name.startswith('item-'):
        export(name, piece, 12)
    else:
        export(f'proj-{name}', piece, 17)
        export(f'evo-{name}', piece, 60)
print('ok', cuts)
