# 승인된 주인공 기준 그림에서 정면 전신과 얼굴(전투 표정)을 잘라 참조 그림으로 둔다
from pathlib import Path
from PIL import Image

D = Path(__file__).resolve().parent
im = Image.open(D / 'hero_sheet.png').convert('RGB')
w, h = im.size  # 1672 x 941
im.crop((150, 0, 460, 570)).save(D / 'hero_ref_body.png')
im.crop((300, 600, 580, 920)).save(D / 'hero_ref_face.png')
print('ok', w, h)
