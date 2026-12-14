from settings import ROOT, OUTPUT
import os

folder = OUTPUT / "glow"
folder.mkdir(exist_ok=False, parents=True)
os.chdir(folder)
from PIL import Image, ImageFilter
import numpy as np

N = 1200
src = Image.open(ROOT / "work/pass3/glow/m4.50.png").convert("RGB")
crop = src.crop((16, 30, 376, 390))
base = np.array(crop, dtype=np.float32)
r = base[:, :, 0]
y, x = np.mgrid[30:390, 16:376]
area = (x >= 155) & (x < 237) & (y >= 113) & (y <= 304)
core = np.clip((r - 192) / 52, 0, 1) * area


def scale(a):
    return np.array(
        Image.fromarray(a.astype("float32")).resize((N, N), Image.Resampling.BICUBIC)
    )


def blur(a, sz):
    return (
        np.array(
            Image.fromarray(np.uint8(a * 255 + 0.5)).filter(
                ImageFilter.GaussianBlur(sz * N / 360)
            ),
            dtype="float32",
        )
        / 255
    )


full = np.clip(scale(core), 0, 1)
matte = blur(full, 0.8)
tex = np.stack([scale(ch) for ch in base.transpose(2, 0, 1)], axis=2)
col = tex + (1 - full[:, :, None]) * [48, 66, 55] + [3, 0, -1]
col = np.clip(col, 0, 255)
m1 = blur(full, 5)
m2 = blur(full, 15)
m3 = blur(full, 36)
m4 = blur(full, 62)
glow = m1 * 0.40 + m2 * 0.53 + m3 * 0.78 + m4 * 0.56
glow = np.clip(glow, 0, 0.985)
q = np.linspace(-1, 1, N, dtype="float32")
v = np.minimum(
    np.clip((1 - abs(q[:, None])) * 4, 0, 1), np.clip((1 - abs(q[None, :])) * 4, 0, 1)
)
glow *= v * v * (3 - 2 * v)
alpha = matte + (1 - matte) * glow
gcol = np.array([255, 165, 55]) + np.minimum(m1[:, :, None], 0.5) * [0, 61, 70]
rgb = (col * matte[:, :, None] + gcol * ((1 - matte) * glow)[:, :, None]) / np.maximum(
    alpha[:, :, None], 1e-9
)
arr = np.uint8(np.clip(np.dstack([rgb, alpha * 255]) + 0.5, 0, 255))
arr[arr[:, :, 3] == 0, :3] = [255, 165, 55]
im = Image.fromarray(arr)
im.save("glow.png")
test = Image.new("RGB", (1440, 720))
for j, shade in enumerate(["#15262b", "#c7c0b7"]):
    bg = Image.new("RGB", im.size, shade)
    bg.paste(im, (0, 0), im)
    test.paste(bg.resize((720, 720), Image.Resampling.LANCZOS), (j * 720, 0))
test.save("深浅背景自检.png")
ref = Image.new("RGB", (1080, 360))
ref.paste(crop, (0, 0))
ref.paste(test.resize((720, 360), Image.Resampling.LANCZOS), (360, 0))
ref.save("原片对照.png")
r, c = np.where(alpha > 0.93)
print("body", c.min(), r.min(), c.max(), r.max(), "height", r.max() - r.min() + 1)
