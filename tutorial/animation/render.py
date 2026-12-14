"""按编号输出 30 帧的无声配画，或只查看一帧。"""

import argparse
import subprocess
from settings import OUTPUT

FRAMES = {"A01": 205, "C03": 183, "A03": 141, "A04": 104, "A05": 215}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("code", choices=FRAMES)
    parser.add_argument(
        "--frame", type=int, help="从第 0 帧开始计算，只输出指定帧的 PNG"
    )
    args = parser.parse_args()
    n = FRAMES[args.code]
    if args.frame is not None and args.frame not in range(n):
        parser.error(f"本段帧号为 0 到 {n - 1}")
    import ui

    scene = getattr(ui, "scene1" if args.code == "A01" else args.code)
    OUTPUT.mkdir(parents=True, exist_ok=True)
    if args.frame is not None:
        output = OUTPUT / f"{args.code}-{args.frame:03d}.png"
        with output.open("xb") as stream:
            scene(args.frame).save(stream, format="PNG")
    else:
        output = OUTPUT / f"{args.code}.mp4"
        cmd = [
            "ffmpeg",
            "-loglevel",
            "error",
            "-n",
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
            str(output),
        ]
        if output.exists():
            parser.error("目标文件已存在，请选择其他输出目录。")
        with subprocess.Popen(cmd, stdin=subprocess.PIPE) as proc:
            for t in range(n):
                proc.stdin.write(scene(t).tobytes())
        if proc.returncode:
            raise SystemExit(f"编码失败，退出码 {proc.returncode}")
    print(output.name)


if __name__ == "__main__":
    main()
