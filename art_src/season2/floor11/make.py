# 11층 실적 그래프 그림 3장 (차례로): 바닥, 영업 사무실 소품 3개, 새 몬스터 2종 → cut11.py 가 오린다
import subprocess, sys
from pathlib import Path

D = Path(__file__).resolve().parent
S2 = D.parent
PY = r'D:\AI_WORK\youtube-content-2\.venv\Scripts\python.exe'
GEN = str(S2 / 'gen.py')
mock = str(S2 / 'style' / 'style_C_cartoon.png')
props = str(S2 / 'world' / 'props_sheet.png')
monsters = str(S2 / 'enemies' / 'monsters_sheet.png')
props12 = str(S2 / 'floor12' / 'props_12.png')
monsters12 = str(S2 / 'floor12' / 'monsters_12.png')

GREEN = ('BACKGROUND: a perfectly flat, plain chroma-key green background (#00FF00) everywhere, no shadows on the background except a very soft small grey shadow under each object, no green on the objects. ')
STYLE = 'Match the art style of the attached images exactly (clean hand-painted cel-shaded cartoon, bold smooth dark outlines, vibrant colors). '
NO_TEXT = 'No text, no letters, no numbers, no logos, no real brands anywhere.'

prompts = {
    'floor_11.txt': ('Create a SEAMLESS TILEABLE floor texture for a 2D top-down cartoon office game, viewed straight from above, square image. ' + STYLE +
                     'Floor: warm beige-brown sales office carpet tiles, a 4x4 grid of square tiles with thin darker seams and a subtle small diamond pattern, very slight color variation. '
                     'Calm and not busy. It must tile seamlessly when repeated (left edge matches right, top matches bottom). Even lighting, no furniture. ' + NO_TEXT),
    'props_11.txt': ('Create a PROPS SHEET for the sales team floor of a 2D top-down three-quarter-view cartoon office game. ' + STYLE + GREEN +
                     'Same camera angle and scale as the attached props sheets. Draw separately, evenly spaced in one row of 3, no overlapping:\n'
                     '1. A sales team office desk: a wooden desk with a laptop, a desk phone, a tall messy stack of contract papers, a small golden star trophy, a mug.\n'
                     '2. A big standing sales performance chart board on wheels: a white board with a large colorful bar chart (abstract bars of different heights) '
                     'and a bold horizontal RED target line across it that most bars do not reach, a small red arrow pointing down.\n'
                     '3. A sales whiteboard on a stand covered with abstract upward zigzag line graphs, sticky notes and magnets (abstract lines only).\n' + NO_TEXT),
    'monsters_11.txt': ('Create a MONSTER SHEET for a 2D cartoon office survival game. ' + STYLE + GREEN +
                        'The monsters must look like they belong with the attached monster sheets (stubby dark-brown arms and legs, angry funny faces). '
                        'Draw 2 monsters in one row, full body three-quarter view, no overlapping, with lots of empty space between them:\n'
                        '1. "Sales chart" monster: a chunky bar chart made of 3 colorful vertical bars (blue, orange, green) standing on a base, '
                        'the tallest middle bar has a smug angry face, a small red target line flag on top, stubby legs under the base. About the same height as the monsters in the reference.\n'
                        '2. "Sales pressure" monster: a small bright red downward-pointing arrow with a panicked angry face, sweat drops, stubby arms and legs, '
                        'about two thirds the size of monster 1.\n' + NO_TEXT),
}
jobs = [
    ('floor_11.png', 'floor_11.txt', [mock]),
    ('props_11.png', 'props_11.txt', [props12, props]),
    ('monsters_11.png', 'monsters_11.txt', [monsters12, monsters]),
]
for name, text in prompts.items():
    (D / name).write_text(text, encoding='utf-8')
only = sys.argv[1:]
for out, prompt, refs in jobs:
    if only and out not in only:
        continue
    subprocess.run([PY, '-I', GEN, str(D / out), str(D / prompt), *refs])
print('ALL DONE')
