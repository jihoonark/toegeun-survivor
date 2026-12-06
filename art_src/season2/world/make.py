# 배경 그림: 가구·소품 묶음, 층별 바닥 무늬, 창가 벽 (차례로)
import subprocess, sys
from pathlib import Path

D = Path(__file__).resolve().parent
S2 = D.parent
PY = r'D:\AI_WORK\youtube-content-2\.venv\Scripts\python.exe'
GEN = str(S2 / 'gen.py')
mock = str(S2 / 'style' / 'style_C_cartoon.png')
hero = str(S2 / 'hero' / 'hero_sheet.png')
jobs = [
    ('props_sheet.png', 'prompt_props_sheet.txt', [mock, hero]),
    ('floor_15.png', 'prompt_floor_15.txt', [mock]),
    ('floor_14.png', 'prompt_floor_14.txt', [mock]),
    ('floor_13.png', 'prompt_floor_13.txt', [mock]),
    ('window_wall_sunset.png', 'prompt_window_wall.txt', [mock]),
]
only = sys.argv[1:]
for out, prompt, refs in jobs:
    if only and out not in only:
        continue
    subprocess.run([PY, '-I', GEN, str(D / out), str(D / prompt), *refs])
print('ALL DONE')
