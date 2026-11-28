#!/usr/bin/env python3
"""마스코트 원본(downloads/char-mix-1-letter.png)의 순백 배경을 투명화하고 800x800 PNG로 저장한다.

- 테두리에서 시작하는 flood-fill로 배경만 제거(캐릭터 내부의 밝은 하이라이트는 보존)
- 경계 리미엄 픽셀은 흰색 합성 모델(obs = a*fg + (1-a)*255)로 알파·색을 복원해 흰 테두리 잔상 제거
- 바닥의 옅은 그림자는 지우고, UI에서는 CSS drop-shadow로 입체감을 준다
"""
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

SRC = 'downloads/char-mix-1-letter.png'
DST = 'projects/does-he-like-me/public/mascot.png'
SIZE = 800
PAD = 0.04

im = Image.open(SRC).convert('RGB')
w, h = im.size

# 1) 테두리에서 연결된 순백 배경 flood-fill (마젠타로 표시)
filled = im.copy()
ImageDraw.floodfill(filled, (0, 0), (255, 0, 255), thresh=26)
ImageDraw.floodfill(filled, (w - 1, 0), (255, 0, 255), thresh=26)
ImageDraw.floodfill(filled, (0, h - 1), (255, 0, 255), thresh=26)
ImageDraw.floodfill(filled, (w - 1, h - 1), (255, 0, 255), thresh=26)
fa = np.asarray(filled).astype(np.int16)
bg = (fa[:, :, 0] > 250) & (fa[:, :, 1] < 10) & (fa[:, :, 2] > 250)

rgb = np.asarray(im).astype(np.float64)
luma = rgb[:, :, 0] * 0.299 + rgb[:, :, 1] * 0.587 + rgb[:, :, 2] * 0.114

# 2) 배경에서 1~3px 떨어진 경계 밴드 = 리미엄(anti-alias) 후보
def dilate(m, n=1):
    out = m.copy()
    for _ in range(n):
        p = np.pad(out, 1, constant_values=False)
        out = (
            p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
            | p[:-2, :-2] | p[:-2, 2:] | p[2:, :-2] | p[2:, 2:]
        )
    return out

bg_d = dilate(bg, 3)
band = bg_d & ~bg                      # 배경에 붙은 얇은 띠
opaque = ~bg_d                         # 확실히 불투명한 내부

# 내부의 가장 어두운 값을 기준으로 알파 추정(검은 고양이·올리브 봉투 모두 대응)
fg_luma = np.where(opaque, luma, 255.0)
fg_min = np.asarray(Image.fromarray(fg_luma.astype(np.float32), mode='F')
                    .filter(ImageFilter.MinFilter(9))).astype(np.float64)
fg_min = np.clip(fg_min, 1.0, 254.0)

alpha = np.ones((h, w), dtype=np.float64)
a_band = (255.0 - luma) / np.maximum(255.0 - fg_min, 1e-6)
# 주변 9px 안에 캐릭터(어두운 색)가 없는 띠는 바닥 그림자이므로 완전히 지운다
a_band[fg_min > 210.0] = 0.0
alpha[band] = np.clip(a_band[band], 0.0, 1.0)
alpha[bg] = 0.0

# 바닥의 옅은 그림자(밝은 회색이 배경 가까이에 넓게 퍼진 부분)는 남기지 않는다.
# 캐릭터 경계의 anti-alias는 어두운 몸통에서 2px 이내이므로 건드리지 않는다.
near_bg = dilate(bg, 30)
dark_near = dilate(luma < 155.0, 4)
alpha[near_bg & ~dark_near & (luma > 168.0)] = 0.0
# 그림자·발 사이에 갇혀 flood-fill이 닿지 못한 순백 공간도 배경으로 처리
# (캐릭터는 검정·올리브라 루마 246 이상은 배경 외에 없다)
alpha[luma >= 246.0] = 0.0

# 발밑 기준선 아래로 퍼진 밝은 그림자도 지운다(칼럼별 가장 아래 어두운 픽셀보다 아래 = 그림자)
dark = luma < 140.0
ys_dark = np.where(dark.any(axis=0), h - 1 - np.argmax(dark[::-1], axis=0), -1)
valid = ys_dark >= 0
if valid.any():
    xs_valid = np.where(valid)[0]
    ys_dark = np.interp(np.arange(w), xs_valid, ys_dark[valid]).astype(int)
    win = 70
    padded = np.pad(ys_dark, win, mode='edge')
    ybot = np.max([padded[i:i + w] for i in range(2 * win + 1)], axis=0)
    below = np.arange(h)[:, None] > ybot[None, :]
    alpha[below & (luma > 150.0)] = 0.0
# 아주 옅은 잔여물(바닥 그림자 등)은 완전히 제거하고, 남은 경계는 부드럽게 정리
# (그림자는 알파 0.05~0.20 구간에 넓게 퍼져 있어 로우컷 + smoothstep으로 지운다)
alpha = np.clip((alpha - 0.22) / 0.78, 0.0, 1.0)
alpha = alpha * alpha * (3.0 - 2.0 * alpha)
alpha[alpha < 0.02] = 0.0
alpha[alpha > 0.98] = 1.0

# 3) 흰색 합성 모델 역산으로 경계 색 복원 (흰 테두리 제거)
a3 = alpha[:, :, None]
safe = np.maximum(alpha, 1e-6)[:, :, None]
color = np.where(a3 > 0, (rgb - (1.0 - a3) * 255.0) / safe, 0.0)
color = np.clip(color, 0, 255)
# 완전 불투명 영역은 원본 색 유지
color = np.where(a3 >= 1.0, rgb, color)

# 4) 내용 영역 크롭 → premultiplied 상태로 리사이즈(흰 테두리·링잉 방지) → 정사각 캔버스
ys0, ys1 = np.where(alpha > 0)[0].min(), np.where(alpha > 0)[0].max()
xs0, xs1 = np.where(alpha > 0)[1].min(), np.where(alpha > 0)[1].max()
color = color[ys0:ys1 + 1, xs0:xs1 + 1]
alpha = alpha[ys0:ys1 + 1, xs0:xs1 + 1]
cw, ch = alpha.shape[1], alpha.shape[0]

inner = int(SIZE * (1 - PAD * 2))
scale = min(inner / cw, inner / ch)
new = (max(1, round(cw * scale)), max(1, round(ch * scale)))

chan = [Image.fromarray((color[:, :, i] * alpha).astype(np.float32), mode='F').resize(new, Image.LANCZOS)
        for i in range(3)]
a_small = np.clip(np.asarray(Image.fromarray(alpha.astype(np.float32), mode='F')
                             .resize(new, Image.LANCZOS)).astype(np.float64), 0.0, 1.0)
rgb_small = np.dstack([np.asarray(c).astype(np.float64) for c in chan])
rgb_small = np.where(a_small[:, :, None] > 1e-4, rgb_small / np.maximum(a_small, 1e-4)[:, :, None], 0.0)
rgb_small = np.clip(rgb_small, 0, 255)
# 축소 과정에서 생긴 미세 링잉(아주 옅은 잡티)은 잘라낸다
a_small[a_small < 0.02] = 0.0

mascot = Image.fromarray(np.dstack([rgb_small, a_small * 255.0]).astype(np.uint8), mode='RGBA')

canvas = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
canvas.paste(mascot, ((SIZE - new[0]) // 2, (SIZE - new[1]) // 2), mascot)
canvas.save(DST, optimize=True)
print('saved', DST, canvas.size, 'src crop', (cw, ch))

# 5) 작은 아바타용 머리 크롭 (public/mascot-avatar.png)
box = (176, 18, 556, 398)
head = canvas.crop(box)
AV = 400
canvas_av = Image.new('RGBA', (AV, AV), (0, 0, 0, 0))
inner_av = int(AV * 0.86)
head = head.resize((inner_av, inner_av), Image.LANCZOS)
canvas_av.paste(head, ((AV - inner_av) // 2, (AV - inner_av) // 2), head)
canvas_av.save('projects/does-he-like-me/public/mascot-avatar.png', optimize=True)
print('saved avatar', canvas_av.size)
