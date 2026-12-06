# 시즌 2 그림 한 장을 Codex로 그린다 (youtube-content-2 tools/codex_image.py 를 부른다)
#   python -I gen.py <저장할 png> <프롬프트 txt> [참조 그림 ...]
# 같은 이름이 있으면 codex_image.py 가 _2, _3 을 붙여 저장한다 (덮어쓰지 않음)
import subprocess, sys, time

PY = r'D:\AI_WORK\youtube-content-2\.venv\Scripts\python.exe'
TOOL = r'D:\AI_WORK\youtube-content-2\tools\codex_image.py'

out, prompt, *refs = sys.argv[1:]
cmd = [PY, '-I', TOOL, '--out', out, '--prompt-file', prompt]
if refs:
    cmd += ['--ref', *refs]
print(f'=== start {time.strftime("%H:%M:%S")} {out}', flush=True)
r = subprocess.run(cmd)
print(f'=== end {time.strftime("%H:%M:%S")} code={r.returncode}', flush=True)
sys.exit(r.returncode)
