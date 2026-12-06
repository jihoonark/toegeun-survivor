# 오린 조각을 어두운 바탕에 모아 흰 자국이 남았는지 본다 (check_cuts.png)
from pathlib import Path
from PIL import Image

S2 = Path(__file__).resolve().parent
files = sorted((S2 / 'cut').glob('*.png'))
cell = 260
cols = 6
rows = (len(files) + cols - 1) // cols
sheet = Image.new('RGBA', (cols * cell, rows * cell), (40, 34, 56, 255))
for i, f in enumerate(files):
    im = Image.open(f).convert('RGBA')
    im.thumbnail((cell - 20, cell - 20))
    x = (i % cols) * cell + (cell - im.width) // 2
    y = (i // cols) * cell + (cell - im.height) // 2
    sheet.alpha_composite(im, (x, y))
sheet.convert('RGB').save(S2 / 'check_cuts.png')
print(len(files))
