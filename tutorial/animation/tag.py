from settings import OUTPUT, face
from PIL import Image, ImageDraw


def tag(w=216, h=32, fs=19):
    s = 6
    paper = Image.new("RGBA", (w * s, h * s))
    d = ImageDraw.Draw(paper)
    d.rounded_rectangle(
        (0, 0, w * s - 1, h * s - 1),
        radius=10 * s,
        fill=(24, 21, 34, 235),
        outline=(201, 177, 252, 205),
        width=s,
    )
    f = face("HW_CJK", fs * s, 11)
    caption = "其他 AI 视频模型生成"
    l, t, r, b = d.textbbox((0, 0), caption, font=f)
    x = (w * s - r + l + 14 * s) // 2
    d.text((x - l, (h * s - b - t) // 2), caption, font=f, fill="#f8f5ff")
    cx = x - 11 * s
    cy = h * s // 2
    rad = 3.25 * s
    d.ellipse((cx - rad, cy - rad, cx + rad, cy + rad), fill="#be9aff")
    return paper.resize((w * 3, h * 3), Image.Resampling.LANCZOS)


OUTPUT.mkdir(exist_ok=True, parents=True)
with (OUTPUT / "C02.png").open("xb") as f:
    tag().save(f, format="PNG")
