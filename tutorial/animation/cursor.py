from PIL import Image, ImageDraw
from settings import REF
from functools import lru_cache

src = Image.open(REF / "mac.png").convert("RGBA")


@lru_cache(32)
def image_at(w):
    return src.resize((w, w), Image.Resampling.LANCZOS)


def cursor(im, x, y, pulse=0):
    x, y = round(x), round(y)
    w = 151
    if 0 < pulse < 1:
        w = round(151 - 15 * max(0, 1 - abs(pulse - 0.24) / 0.24))
        # click only, no rectangle travelling with pointer
        r = round(18 + 59 * (1 - (1 - pulse) ** 2))
        ring = Image.new("RGBA", (180, 180))
        ImageDraw.Draw(ring).ellipse(
            (90 - r, 90 - r, 90 + r, 90 + r),
            outline=(196, 160, 255, round(222 * (1 - pulse))),
            width=6,
        )
        im.paste(ring, (x - 90, y - 90), ring)
    pic = image_at(w)
    im.paste(pic, (x - round(w * 80 / 256), y - round(w * 38 / 256)), pic)
