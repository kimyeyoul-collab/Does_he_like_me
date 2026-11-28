"""섹션별 스크린샷을 세로로 이어 붙인다. (같은 너비 전제)
사용: python3 scripts/stitch.py <출력.png> <입력1.png> <입력2.png> ...
"""
import sys
from PIL import Image

out, *inputs = sys.argv[1:]
images = [Image.open(p).convert("RGB") for p in inputs]
width = max(im.width for im in images)
total = sum(im.height for im in images)

canvas = Image.new("RGB", (width, total), "white")
y = 0
for im in images:
    canvas.paste(im, (0, y))
    y += im.height
canvas.save(out)
print(f"{out} {canvas.width}x{canvas.height} ← {len(images)}장")
