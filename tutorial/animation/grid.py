import os, subprocess as sp, math, wave
import numpy as np
from PIL import Image as I, ImageDraw as D, ImageOps as O, ImageFilter as F
from settings import ROOT, OUTPUT

folder = OUTPUT / "grid"
folder.mkdir(exist_ok=False, parents=True)
os.chdir(folder)
W, H = 2880, 2160
X, Y = 1320, 973
cue = 53


def sx():
    sr = 48000
    total = 120000
    y = np.zeros(total)

    def note(k, d, f0, f1, gain):
        off = round(k * sr)
        t = np.arange(round(d * sr)) / sr
        a = 2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t / 0.028)) / sr
        amp = (
            (1 - np.exp(-t / 0.002))
            * np.exp(-t * 8.8)
            * np.minimum(1, (d - t) / 0.055) ** 2
        )
        sig = (
            np.sin(a)
            + 0.21 * np.sin(2 * a + 0.32)
            + 0.16 * np.sin(3 * a + 0.4)
            + 0.07 * np.sin(5 * a)
        ) * 0.83
        y[off : off + len(a)] += gain * amp * sig

    note(cue / 30, 0.142, 465, 374, 1)
    note(cue / 30 + 0.106, 0.282, 317, 219, 0.96)
    for offset, vol in [(1520, 0.050), (2700, 0.026)]:
        y[offset:] += y[:-offset] * vol
    y = y / abs(y).max() * 0.152
    with wave.open("grid.wav", "w") as f:
        f.setparams((2, 2, sr, total, "NONE", ""))
        f.writeframes(np.repeat(np.rint(y * 32767).astype("<i2"), 2).tobytes())


def rnd(im, r, col, width=1, outline=None):
    D.Draw(im).rounded_rectangle(
        (0, 0, im.width - 1, im.height - 1), r, fill=col, outline=outline, width=width
    )


def dotbg():
    bg = I.new("RGB", (W, H), "#0b0b0e")
    m = I.new("L", (W // 4, H // 4))
    D.Draw(m).rounded_rectangle((55, 180, 662, 424), 90, fill=140)
    bg.paste("#472b70", (0, 0, W, H), m.filter(F.GaussianBlur(81)).resize((W, H)))
    d = D.Draw(bg)
    for y in range(0, H, 40):
        for x in range(y % 80 // 2, W, 40):
            d.ellipse((x - 3, y - 3, x + 3, y + 3), fill="#34333f")
    return bg


def grid():
    shots = [14, 80, 107, 158, 198, 244, 264, 305, 532]
    src = str(ROOT / "film-source/review_v11/original/01.mp4")
    raw = sp.check_output(
        [
            "ffmpeg",
            "-v",
            "error",
            "-i",
            src,
            "-vf",
            "select='" + "+".join("eq(n,%d)" % x for x in shots) + "'",
            "-fps_mode",
            "passthrough",
            "-pix_fmt",
            "rgb24",
            "-f",
            "rawvideo",
            "-",
        ]
    )
    board = I.new("RGBA", (1948, 1468))
    rnd(board, 54, "#271d3c", 9, "#b994ff")
    mask = I.new("L", (620, 460))
    rnd(mask, 26, 255)
    n = 752 * 560 * 3
    assert len(raw) == 9 * n
    for j in range(9):
        tile = O.fit(
            I.frombytes("RGB", (752, 560), raw[j * n : (j + 1) * n]),
            (620, 460),
            I.Resampling.LANCZOS,
        )
        x = 26 + j % 3 * 638
        y = 26 + j // 3 * 478
        board.paste(tile, (x, y), mask)
        D.Draw(board).rounded_rectangle(
            (x, y, x + 619, y + 459), 26, outline="#ab8be2", width=4
        )
    return board


def badge():
    im = I.new("RGBA", (900, 900))
    d = D.Draw(im)
    d.ellipse((149, 169, 751, 771), fill=(26, 5, 19, 170))
    im = im.filter(F.GaussianBlur(31))
    d = D.Draw(im)
    d.ellipse((150, 150, 750, 750), fill="#f43850", outline="#ffbbc2", width=12)
    for slope in (1, -1):
        pts = [(450 + a, 450 + slope * a) for a in (-121, 121)]
        d.line(pts, fill="white", width=74)
        for x, y in pts:
            d.ellipse((x - 37, y - 37, x + 37, y + 37), fill="white")
    return im


def smooth(k):
    k = max(0, min(1, k))
    return k * k * (3 - 2 * k)


def place(im, pic, x, y, scale, alpha):
    if alpha <= 0 or scale <= 0:
        return
    w, h = [max(2, round(n * scale / 2) * 2) for n in pic.size]
    if (w, h) != pic.size:
        pic = pic.resize((w, h), I.Resampling.BICUBIC)
    a = pic.getchannel("A")
    if alpha < 1:
        a = a.point(lambda v: int(v * alpha))
    im.paste(pic, (round(x) - w // 2, round(y) - h // 2), a)


def scene(t):
    im = bg.copy()
    enter = 1 - (max(0, 1 - (t + 1) / 15)) ** 3
    out = smooth((t - 66) / 8)
    d = t - cue
    shake = 0 if d < 0 else 39 * math.sin(1.49 * d) * math.exp(-0.23 * d)
    z = (0.84 + 0.16 * enter) * (1 - 0.12 * out)
    x = X + shake
    y = Y + 174 * (1 - enter) + 90 * out
    p = smooth((t + 2) / 8) * (1 - out)
    place(im, b, x, y, z, p)
    if d >= 0:
        s = 1 + 0.17 * math.sin((d - 1) * 0.66) * math.exp(-0.21 * max(0, d - 2))
        place(im, c, x, y, z * s * smooth((d + 1) / 3), p)
    return im


sx()
bg = dotbg()
b = grid()
c = badge()
cmd = [
    "ffmpeg",
    "-loglevel",
    "error",
    "-y",
    "-f",
    "rawvideo",
    "-pix_fmt",
    "rgb24",
    "-s",
    "2880x2160",
    "-r",
    "30",
    "-i",
    "-",
    "-an",
    "-vf",
    "scale=out_color_matrix=bt709:out_range=tv",
    "-pix_fmt",
    "yuv420p",
    "-colorspace",
    "bt709",
    "-color_primaries",
    "bt709",
    "-color_trc",
    "bt709",
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-threads",
    "5",
    "-crf",
    "13",
    "-movflags",
    "+faststart",
    "grid.tmp.mp4",
]
p = sp.Popen(cmd, stdin=sp.PIPE)
still = scene(24).tobytes()
for i in range(75):
    p.stdin.write(still if 15 <= i < cue else scene(i).tobytes())
p.stdin.close()
assert p.wait() == 0
os.replace("grid.tmp.mp4", "grid.mp4")
