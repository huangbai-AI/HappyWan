from settings import ROOT as root, OUTPUT, face
from PIL import Image, ImageDraw, ImageFilter
import json

folder = OUTPUT / "points"
folder.mkdir(exist_ok=False, parents=True)
W, H = 1140, 300
cx = 2184
ys = (567, 840, 1113)
pts = [16.75, 17.75, 18.90, 20.4]
colors = {"on": "#FFDA82", "off": "#BEBDB7"}
labels = ["设定不穿帮", "情绪不断片", "细节能精修"]
cfg = []


def shadow(base, mask, radius, color, opacity, offset=0):
    al = mask.filter(ImageFilter.GaussianBlur(radius)).point(
        lambda n: round(n * opacity)
    )
    p = Image.new("RGBA", (W, H), color)
    p.putalpha(al)
    base.alpha_composite(p, (0, offset))


for i in range(1, 4):
    mask = Image.new("L", (W, H), 0)
    glyph = Image.open(root / f"work/pass4/type/title{i}.png").getchannel("A")
    glyph = glyph.crop(glyph.point(lambda n: 255 if n >= 35 else 0).getbbox())
    glyph = glyph.resize(
        (875, round(glyph.height * 875 / glyph.width)), Image.Resampling.LANCZOS
    )
    mask.paste(glyph, (210, (H - glyph.height) // 2))
    number = Image.new("L", (1360, 1420))
    font = face("HW_PART", 915, 5)
    ImageDraw.Draw(number).text(
        (680, 720), str(i) + ".", fill=255, font=font, anchor="mm"
    )
    number = number.crop(number.getbbox())
    number = number.resize(
        (round(149 * number.width / number.height), 149), Image.Resampling.LANCZOS
    )
    mask.paste(number, (178 - number.width, 77))
    row = dict(
        index=i,
        label=labels[i - 1],
        cx=cx,
        cy=ys[i - 1],
        x=cx - 1440,
        y=ys[i - 1] - 1080,
        scale=W / 2880,
        width=W,
        height=H,
        start=pts[0],
        end=pts[-1],
        highlight=[pts[i - 1], pts[i]],
    )
    for state, color in colors.items():
        im = Image.new("RGBA", (W, H))
        shadow(im, mask, 11, "black", 0.78, 5)
        if state == "on":
            shadow(im, mask, 14, "#F5AA37", 0.23)
        fg = Image.new("RGBA", (W, H), color)
        fg.putalpha(mask)
        im.alpha_composite(fg)
        path = folder / f"point{i}_{state}.png"
        im.save(path)
        print(i, state, mask.getbbox(), im.getbbox())
        row[state] = path.name
    cfg.append(row)
(folder / "layout.json").write_text(json.dumps(cfg, ensure_ascii=False, indent=2))
