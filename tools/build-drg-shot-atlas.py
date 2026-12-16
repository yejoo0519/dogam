# 내 스펙 '보유 드래곤' 스크린샷 인식용 아틀라스를 만듭니다.
# 저장소 루트에서 실행: python3 tools/build-drg-shot-atlas.py
# 새 드래곤을 추가하거나 dragon/{id}/profile/*.png 를 바꾸면 다시 실행해서
# data/drg-shot-atlas.webp · data/drg-shot-atlas.json 을 같이 올려 주세요.
#
# 게임 목록 아이콘(135px 칸)은 profile 90px 그림을 1.825배 확대해 가운데를 자른 모양입니다.
# 그 칸을 R×R로 박스 평균 축소한 뒤, 타입 글자(오른쪽 위)와 단계 표시(아래)를 피한
# 가운데 띠(세로 30~72%, 가로 5~80%)만 저장합니다. 알파 = 그림이 있는 칸(마스크).
import json, os, subprocess
import numpy as np
from PIL import Image

R = 24
SC = 1.825
RY = (0.30, 0.72)
RX = (0.05, 0.80)
COLS = 64
OUT_IMG = 'data/drg-shot-atlas.webp'
OUT_JSON = 'data/drg-shot-atlas.json'


def box_down(a, R):
    """a: (H,W,C) float, 정사각형 → R×R 박스 평균 (my-drg-shot.js 와 같은 방식)"""
    H = a.shape[0]
    out = np.zeros((R, R, a.shape[2]), np.float32)
    for i in range(R):
        y0, y1 = int(i * H / R), int((i + 1) * H / R)
        for j in range(R):
            x0, x1 = int(j * H / R), int((j + 1) * H / R)
            out[i, j] = a[y0:max(y1, y0 + 1), x0:max(x1, x0 + 1)].mean((0, 1))
    return out


def load90(p):
    im = Image.open(p).convert('RGBA')
    if im.size == (90, 90):
        return im
    if im.width > 90 or im.height > 90:
        return im.resize((90, 90), Image.BILINEAR)
    c = Image.new('RGBA', (90, 90), (0, 0, 0, 0))  # 여백이 잘린 그림은 원래 크기 그대로 가운데에
    c.paste(im, ((90 - im.width) // 2, (90 - im.height) // 2))
    return c


def main():
    ids = json.loads(subprocess.check_output(['node', '-e',
        'globalThis.window=globalThis;globalThis.DV1_DRAGONS=require("./dragons.js");'
        'require("./cham-rules.js");require("./dragon-views.js");'
        'console.log(JSON.stringify(DV1_DRAGON_VIEWS.dexRows().map(x=>x.id)))']))
    ry0, ry1 = int(RY[0] * R), int(RY[1] * R)
    rx0, rx1 = int(RX[0] * R), int(RX[1] * R)
    th, tw = ry1 - ry0, rx1 - rx0
    tiles, keys = [], []
    sz = int(round(90 * SC))
    off = (135 - sz) // 2
    for i in ids:
        for st in range(2, 9):
            p = f'dragon/{i}/profile/{st}.png'
            if not os.path.exists(p):
                continue
            big = load90(p).resize((sz, sz), Image.BILINEAR)
            cell = Image.new('RGBA', (135, 135), (0, 0, 0, 0))
            cell.paste(big, (off, off + 2))
            a = box_down(np.asarray(cell, np.float32), R)[ry0:ry1, rx0:rx1]
            t = np.zeros((th, tw, 4), np.uint8)
            m = a[..., 3] > 128
            t[..., :3] = np.clip(np.round(a[..., :3]), 0, 255).astype(np.uint8)
            t[..., 3] = np.where(m, 255, 0)
            t[~m] = 0
            tiles.append(t)
            keys.append([int(i), st])
    rows = (len(tiles) + COLS - 1) // COLS
    at = np.zeros((rows * th, COLS * tw, 4), np.uint8)
    for k, t in enumerate(tiles):
        r, c = divmod(k, COLS)
        at[r * th:(r + 1) * th, c * tw:(c + 1) * tw] = t
    Image.fromarray(at, 'RGBA').save(OUT_IMG, lossless=True, quality=100, method=6)
    with open(OUT_JSON, 'w') as f:
        json.dump({'R': R, 'ry': [ry0, ry1], 'rx': [rx0, rx1], 'tw': tw, 'th': th, 'cols': COLS, 'keys': keys},
                  f, separators=(',', ':'))
    print(len(tiles), 'tiles', at.shape, os.path.getsize(OUT_IMG), 'bytes')


if __name__ == '__main__':
    main()
