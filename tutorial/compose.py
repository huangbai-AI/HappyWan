"""可选的历史合成流程，需另备四剪和五剪的 1920×1440、60 帧导出文件。"""

import subprocess as sp, json, os, argparse
from pathlib import Path as P

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("fourth", type=P)
parser.add_argument("fifth", type=P)
args = parser.parse_args()
here = P(__file__).resolve().parent
root = P(os.environ.get("HAPPYWAN_MEDIA", here.parent)).expanduser().resolve()
dest = P(os.environ.get("HAPPYWAN_BUILD", "HappyWan-build")).expanduser().resolve()
plan = json.loads((here / "timeline/plan.json").read_text(encoding="utf-8"))
for candidate in (args.fourth, args.fifth):
    info = json.loads(
        sp.check_output(
            [
                "ffprobe",
                "-v",
                "error",
                "-select_streams",
                "v:0",
                "-show_entries",
                "stream=width,height,r_frame_rate",
                "-of",
                "json",
                str(candidate.resolve(strict=True)),
            ]
        )
    )["streams"][0]
    if (info["width"], info["height"], info["r_frame_rate"]) != (1920, 1440, "60/1"):
        parser.error("输入画面应为 1920×1440，每秒 60 帧。")
dest.mkdir(exist_ok=True, parents=True)
cmd = [
    "ffmpeg",
    "-nostdin",
    "-v",
    "error",
    "-i",
    str(args.fifth.resolve()),
    "-ss",
    "32.533333",
    "-t",
    "6.05",
    "-i",
    str(args.fourth.resolve()),
    "-i",
    str(root / "work/pass6/tag/C02.png"),
]
f = [
    "[0:v]settb=1/60,setpts=N,format=yuv420p[orig]",
    "[1:v]crop=1920:1344:0:96,settb=1/60,setpts=N+1952[v4]",
    "[orig][v4]overlay=0:96:enable='between(n,1952,2314)':eof_action=pass[full]",
    "[2:v]scale=432:64:flags=lanczos,format=yuva420p,split=3[t0][t1][t2]",
]
prev = "full"
for j, s in enumerate([r for r in plan["segments"] if r["track"] == "对照标签"]):
    a = round(s["start"] * 60)
    b = round(s["end"] * 60) - 1 + (j == 2)
    x = round(960 + 2 * s["x"] / 3 - 216)
    y = round(720 + 2 * s["y"] / 3 - 32)
    f.append(f"[{prev}][t{j}]overlay={x}:{y}:enable='between(n,{a},{b})'[c{j}]")
    prev = "c" + str(j)
# All animated replacement windows stay strictly clear of native subtitles and the presenter circle.
for j, (code, n, a, b, x, y, w, h) in enumerate(
    [
        ("A01", 2315, 2421, 2723, 1490, 344, 420, 250),
        ("C03", 2828, 3020, 3094, 304, 240, 664, 612),
        ("A03", 3942, 3942, 4223, 348, 212, 1084, 926),
        ("A05", 6227, 6228, 6524, 94, 416, 980, 692),
    ]
):
    cmd.extend(
        [
            "-i",
            str(
                root
                / next(
                    r["path"]
                    for r in plan["segments"]
                    if r["track"] == "配画" and P(r["path"]).stem == code
                )
            ),
        ]
    )
    f.append(
        f"[{3 + j}:v]crop={w * 3 // 2}:{h * 3 // 2}:{x * 3 // 2}:{y * 3 // 2}:exact=1,scale={w}:{h}:flags=lanczos,format=yuv420p,fps=60,settb=1/60,setpts=N+{n}[patch{j}]"
    )
    f.append(
        f"[{prev}][patch{j}]overlay={x}:{y}:enable='between(n,{a},{b})':eof_action=pass[p{j}]"
    )
    prev = "p" + str(j)
cmd += [
    "-i",
    str(root / "work/pass6/sound/final.wav"),
    "-filter_complex_threads",
    "4",
    "-filter_complex",
    ";".join(f),
    "-map",
    "[" + prev + "]",
    "-map",
    "7:a",
    "-c:v",
    "libx264",
    "-crf",
    "15",
    "-colorspace",
    "bt709",
    "-color_primaries",
    "bt709",
    "-color_trc",
    "bt709",
    "-pix_fmt",
    "yuv420p",
    "-c:a",
    "aac",
    "-b:a",
    "320k",
    "-movflags",
    "+faststart",
    "-n",
    str(dest / "六剪合成.mp4"),
]
sp.run(cmd, check=True)
