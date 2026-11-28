#!/usr/bin/env python3
"""public/mascot-head.png 생성: char-mix-1-letter.png에서 머리(귀~턱)만 투명 배경으로 크롭.

- make-mascot.py와 같은 알파 역산 파이프라인(make-mascot-v3.extract) 사용
- 목도리(올리브) 픽셀 제거 → 수염 등 가는 선은 열림 연산으로 정리
- 머리에 연결된 한 덩어리만 남겨(테두리·몸통·꼬리 제외) 정사각 투명 캔버스에 배치
"""
import importlib.util
import numpy as np
from PIL import Image, ImageFilter
import cv2

spec = importlib.util.spec_from_file_location('mv3', 'projects/does-he-like-me/scripts/make-mascot-v3.py')
mv3 = importlib.util.module_from_spec(spec); spec.loader.exec_module(mv3)

SRC = 'downloads/char-mix-1-letter.png'
DST = 'projects/does-he-like-me/public/mascot-head.png'
SIZE = 512
PAD = 0.02

rgb, a = mv3.extract(SRC)
r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]

# 목도리(올리브): B가 G보다 확실히 낮고 G가 충분히 밝다. 검은 털은 R≈G≈B.
# 목도리는 턱 아래(y>=500)에만 나오므로, 눈동자의 크림색 하이라이트는 건드리지 않도록 제한한다.
olive = ((g - b) > 20) & (g > 30) & (g < 185) & (np.abs(r - g) < 32)
olive[:500, :] = False
olive = np.asarray(Image.fromarray((olive * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))) > 128
a = a * (~olive)

# 수염·목도리 경계의 가는 잔여물은 열림 연산(9px)으로 제거
opened = np.asarray(Image.fromarray((a > 0.03).astype(np.uint8) * 255)
                    .filter(ImageFilter.MinFilter(9))
                    .filter(ImageFilter.MaxFilter(9))) > 128
a = a * opened

# 머리에 해당하는 연결 성분만 유지 (턱 아래 몸통·꼬리·테두리 제외)
mask = (a > 0.03).astype(np.uint8)
n, labels = cv2.connectedComponents(mask, connectivity=8)
seed = labels[300, 600]
if seed == 0:
    counts = [(labels == i).sum() for i in range(1, n)]
    seed = int(np.argmax(counts)) + 1
a = a * (labels == seed)

# 아주 옅은 잔여물(경계 부스러기) 제거 후 경계 부드럽게
a = np.clip((a - 0.30) / 0.70, 0.0, 1.0)
a = a * a * (3.0 - 2.0 * a)
a[a < 0.02] = 0.0

ys, xs = np.where(a > 0.02)
x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
print('head bbox', (x0, y0, x1, y1), 'w/h', x1 - x0 + 1, y1 - y0 + 1)

color = mv3.unpremultiply(rgb, a)
head = mv3.fit_box_on_canvas(color, a, (x0, y0, x1 + 1, y1 + 1), SIZE, PAD)
head.save(DST, optimize=True)
print('saved', DST, head.size)
