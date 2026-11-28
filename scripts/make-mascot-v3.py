#!/usr/bin/env python3
"""v3 마스코트 자산 생성.

1) public/mascot-curious.png — downloads/char-cat-pose2.png(앉아서 고민하는 고양이)를
   make-mascot.py와 같은 고정밀 알파 역산 방식으로 흰 배경을 투명화해 600x600 RGBA로 저장.
2) public/mascot-head.png — downloads/char-mix-1-letter.png에서 목도리·몸통을 뺀
   머리(귀~턱)만 투명 배경으로 크롭.

알파 역산 파이프라인은 make-mascot.py와 동일하게 유지한다(흰 배경 flood-fill →
경계 리미엄 복원 → 바닥 그림자 제거 → 로우컷/smoothstep → 흰색 합성 모델 역산).
"""
from PIL import Image, ImageDraw, ImageFilter
import numpy as np


def dilate(m, n=1):
    out = m.copy()
    for _ in range(n):
        p = np.pad(out, 1, constant_values=False)
        out = (
            p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
            | p[:-2, :-2] | p[:-2, 2:] | p[2:, :-2] | p[2:, 2:]
        )
    return out


def extract(src):
    """순백 배경을 투명화한 (rgb float HxWx3, alpha HxW)를 원본 해상도로 돌려준다."""
    im = Image.open(src).convert('RGB')
    w, h = im.size
    filled = im.copy()
    ImageDraw.floodfill(filled, (0, 0), (255, 0, 255), thresh=26)
    ImageDraw.floodfill(filled, (w - 1, 0), (255, 0, 255), thresh=26)
    ImageDraw.floodfill(filled, (0, h - 1), (255, 0, 255), thresh=26)
    ImageDraw.floodfill(filled, (w - 1, h - 1), (255, 0, 255), thresh=26)
    fa = np.asarray(filled).astype(np.int16)
    bg = (fa[:, :, 0] > 250) & (fa[:, :, 1] < 10) & (fa[:, :, 2] > 250)

    rgb = np.asarray(im).astype(np.float64)
    luma = rgb[:, :, 0] * 0.299 + rgb[:, :, 1] * 0.587 + rgb[:, :, 2] * 0.114

    bg_d = dilate(bg, 3)
    band = bg_d & ~bg
    opaque = ~bg_d

    fg_luma = np.where(opaque, luma, 255.0)
    fg_min = np.asarray(Image.fromarray(fg_luma.astype(np.float32), mode='F')
                        .filter(ImageFilter.MinFilter(9))).astype(np.float64)
    fg_min = np.clip(fg_min, 1.0, 254.0)

    alpha = np.ones((h, w), dtype=np.float64)
    a_band = (255.0 - luma) / np.maximum(255.0 - fg_min, 1e-6)
    a_band[fg_min > 210.0] = 0.0
    alpha[band] = np.clip(a_band[band], 0.0, 1.0)
    alpha[bg] = 0.0

    near_bg = dilate(bg, 30)
    dark_near = dilate(luma < 155.0, 4)
    alpha[near_bg & ~dark_near & (luma > 168.0)] = 0.0
    alpha[luma >= 246.0] = 0.0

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

    alpha = np.clip((alpha - 0.22) / 0.78, 0.0, 1.0)
    alpha = alpha * alpha * (3.0 - 2.0 * alpha)
    alpha[alpha < 0.02] = 0.0
    alpha[alpha > 0.98] = 1.0
    return rgb, alpha


def unpremultiply(rgb, alpha):
    a3 = alpha[:, :, None]
    safe = np.maximum(alpha, 1e-6)[:, :, None]
    color = np.where(a3 > 0, (rgb - (1.0 - a3) * 255.0) / safe, 0.0)
    color = np.clip(color, 0, 255)
    return np.where(a3 >= 1.0, rgb, color)


def fit_on_canvas(rgb, alpha, size, pad):
    """내용 영역 크롭 → premultiplied 리사이즈 → 정사각 투명 캔버스."""
    ys, xs = np.where(alpha > 0)
    y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    color = rgb[y0:y1 + 1, x0:x1 + 1]
    alpha = alpha[y0:y1 + 1, x0:x1 + 1]
    ch, cw = alpha.shape

    inner = int(size * (1 - pad * 2))
    scale = min(inner / cw, inner / ch)
    new = (max(1, round(cw * scale)), max(1, round(ch * scale)))
    chan = [Image.fromarray((color[:, :, i] * alpha).astype(np.float32), mode='F')
            .resize(new, Image.LANCZOS) for i in range(3)]
    a_small = np.clip(np.asarray(Image.fromarray(alpha.astype(np.float32), mode='F')
                                 .resize(new, Image.LANCZOS)).astype(np.float64), 0.0, 1.0)
    rgb_small = np.dstack([np.asarray(c).astype(np.float64) for c in chan])
    rgb_small = np.where(a_small[:, :, None] > 1e-4,
                         rgb_small / np.maximum(a_small, 1e-4)[:, :, None], 0.0)
    rgb_small = np.clip(rgb_small, 0, 255)
    a_small[a_small < 0.02] = 0.0

    canvas = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    piece = Image.fromarray(np.dstack([rgb_small, a_small * 255.0]).astype(np.uint8), mode='RGBA')
    canvas.paste(piece, ((size - new[0]) // 2, (size - new[1]) // 2), piece)
    return canvas


def fit_box_on_canvas(rgb, alpha, box, size, pad):
    x0, y0, x1, y1 = box
    return fit_on_canvas(rgb[y0:y1, x0:x1], alpha[y0:y1, x0:x1], size, pad)


def main():
    import sys
    src_pose2 = 'downloads/char-cat-pose2.png'
    rgb2, a2 = extract(src_pose2)
    curious = fit_on_canvas(unpremultiply(rgb2, a2), a2, 600, 0.04)
    out2 = 'projects/does-he-like-me/public/mascot-curious.png'
    curious.save(out2, optimize=True)
    print('saved', out2, curious.size)

    if '--debug' in sys.argv:
        ys, xs = np.where(a2 > 0.5)
        print('pose2 bbox', xs.min(), ys.min(), xs.max(), ys.max())

        rgb1, a1 = extract('downloads/char-mix-1-letter.png')
        ys, xs = np.where(a1 > 0.5)
        print('pose1 bbox', xs.min(), ys.min(), xs.max(), ys.max())
        # 행별 실루엣 폭(중앙 연속 구간) 출력
        solid = a1 > 0.35
        for y in range(0, 1254, 30):
            row = np.where(solid[y])[0]
            if len(row):
                print(y, 'span', row.min(), row.max(), 'n', len(row))


if __name__ == '__main__':
    main()
