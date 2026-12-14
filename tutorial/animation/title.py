from settings import ROOT, OUTPUT, face as load_face
import os

folder = OUTPUT / "title"
folder.mkdir(exist_ok=False, parents=True)
os.chdir(folder)
from PIL import Image, ImageDraw
import subprocess as sp

for i in range(1, 4):
    y = (87, 478, 870)[i - 1]
    sp.run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-n",
            "-i",
            str(ROOT / "work/pass4/type/title-sheet.png"),
            "-vf",
            f"crop=1048:315:109:{y},format=rgba,lut=a='clip((val-36)*255/219,0,255)',scale=1536:372:flags=lanczos",
            "-frames:v",
            "1",
            f"title{i}.png",
        ],
        check=True,
    )
    p = Image.new("RGBA", (1080, 240))
    d = ImageDraw.Draw(p)
    face = load_face("HW_PART", 170, 2)
    color = "#F3CF8C"
    s = "Part " + str(i)
    x = 540 - face.getlength(s) / 2 - 12
    d.text(
        (x, 172),
        s,
        fill=color,
        font=face,
        stroke_width=1,
        stroke_fill=color,
        anchor="ls",
    )
    for side in [1, -1]:
        for k in range(205):
            xx = 540 + side * (280 + k)
            d.line(
                (xx, 118, xx, 121),
                fill=(243, 207, 140, round(220 * (1 - k / 205) ** 0.6)),
            )
        xx = 540 + side * 266
        d.polygon([(xx - 11, 120), (xx, 111), (xx + 11, 120), (xx, 129)], fill=color)
    p.save("part%d.png" % i)
    sp.run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-y",
            "-i",
            str(ROOT / f"work/pass3/edit/card{i}.png"),
            "-i",
            "part%d.png" % i,
            "-i",
            "title%d.png" % i,
            "-filter_complex",
            "[0:v]scale=3024:2268,crop=2880:2160[bg];[1:v]scale=846:-1[part];[bg][part]overlay=607:727[tmp];[tmp][2:v]overlay=262:958,scale=800:600",
            "-frames:v",
            "1",
            "plate%d.png" % i,
        ],
        check=True,
    )
