# 시즌 2 그림체 시안 3장 (Codex 이미지, 하나씩 차례로)
#   python -I make_styles.py
import subprocess, sys, time
from pathlib import Path

DIR = Path(__file__).resolve().parent
PY = r'D:\AI_WORK\youtube-content-2\.venv\Scripts\python.exe'
TOOL = r'D:\AI_WORK\youtube-content-2\tools\codex_image.py'
common = (DIR / 'prompt_common.txt').read_text(encoding='utf-8')
STYLES = {
    'A_pixel16': 'Art style: rich detailed 16-bit pixel art, crisp hard pixels with no blur, 32-pixel tile grid, dark purple-black outlines (#1a1420), three-step shading, warm lamp light, like a polished modern indie pixel game.',
    'B_hd2d': 'Art style: HD-2D look. Pixel-art characters and props, but with modern soft dynamic lighting: glowing monitor light, bloom on the lanyard slash, soft shadows, slight depth of field at the screen edges.',
    'C_cartoon': 'Art style: clean hand-painted cel-shaded cartoon, bold smooth outlines, vibrant colors, chibi proportions (big head), polished mobile game look. Not pixel art.',
}
only = sys.argv[1:]
for key, style in STYLES.items():
    if only and key not in only:
        continue
    pf = DIR / f'prompt_{key}.txt'
    pf.write_text(common + '\n' + style + '\n', encoding='utf-8')
    print(f'=== {key} start {time.strftime("%H:%M:%S")}', flush=True)
    r = subprocess.run([PY, '-I', TOOL, '--out', str(DIR / f'style_{key}.png'), '--ref', str(DIR / 'ref_current.jpg'), '--prompt-file', str(pf)])
    print(f'=== {key} end {time.strftime("%H:%M:%S")} code={r.returncode}', flush=True)
print('ALL DONE')
