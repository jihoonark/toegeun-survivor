# 12층 콜센터 그림 5장 (차례로): 바닥, 콜센터 책상 묶음, 새 몬스터, 콜센터 팀장 걷기·액션
import subprocess, sys
from pathlib import Path

D = Path(__file__).resolve().parent
S2 = D.parent
PY = r'D:\AI_WORK\youtube-content-2\.venv\Scripts\python.exe'
GEN = str(S2 / 'gen.py')
mock = str(S2 / 'style' / 'style_C_cartoon.png')
props = str(S2 / 'world' / 'props_sheet.png')
monsters = str(S2 / 'enemies' / 'monsters_sheet.png')
hero_walk = str(S2 / 'hero' / 'hero_walk.png')
boss_walk = str(S2 / 'enemies' / 'teamlead_walk.png')
boss_act = str(S2 / 'enemies' / 'teamlead_actions.png')

GREEN = ('BACKGROUND: a perfectly flat, plain chroma-key green background (#00FF00) everywhere, no shadows on the background except a very soft small grey shadow under each object, no green on the objects. ')
STYLE = 'Match the art style of the attached images exactly (clean hand-painted cel-shaded cartoon, bold smooth dark outlines, vibrant colors). '
NO_TEXT = 'No text, no letters, no numbers, no logos, no real brands anywhere.'

LEAD = ('the CALL CENTER TEAM LEADER (fictional, not a real person): a slim man in his 30s with slicked-back dark hair, a sharp grin, a headset microphone, '
        'a light-blue shirt with rolled sleeves, a navy vest, a red tie, dark trousers, holding a coiled black telephone cord like a lasso in one hand')

prompts = {
    'floor_12.txt': ('Create a SEAMLESS TILEABLE floor texture for a 2D top-down cartoon office game, viewed straight from above, square image. ' + STYLE +
                     'Floor: teal-grey call center carpet tiles, a 4x4 grid of square tiles with thin darker seams and a subtle soft wave pattern, very slight color variation. '
                     'Calm and not busy. It must tile seamlessly when repeated (left edge matches right, top matches bottom). Even lighting, no furniture. ' + NO_TEXT),
    'props_12.txt': ('Create a PROPS SHEET for the call center floor of a 2D top-down three-quarter-view cartoon office game. ' + STYLE + GREEN +
                     'Same camera angle and scale as the attached props sheet. Draw separately, evenly spaced in one row of 4, no overlapping:\n'
                     '1. A call center cubicle desk: a desk with low grey fabric partition walls on the back and sides, a monitor, a headset on a hook, a desk phone, sticky notes.\n'
                     '2. The same cubicle desk but the desk phone is RINGING: the handset jumping up with yellow shake lines and a glowing red light.\n'
                     '3. A tall standing sales-target board with a big bar chart and a red target line (abstract bars only).\n'
                     '4. A water-cooler-style coffee machine station with paper cups.\n' + NO_TEXT),
    'monsters_12.txt': ('Create a MONSTER SHEET for a 2D cartoon office survival game. ' + STYLE + GREEN +
                        'The monsters must look like they belong with the attached monster sheet (stubby dark-brown arms and legs, angry funny faces). Draw 3 monsters in one row, full body three-quarter view, similar size, no overlapping:\n'
                        '1. "Complaint call" monster: a big red speech bubble with a black telephone handset stuck on its head, steam puffs, furious shouting face.\n'
                        '2. "Quote sheet" monster: a white price quotation document with a small table and a yellow highlighted total line (abstract lines only), smug annoying face.\n'
                        '3. A smaller version of the quote sheet monster (half size), torn edge, same face.\n' + NO_TEXT),
    'lead_walk.txt': (f'Create a WALK CYCLE SPRITE SHEET of {LEAD}. ' + STYLE +
                      'Chibi proportions like the attached hero walk sheet (head about 1/3 of height). Copy the attached hero walk sheet layout exactly: '
                      'a clean grid of 3 rows and 4 columns (12 full-body figures), same height, feet of each row on the same baseline. '
                      'Row 1 walking toward the viewer (front), row 2 walking away (back), row 3 walking to the RIGHT (side). 4 frames each: left foot forward, passing, right foot forward, passing. '
                      + GREEN + NO_TEXT),
    'lead_actions.txt': (f'Create an ACTION POSE SHEET of {LEAD}, the same character as in the first attached image (his walk sheet). ' + STYLE +
                         'Draw 3 big exaggerated action poses in one row, full body, three-quarter view facing RIGHT, same scale, no overlapping:\n'
                         '1. Lasso throw: swinging the coiled telephone cord overhead and throwing it forward to the right, the cord flying out in a big loop.\n'
                         '2. Yanking: both hands pulling the telephone cord back hard toward himself, leaning back, gritted teeth.\n'
                         '3. Shouting into the headset: one hand pressing the headset mic, the other pointing forward, mouth wide open.\n' + GREEN + NO_TEXT),
}
jobs = [
    ('floor_12.png', 'floor_12.txt', [mock]),
    ('props_12.png', 'props_12.txt', [props, mock]),
    ('monsters_12.png', 'monsters_12.txt', [monsters]),
    ('lead_walk.png', 'lead_walk.txt', [hero_walk, boss_walk]),
]
for name, text in prompts.items():
    (D / name).write_text(text, encoding='utf-8')
only = sys.argv[1:]
for out, prompt, refs in jobs:
    if only and out not in only:
        continue
    subprocess.run([PY, '-I', GEN, str(D / out), str(D / prompt), *refs])
# 액션은 걷기 그림이 나온 뒤에 (같은 캐릭터로)
if not only or 'lead_actions.png' in only:
    subprocess.run([PY, '-I', GEN, str(D / 'lead_actions.png'), str(D / 'lead_actions.txt'), str(D / 'lead_walk.png'), boss_act])
print('ALL DONE')
