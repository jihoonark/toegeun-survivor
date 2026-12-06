# 몬스터·상사 기준 그림 2장을 차례로 그린다
import subprocess, sys
from pathlib import Path

D = Path(__file__).resolve().parent
S2 = D.parent
PY = r'D:\AI_WORK\youtube-content-2\.venv\Scripts\python.exe'
GEN = str(S2 / 'gen.py')
sheet = str(S2 / 'hero' / 'hero_sheet.png')
mock = str(S2 / 'style' / 'style_C_cartoon.png')
jobs = [
    ('monsters_sheet.png', 'prompt_monsters_sheet.txt', [sheet, mock]),
    ('bosses_sheet.png', 'prompt_bosses_sheet.txt', [sheet]),
]
only = sys.argv[1:]
for out, prompt, refs in jobs:
    if only and out not in only:
        continue
    subprocess.run([PY, '-I', GEN, str(D / out), str(D / prompt), *refs])
print('ALL DONE')
