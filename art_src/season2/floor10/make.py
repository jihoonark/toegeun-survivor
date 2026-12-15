# 10층 영업왕 그림 5장 (차례로): 금색 카펫, 트로피 소품, 회식 몬스터·명함, 실적왕 과장 걷기·액션 → cut10.py 가 오린다
import subprocess, sys
from pathlib import Path

D = Path(__file__).resolve().parent
S2 = D.parent
PY = r'D:\AI_WORK\youtube-content-2\.venv\Scripts\python.exe'
GEN = str(S2 / 'gen.py')
mock = str(S2 / 'style' / 'style_C_cartoon.png')
props = str(S2 / 'world' / 'props_sheet.png')
props11 = str(S2 / 'floor11' / 'props_11.png')
monsters = str(S2 / 'enemies' / 'monsters_sheet.png')
monsters11 = str(S2 / 'floor11' / 'monsters_11.png')
hero_walk = str(S2 / 'hero' / 'hero_walk.png')
boss_walk = str(S2 / 'enemies' / 'teamlead_walk.png')
boss_act = str(S2 / 'enemies' / 'teamlead_actions.png')

GREEN = ('BACKGROUND: a perfectly flat, plain chroma-key green background (#00FF00) everywhere, no shadows on the background except a very soft small grey shadow under each object, no green on the objects. ')
STYLE = 'Match the art style of the attached images exactly (clean hand-painted cel-shaded cartoon, bold smooth dark outlines, vibrant colors). '
NO_TEXT = 'No text, no letters, no numbers, no logos, no real brands anywhere.'

KING = ('the SALES KING MANAGER (fictional, not a real person): a stocky confident man in his 40s with a shiny black pompadour hairstyle, thick eyebrows, a huge bright salesman grin, '
        'a flashy purple suit with a gold tie, a small golden crown tilted on his head, a red winner sash across the chest (no writing), polished brown shoes')

prompts = {
    'floor_10.txt': ('Create a SEAMLESS TILEABLE floor texture for a 2D top-down cartoon office game, viewed straight from above, square image. ' + STYLE +
                     'Floor: luxurious muted golden-mustard carpet, a 4x4 grid of square tiles with thin darker seams and a subtle small laurel-leaf pattern, very slight color variation. '
                     'Calm, slightly dark and not busy, so that bright characters stand out on it. It must tile seamlessly when repeated (left edge matches right, top matches bottom). Even lighting, no furniture. ' + NO_TEXT),
    'props_10.txt': ('Create a PROPS SHEET for the sales champion floor of a 2D top-down three-quarter-view cartoon office game. ' + STYLE + GREEN +
                     'Same camera angle and scale as the attached props sheets. Draw separately, evenly spaced in one row of 3, no overlapping, with lots of empty space between them:\n'
                     '1. A wide glass trophy display cabinet: dark wood frame, three shelves full of shiny golden trophies and medals, warm light inside.\n'
                     '2. A luxurious executive office desk: dark polished wood with gold trim, a laptop, a desk phone, a stack of contracts, a golden trophy cup.\n'
                     '3. A tall golden winner trophy cup standing on a red velvet pedestal with a gold rope.\n' + NO_TEXT),
    'monsters_10.txt': ('Create a MONSTER SHEET for a 2D cartoon office survival game. ' + STYLE + GREEN +
                        'The monster must look like it belongs with the attached monster sheets (stubby dark-brown arms and legs, funny face). '
                        'Draw 2 things in one row, no overlapping, with lots of empty space between them:\n'
                        '1. "Company dinner" monster: a karaoke microphone with a round silver head that has a pushy excited singing face, a colorful handle body, a tiny party hat, stubby arms waving "come with me", stubby legs. Full body three-quarter view.\n'
                        '2. A flying business card (an item, no face, no limbs): a cream-white rectangular card with a gold border and abstract grey lines, tilted, with a dark outline.\n' + NO_TEXT),
    'king_walk.txt': (f'Create a WALK CYCLE SPRITE SHEET of {KING}. ' + STYLE +
                      'Chibi proportions like the attached hero walk sheet (head about 1/3 of height). Copy the attached hero walk sheet layout exactly: '
                      'a clean grid of 3 rows and 4 columns (12 full-body figures), same height, feet of each row on the same baseline, clear empty space between all figures. '
                      'Row 1 walking toward the viewer (front), row 2 walking away (back), row 3 walking to the RIGHT (side). 4 frames each: left foot forward, passing, right foot forward, passing. '
                      + GREEN + NO_TEXT),
    'king_actions.txt': (f'Create an ACTION POSE SHEET of {KING}, the same character as in the first attached image (his walk sheet). ' + STYLE +
                         'Draw 3 big exaggerated action poses in one row, full body, three-quarter view facing RIGHT, same scale, clear empty space between them, no overlapping:\n'
                         '1. Throwing business cards: arm swung forward to the right, fanning out several cream-white cards from his hand.\n'
                         '2. Demanding a signature: thrusting a contract paper and a big golden pen forward to the right, leaning in with a pushy grin.\n'
                         '3. Inviting everyone to karaoke: one arm raised high waving, the other hand holding a karaoke microphone, mouth wide open shouting happily.\n' + GREEN + NO_TEXT),
}
jobs = [
    ('floor_10.png', 'floor_10.txt', [mock]),
    ('props_10.png', 'props_10.txt', [props11, props]),
    ('monsters_10.png', 'monsters_10.txt', [monsters11, monsters]),
    ('king_walk.png', 'king_walk.txt', [hero_walk, boss_walk]),
    ('king_actions.png', 'king_actions.txt', [str(D / 'king_walk.png'), boss_act]),
]
for name, text in prompts.items():
    (D / name).write_text(text, encoding='utf-8')
only = sys.argv[1:]
for out, prompt, refs in jobs:
    if only and out not in only:
        continue
    subprocess.run([PY, '-I', GEN, str(D / out), str(D / prompt), *refs])
print('ALL DONE')