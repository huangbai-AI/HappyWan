from PIL import Image, ImageDraw, ImageOps, ImageChops
from functools import lru_cache as cache

W, H = 2880, 2160
P = "#bd9aff"
A = "#8152ff"
F = "#f7f6ff"
M = "#bdbac9"
D = "#9b98a8"


def clip(p):
    return max(0, min(1, p))


def smooth(p):
    p = clip(p)
    return p * p * (3 - 2 * p)


def ease(p):
    return 1 - (1 - clip(p)) ** 3


from settings import REF, WEB, face


@cache(None)
def font(s, b):
    return face("HW_CJK", s, b)


def tx(im, x, y, msg, s=80, c=F, b=7, a="lm"):
    d = ImageDraw.Draw(im)
    f = font(s, b)
    d.text((round(x), round(y)), msg, font=f, fill=c, anchor=a)
    return round(x + d.textlength(msg, font=f))


def rr(im, x, y, w, h, r, c, e=None, l=3):
    ImageDraw.Draw(im).rounded_rectangle(
        (x, y, x + w - 1, y + h - 1), radius=r, fill=c, outline=e, width=l
    )


def ln(im, pts, c=F, l=8):
    d = ImageDraw.Draw(im)
    d.line(pts, c, l, joint="curve")
    for x, y in pts:
        d.ellipse((x - l // 2, y - l // 2, x + l // 2, y + l // 2), fill=c)


def plus(im, x, y, c=M, s=36):
    ln(im, [(x - s, y), (x + s, y)], c)
    ln(im, [(x, y - s), (x, y + s)], c)


def layer(im, pic, x, y, u=1, dy=80):
    if u <= 0:
        return
    y = round(y - (1 - u) * dy)
    alpha = pic.getchannel("A")
    if u < 1:
        alpha = alpha.point(lambda a: a * u)
    im.paste(pic, (round(x), y), alpha)


from cursor import cursor
from pathlib import Path as Path
from math import sin, cos, exp, pi


def rounded(im, r):
    mask = Image.new("L", im.size)
    rr(mask, 0, 0, *im.size, r, 255)
    im.putalpha(mask)
    return im


def mix(im, fg, x, y, a=1):
    x = round(x)
    y = round(y)
    if a <= 0:
        return
    m = fg.getchannel("A")
    if a < 1:
        m = m.point(lambda v: v * a)
    im.paste(fg, (x, y), m)


def centered(im, x, y, s, sz=56, color=F, b=3, align="l"):
    if not s:
        return x
    f = font(sz, b)
    d = ImageDraw.Draw(im)
    # Anchor every line on the same optical CJK centre, regardless of punctuation or descenders.
    box = f.getbbox("典", anchor="ls")
    d.text(
        (round(x), round(y - (box[1] + box[3]) / 2)),
        s,
        font=f,
        fill=color,
        anchor=align + "s",
    )
    return x + round(f.getlength(s))


def glow(w, h, r, g, b):
    m = (
        Image.radial_gradient("L")
        .resize((w, h), Image.Resampling.BILINEAR)
        .point(lambda q: round(255 * max(0, 1 - q / 184) ** 2))
    )
    out = Image.new("RGBA", (w, h), (r, g, b, 0))
    out.putalpha(m)
    return out


purple = glow(600, 330, 126, 65, 255)
violet = glow(600, 320, 74, 39, 192)
bgsm = Image.new("RGB", (720, 540), (11, 10, 16))
dots = Image.new("L", (W, H))
d = ImageDraw.Draw(dots)
for y in range(0, H, 34):
    for x in range(y % 68 // 2, W, 34):
        d.ellipse((x - 2, y - 2, x + 2, y + 2), fill=54)


def bg(t):
    im = bgsm.copy()
    mix(im, purple, -55 + 133 * sin(0.039 * t), 26 + 88 * cos(t * 0.045), 0.63)
    mix(im, violet, 174 + 51 * cos(0.053 * t), 140 + 72 * sin(t * 0.042), 0.78)
    im = im.resize((W, H), Image.Resampling.BILINEAR)
    im.paste((145, 126, 179), (0, 0, W, H), dots)
    return im


def get(name):
    return Image.open(WEB / (name + ".png")).convert("RGBA")


allbox = get("all")
editbox = get("editing")
param = get("params")
mode = get("popup")
base = "#1d1d1d"
S = 0.88
BW = round(2780 * S)
BH = round(720 * S)
X = (W - BW) // 2
Y = 937


def Xp(x):
    return round(X + 4 * S * x)


def Yp(y):
    return round(Y + 4 * S * y)


def control(im, xx, yy, ww, hh, r, opacity=120):
    q = Image.new("RGBA", (ww, hh))
    rr(q, 0, 0, ww, hh, r, (134, 92, 255, opacity // 3), (172, 143, 255, opacity), 3)
    mix(im, q, xx, yy)


def shell(edit=False, sec=24, active=True, focus=None):
    im = editbox.copy() if edit else allbox.copy()
    d = ImageDraw.Draw(im)
    d.rectangle((794 if edit else 380, 45, 2730, 485), fill=base)
    if not edit:
        d.rectangle((1401, 524, 1542, 643), fill=base)
        centered(im, 1419, 583, str(sec) + "s", 55)
    else:
        d.rectangle((1044, 529, 1210, 635), fill=base)
        centered(im, 1048, 583, "720P", 55)
    if active:
        d.ellipse((2572, 512, 2715, 655), fill="#794cff")
        # exact arrow mask from disabled submit icon
        crop = allbox.crop((2604, 544, 2684, 624))
        mask = crop.getchannel("R").point(lambda v: round(255 * clip((v - 54) / 34)))
        im.paste("#ffffff", (2604, 544, 2684, 624), mask)
    if focus == "mode":
        control(im, 64, 512, 400, 144, 39, 221)
    if focus == "settings":
        control(im, 920, 512, 628, 144, 39, 218)
    return im


def mount(im, box, alpha=1, dx=0, dy=0):
    pic = rounded(box.resize((BW, BH), Image.Resampling.LANCZOS), 85)
    rr(pic, 0, 0, BW, BH, 85, None, "#55505e", 3)
    mix(im, pic, X + dx, Y + dy, alpha)


@cache(None)
def raw(i):
    return Image.open(REF / (("ref%d.jpg" % i) if i >= 0 else "shot9.jpg")).convert(
        "RGB"
    )


@cache(120)
def tile(i, h=258):
    src = raw(i)
    w = round(src.width / src.height * h)
    im = rounded(src.resize((w, h), Image.Resampling.LANCZOS), 28)
    rr(im, 0, 0, w, h, 28, None, "#c4a3ff", 5)
    return im


@cache(None)
def cardbg(w, h):
    return glow(w + 300, h + 255, 143, 68, 255)


def drawcard(im, p, x, y, u=1, s=1, flash=0, rot=0):
    if u <= 0:
        return
    w, h = p.size
    if abs(s - 1) > 0.002:
        p = p.resize((round(s * w), round(s * h)), Image.Resampling.BILINEAR)
    if abs(rot) > 0.3:
        p = p.rotate(rot, resample=Image.Resampling.BILINEAR, expand=True)
    if flash > 0.015:
        g = cardbg(w, h)
        mix(im, g, x - g.width / 2, y - g.height / 2, u * flash)
    mix(im, p, x - p.width / 2, y - p.height / 2, u)


@cache(None)
def count_ink(value):
    glyph = Image.new("L", (256, 160))
    ImageDraw.Draw(glyph).text(
        (128, 80), str(value), font=face("HW_COUNT", 113), anchor="mm", fill=255
    )
    return glyph.crop(glyph.getbbox())


def cardrow(im, t, rapid=False):
    ids = [8, 4, 0, 1, 3, 5, 6] if rapid else [0, 1, 3, 5, 6]
    step = 7.4 if rapid else 11
    ht = 252
    pics = [tile(i, ht) for i in ids]
    gap = 26
    row = [p.width for p in pics]
    cw = 310
    left = (W - sum(row[-5:]) - 5 * gap - cw) / 2
    end = left + sum(row[-5:]) + gap * 5 + cw / 2
    rank = clip((t - 11) / (step * (len(ids) - 1))) * (len(ids) - 1)
    if rapid:
        off = sum(
            (row[j] + gap) * (1 - ease((t - 11 - (j + 4) * step) / 10))
            for j in range(2)
        )
    else:
        off = 0
    x = left + off - sum(w + gap for w in row[:-5])
    y = 696
    for j, q in enumerate(pics):
        v = (t - 11 - j * step) / 10
        p = ease(v)
        a = p * (1 - ease((t - 11 - (j + 4) * step) / 9) if rapid and j < 2 else 1)
        drawcard(
            im,
            q,
            x + q.width / 2 + 96 * (1 - p),
            y - 116 * (1 - p),
            a,
            0.74 + 0.26 * p + 0.07 * sin(clip(v) * pi),
            sin(pi * clip(v)),
            -4 * (1 - p),
        )
        x += q.width + gap
    start = 59 if rapid else 67
    if rapid:
        # One incoming reference at a time at first, accelerating to a cascading stack.
        for j in range(65):
            arrive = start + 48 * ((j / 64) ** 0.94)
            v = (t - arrive + 12) / 12
            if not 0 < v < 1:
                continue
            f = clip(v)
            size = 0.60 + 0.36 * f
            q = tile((j * 7 + 2) % 15, 181)
            drawcard(
                im,
                q,
                end + 70 * (1 - f) + 536 * (1 - f) ** 1.55,
                y - 132 * (1 - f) - 29 * sin(pi * f),
                min(1, 4 * f, 6 * (1 - f)) * 0.92,
                size,
                0.57,
                14 * (1 - f),
            )
    if t >= start - 2:
        n = (
            min(65, 1 + int(64 * (clip((t - start) / 48) ** (1 / 0.94))))
            if rapid
            else min(3, 1 + int((t - start + 2) / 7))
        )
        f = (
            exp(-(((t - start - 51) / 6) ** 2))
            if rapid
            else exp(-(((t - start - 15) / 5) ** 2))
        )
        g = ease((t - start + 3) / 7)
        q = Image.new("RGBA", (cw, ht))
        rr(
            q,
            0,
            0,
            cw,
            ht,
            30,
            (round(55 + 76 * f), round(36 + 38 * f), round(84 + 154 * f), 248),
            "#b789ff",
            5,
        )
        if rapid:
            ink = count_ink(5 + n)
            x0, y0 = round((cw - ink.width) / 2), round(ht * 0.39 - ink.height / 2)
            q.paste(F, (x0, y0, x0 + ink.width, y0 + ink.height), ink)
            centered(q, cw / 2, ht * 0.766, "份素材", 43, F, 7, "m")
        else:
            centered(q, cw / 2, ht / 2, "+" + str(n), 81, F, 11, "m")
        drawcard(im, q, end, y, g, 0.86 + 0.14 * g + 0.072 * f, 0.45 + f * 0.5)


def prompt(q, s, t, x=400, y=116, delay=0, rate=1, size=56, caret=False):
    n = min(len(s), max(0, round((t - delay) * rate)))
    edge = centered(q, x, y, s[:n], size)
    if t >= delay and (n < len(s) or caret and t % 28 < 16):
        ln(q, [(edge + 9, y - size // 2), (edge + 9, y + size // 2)], P, 5)


def shine(im, t):
    if t < 140:
        return
    u = clip((t - 140) / 63)
    cx = BW + 270 - (BW + 660) * (1 - (1 - u) ** 1.46)
    a = sin(pi * u) ** 0.45
    beam = Image.new("RGBA", (1024, BH))
    d = ImageDraw.Draw(beam)
    for k in range(2):
        for x in range(0, 1024, 17):
            w = exp(-(((x - 512) / 242) ** 2))
            yy = BH * 0.45 + sin((cx + x) * 0.0034 + u * 6.7 + k * 1.5) * 137
            for y in range(0, BH, 17):
                h = exp(-(((y - yy) / 146) ** 2)) * w
                if h < 0.018:
                    continue
                r = round(1 + 5 * h)
                v = round((145 + 90 * sin((x + y) * 0.09 + t * 0.34) ** 2) * a * h)
                d.ellipse((x - r, y - r, x + r, y + r), fill=(205, 167, 255, v))
    mix(beam, glowbeam, 0, 0, 0.36 * a)
    fg = Image.new("RGBA", (BW, BH))
    fg.paste(beam, (round(cx - 512), 0))
    mask = Image.new("L", fg.size)
    rr(mask, 0, 0, BW, BH, 84, 255)
    fg.putalpha(ImageChops.multiply(mask, fg.getchannel("A")))
    mix(im, fg, X, Y)


glowbeam = glow(1024, BH, 148, 71, 255)


def scene1(t):
    im = bg(t)
    q = shell(active=t > 16)
    for j, line in enumerate(
        [
            "阴天的小镇公交站，少年背对镜头，头顶亮起数字 1。",
            "女孩把纸杯蛋糕递给男孩，风衣男抬手看表。",
            "镜头缓慢推近，路人各自走过，保持自然的街道环境声。",
        ]
    ):
        prompt(q, line, t, 400, 112 + 97 * j, 23 + j * 11, 2.25)
    p = ease((t + 3) / 14)
    mount(im, q, p, 0, (1 - p) * 115)
    cardrow(im, t, True)
    shine(im, t)
    return im


def tag(q, x, y, i, s):
    w = round(font(54, 3).getlength(s)) + 135
    rr(q, x, y - 47, w, 94, 24, "#413258")
    mix(q, rounded(ImageOps.fit(raw(i), (68, 68)), 15), x + 14, y - 34)
    centered(q, x + 98, y, s, 54, "#e4d8ff")
    return x + w + 24


def C03(t):
    im = bg(t)
    cardrow(im, t * 0.95)
    k = t - 97
    q = shell(active=k > 32)
    if k < 10:
        centered(q, 400, 116, "输入 @ 快速引用参考素材", 56, D)
    elif k < 33:
        centered(q, 400, 116, "@", 60, P)
    else:
        x = tag(q, 400, 130, 0, "少年")
        prompt(q, "给推自行车的人让出半步。", k, x, 130, 33, 0.58)
        if k >= 57:
            x = tag(q, 400, 269, 1, "风衣男")
            prompt(q, "站在公交站牌下，低头看表。", k, x, 269, 57, 0.58, caret=True)
    mount(im, q)
    if 10 <= k < 33:
        box = Image.new("RGBA", (662, 474))
        rr(box, 0, 0, 662, 474, 52, "#242424", "#49474a")
        for j, (i, s) in enumerate(
            [(0, "图1  少年.jpg"), (1, "图2  风衣男.png"), (3, "图3  小镇公交站.jpg")]
        ):
            y = 91 + 146 * j
            if j == 0 and k > 19:
                rr(box, 18, y - 70, 626, 140, 30, "#403457")
            mix(box, tile(i, 88), 47, y - 44)
            centered(box, 227, y, s, 43)
        layer(im, box, Xp(95), Yp(16) - 474, ease((k - 10) / 5), -45)
    if 0 <= k < 33:
        a = smooth((k - 12) / 11)
        cursor(im, Xp(108) + 330 * a, Yp(40) - 485 * a, (k - 25) / 8)
    return im


def A03(t):
    im = bg(t)
    cardrow(im, 104)
    u = smooth((t - 51) / 42)
    sec = 24 + round(21 * u)
    q = shell(sec=sec, focus="settings" if t >= 14 else "")
    centered(q, 400, 116, "少年背对镜头，头顶亮起数字 1。")
    mount(im, q)
    pop = param.copy()
    dd = ImageDraw.Draw(pop)
    dd.rectangle((161, 944, 1055, 1052), fill=pop.getpixel((180, 954)))
    dd.rectangle((1312, 948, 1484, 1050), fill=pop.getpixel((1399, 964)))
    offset = 240 + (997 - 240) * (sec - 3) / 42
    ln(pop, [(185, 999), (1031, 999)], "#39383c", 16)
    ln(pop, [(185, 999), (offset, 999)], "#9465ff", 16)
    dd.ellipse((offset - 25, 974, offset + 25, 1024), fill="white")
    centered(pop, 1328, 999, str(sec), 56)
    pop = rounded(
        pop.resize((round(1744 * S), round(1152 * S)), Image.Resampling.LANCZOS), 64
    )
    x = Xp(101)
    y = Yp(128) - pop.height - 20
    layer(im, pop, x, y, ease((t - 15) / 8), -54)
    a = smooth(t / 13)
    b = smooth((t - 24) / 24)
    cursor(
        im,
        (1100 + 245 * a) * (1 - b) + (x + offset * S) * b,
        (1100 + 345 * a) * (1 - b) + (y + 999 * S) * b,
        (t - 14) / 11 if t < 33 else (t - 51) / 10,
    )
    return im


def A04(t):
    im = bg(t)
    cardrow(im, 105)
    q = shell(sec=45)
    for j, (s, txt) in enumerate(
        [
            ("0–4 秒", "少年背对镜头，头顶亮起数字 1。"),
            ("4–7 秒", "女孩把纸杯蛋糕递给男孩。"),
            ("7–10 秒", "少年给推自行车的人让路。"),
        ]
    ):
        if t < j * 26:
            break
        y = 112 + 123 * j
        centered(q, 400, y, s, 56, P, 11)
        prompt(q, txt, t, 672, y, j * 26, 0.68, caret=j == 2)
    mount(im, q)
    return im


def A05(t):
    im = bg(t)
    q = shell(t >= 99, active=t > 149, focus="mode" if 16 <= t < 99 else "")
    if t < 99:
        centered(q, 400, 116, "输入 @ 快速引用参考素材", 56, D)
    elif t < 149:
        centered(
            q, 820, 116, "描述你想修改的内容，支持添加图片、视频、音频作为参考。", 56, D
        )
    if t >= 123:
        rr(q, 64, 64, 240, 240, 32, "#141414")
        tile1 = ImageOps.contain(raw(-1), (240, 240), Image.Resampling.LANCZOS)
        mix(
            q,
            rounded(tile1, 17),
            184 - tile1.width / 2,
            184 - tile1.height / 2,
            ease((t - 123) / 6),
        )
    if t >= 149:
        prompt(
            q, "在婴儿头顶补上发光的黄色数字 1，跟随头部移动。", t, 820, 116, 149, 1.32
        )
        prompt(
            q, "保留妈妈头顶的 4、原有光影和原声。", t, 820, 232, 170, 0.92, caret=True
        )
    mount(im, q)
    x = Xp(16)
    y = Yp(128) - round(608 * S) - 20
    if 18 <= t < 99:
        p = mode.copy()
        if 56 <= t < 68:
            control(p, 48, 224, 416, 160, 46, 120)
        if t >= 68:
            control(p, 48, 400, 416, 160, 46, 196)
        layer(
            im,
            rounded(
                p.resize((round(512 * S), round(608 * S)), Image.Resampling.LANCZOS), 52
            ),
            x,
            y,
            ease((t - 18) / 5),
            0,
        )
    if t < 147:

        def lerp(a, b, c):
            return a + (b - a) * c

        def pos(z):
            for (u, v, w), (uu, vv, ww) in zip(z, z[1:]):
                if u <= t <= uu:
                    return lerp(v, vv, smooth((t - u) / (uu - u))), lerp(
                        w, ww, smooth((t - u) / (uu - u))
                    )

        px, py = pos(
            [
                (0, 1200, 1100),
                (17, Xp(77), Yp(146)),
                (24, Xp(77), Yp(146)),
                (38, x + 248, y + 118),
                (44, x + 248, y + 118),
                (73, x + 289, y + 425),
                (98, x + 289, y + 425),
                (117, Xp(46), Yp(45)),
                (123, Xp(46), Yp(45)),
                (147, 995, 1070),
            ]
        )
        cursor(
            im,
            px,
            py,
            (t - 18) / 11 if t < 60 else ((t - 88) / 11 if t < 110 else (t - 118) / 10),
        )
    return im
