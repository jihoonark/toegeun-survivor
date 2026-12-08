# 진화 무기 4개 + 짝 아이템 2개 아이콘 (한 줄 6칸, 초록 배경) → cut.py 가 오려 public/s2 에
import subprocess
from pathlib import Path

D = Path(__file__).resolve().parent
S2 = D.parent
PY = r'D:\AI_WORK\youtube-content-2\.venv\Scripts\python.exe'
GEN = str(S2 / 'gen.py')
refs = [str(S2 / 'objects' / 'new_weapons.png'), str(S2 / 'objects' / 'objects_sheet.png')]

text = (
    'Create a sheet of 6 game icons for a 2D cartoon office action game, in a single row of 6 cells, evenly spaced with clear empty space between them, '
    'no overlapping, wide 16:9 layout, every icon about the same size.\n'
    'Match the art style of the attached images exactly (clean hand-painted cel-shaded cartoon, bold smooth dark outlines, vibrant colors). '
    'These are EVOLVED, upgraded legendary versions of the weapons in the attached sheets, so make icons 1-4 look powerful and special with a glow.\n\n'
    'BACKGROUND: a perfectly flat, plain chroma-key green background (#00FF00) everywhere, no shadows on the background, no green on the art.\n\n'
    '1. COLD BREW WAVE: a tall clear iced cold-brew coffee glass with ice cubes and a straw, a big dark-brown coffee wave with white foam crest '
    'curling out of the top like an ocean wave.\n'
    '2. ACCESS CONTROL TORNADO: a light-blue employee ID card (small face silhouette, no text) spinning in the center of a swirling blue lanyard-strap '
    'whirlwind, with motion swirls.\n'
    '3. OVERTIME AWAKENED GLASSES: black thick-rimmed office glasses with blazing purple-red glowing lenses, sharp energy sparks and a small crescent moon '
    'behind them (late night overtime).\n'
    '4. COMMUTE TRIPLE JUMP SLIPPERS: a pair of blue rubber office slippers with white straps and small golden wings, three curved jump-arc motion lines '
    'and a dust ring under them.\n'
    '5. TUMBLER: a stainless steel travel coffee tumbler with a black lid, a cream-colored band, small steam swirl.\n'
    '6. ACCESS CARD: a white security access card with a small chip and a red clip, a tiny wireless signal symbol (no text).\n\n'
    'No text, no letters, no numbers, no logos, no real brands anywhere.'
)
(D / 'evolve_icons.txt').write_text(text, encoding='utf-8')
subprocess.run([PY, '-I', GEN, str(D / 'evolve_icons.png'), str(D / 'evolve_icons.txt'), *refs])
print('ALL DONE')
