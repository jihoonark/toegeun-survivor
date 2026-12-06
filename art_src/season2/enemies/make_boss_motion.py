# 상사 3명의 걷기 그림(앞·뒤·옆 각 4장)과 액션 자세 3가지를 차례로 그린다 (사람 12-06: 사람 캐릭터에 큰 액션)
#   python -I make_boss_motion.py [파일 이름 ...]
import subprocess, sys
from pathlib import Path

D = Path(__file__).resolve().parent
S2 = D.parent
PY = r'D:\AI_WORK\youtube-content-2\.venv\Scripts\python.exe'
GEN = str(S2 / 'gen.py')
WALK_REF = str(S2 / 'hero' / 'hero_walk.png')

BOSSES = {
    'teamlead': {
        'ref': str(D / 'teamlead_sheet.png'),
        'who': 'the TEAM LEADER from the attached model sheet (middle-aged man, short neat black hair with grey strands, stern frowning face, grey suit, green necktie, thick document bundle with a black binder clip and yellow/orange sticky tabs)',
        'actions': [
            'shouting "just one more thing": leaning forward, mouth wide open yelling, thrusting the document bundle forward toward the right with one arm fully extended, the other fist clenched',
            'throwing: both arms raised overhead in the middle of hurling a big stack of documents forward to the right, papers flying out',
            'angry stomp: one foot raised high to stomp the floor, fists clenched, face red, steam puffs from his head',
        ],
    },
    'neighbor': {
        'ref': str(D / 'bosses_sheet.png'),
        'who': 'the NEIGHBOR-TEAM MANAGER from the attached boss model sheet (the man in the purple suit with round glasses and a sly closed-eye smile, holding a cardboard box with a white right arrow)',
        'actions': [
            'pushing work away: both arms fully extended forward to the right, shoving the cardboard box away from himself, body leaning forward, sly grin',
            'smug: adjusting his round glasses with one finger, the glasses glinting, the box tucked under the other arm, smirking',
            'tossing: throwing the cardboard box up and forward to the right in an arc with both hands, the box in mid-air above him',
        ],
    },
    'facilitator': {
        'ref': str(D / 'bosses_sheet.png'),
        'who': 'the MEETING FACILITATOR from the attached boss model sheet (the woman with a neat ponytail, teal blazer, headset microphone, ID lanyard, pointer stick with a glowing yellow tip)',
        'actions': [
            'pointing: arm fully extended to the right, aiming the pointer stick straight at someone to the right, the yellow tip glowing brightly, other hand on hip, big confident smile',
            'clapping: both hands clapping together in front of her chest with small motion lines, cheerful "next person!" face',
            'talking on headset: one hand pressing the headset microphone, the other hand raised with an open palm, mouth open talking, eyebrows raised',
        ],
    },
}

COMMON = ('Match the character and the art style of the attached reference images EXACTLY (same face, hair, outfit, colors, chibi proportions, '
          'clean hand-painted cel-shaded cartoon with bold smooth outlines). Fictional character, not a real person. '
          'Plain pure white background (#ffffff), wide 16:9 landscape layout. No text, no letters, no numbers, no logos. '
          'Only a very soft small shadow under each figure. No background objects.')

jobs = []
for name, b in BOSSES.items():
    walk = (f'Create a WALK CYCLE SPRITE SHEET of {b["who"]}.\n'
            'Layout: a clean grid of 3 rows and 4 columns (12 full-body figures), evenly spaced, no overlapping, every figure the same height, '
            'the feet of each row on the same baseline (the last attached image shows the hero walk sheet of this game: copy that exact layout).\n'
            '- Row 1: walking TOWARD the viewer (front view). 4 frames: left foot forward, passing, right foot forward, passing.\n'
            '- Row 2: walking AWAY from the viewer (back view). Same 4 frames.\n'
            '- Row 3: walking to the RIGHT (side view, facing right). Same 4 frames, clear leg steps and arm swing.\n'
            'Keep holding the same prop in the same hand while walking.\n' + COMMON)
    acts = (f'Create an ACTION POSE SHEET of {b["who"]}.\n'
            'Draw 3 big, exaggerated, easy-to-read action poses in one row, full body, three-quarter view facing RIGHT, same scale, evenly spaced, no overlapping:\n'
            + '\n'.join(f'{i + 1}. {a}' for i, a in enumerate(b['actions'])) + '\n' + COMMON)
    (D / f'prompt_{name}_walk.txt').write_text(walk, encoding='utf-8')
    (D / f'prompt_{name}_actions.txt').write_text(acts, encoding='utf-8')
    jobs.append((f'{name}_walk.png', f'prompt_{name}_walk.txt', [b['ref'], WALK_REF]))
    jobs.append((f'{name}_actions.png', f'prompt_{name}_actions.txt', [b['ref']]))

only = sys.argv[1:]
for out, prompt, refs in jobs:
    if only and out not in only:
        continue
    subprocess.run([PY, '-I', GEN, str(D / out), str(D / prompt), *refs])
print('ALL DONE')
