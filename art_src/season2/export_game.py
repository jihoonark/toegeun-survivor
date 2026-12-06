# 오린 조각(cut/)과 바닥·벽 그림을 게임용 크기로 줄여 public/s2/ 에 내보낸다
# 게임은 좌표 480x270 을 2배(960x540)로 그린다. 그래서 그림은 "게임 1칸 = 그림 2픽셀"로 내보내고 게임에서 0.5배로 쓴다
#   python -I export_game.py
from pathlib import Path
from PIL import Image

S2 = Path(__file__).resolve().parent
CUT = S2 / 'cut'
OUT = S2.parents[1] / 'public' / 's2'
OUT.mkdir(parents=True, exist_ok=True)
R = 2  # src/config.js screen.render 와 같아야 한다

# 이름: (오린 조각, 게임 안 기준 높이 또는 너비)  — 'h' 높이 기준, 'w' 너비 기준 (게임 좌표 px)
SPRITES = {
    'hero': ('hero_front', 'h', 44),
    # 몬스터·상사는 몬스터 데이터 scale 1 일 때 높이 34 (상사는 데이터 scale 로 더 커진다: 팀장 1.6 → 약 54)
    'enemy-email': ('m_email', 'h', 30),
    'enemy-pptx': ('m_pptx', 'h', 32),
    'enemy-deadline': ('m_deadline', 'h', 32),
    'enemy-meeting': ('m_meeting', 'h', 34),
    'enemy-postit': ('m_postit', 'h', 26),
    'enemy-client-call': ('m_phone', 'h', 34),
    'enemy-team-lead': ('boss_teamlead', 'h', 34),
    'enemy-neighbor-manager': ('boss_neighbor', 'h', 34),
    'enemy-facilitator': ('boss_facilitator', 'h', 34),
    # 가구: 책상 너비 56 (부딪히는 칸은 config furnitureBlock 그대로)
    'desk': ('desk', 'w', 56),
    'desk-messy': ('desk_messy', 'w', 56),
    'my-desk': ('desk_mine', 'w', 58),
    'plant': ('plant', 'h', 34),
    'copier': ('copier', 'h', 40),
    'water': ('water', 'h', 38),
    'cabinet': ('cabinet', 'h', 38),
    'shelf': ('shelf', 'h', 44),
    'meeting-table': ('meeting_table', 'w', 70),
    'whiteboard': ('whiteboard', 'w', 46),
    'exit-door': ('exit_door', 'h', 44),
}
for name, (src, axis, size) in SPRITES.items():
    im = Image.open(CUT / f'{src}.png').convert('RGBA')
    s = size * R / (im.height if axis == 'h' else im.width)
    im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS).save(OUT / f'{name}.png')

# 바닥 무늬: 게임 96칸짜리 한 장 → 192px
for fid in (15, 14, 13):
    Image.open(S2 / 'world' / f'floor_{fid}.png').convert('RGB').resize((96 * R, 96 * R), Image.LANCZOS).save(OUT / f'floor-{fid}.png')

# 창가 벽: 띠 부분만 잘라 높이 64 (→ 128px)
wall = Image.open(S2 / 'world' / 'window_wall_sunset.png').convert('RGB').crop((0, 228, 1672, 680))
wall.resize((round(wall.width * 64 * R / wall.height), 64 * R), Image.LANCZOS).save(OUT / 'wall-sunset.png')
print('exported', len(SPRITES) + 4, 'to', OUT)
