"""用打包后的动作片段重建六剪独立音效轨，不读取口播。"""

import json
import os
from pathlib import Path
import subprocess
import wave
import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = Path(os.environ.get("HAPPYWAN_MEDIA", HERE.parents[1])).expanduser().resolve()
OUT = Path(os.environ.get("HAPPYWAN_BUILD", "HappyWan-build")).expanduser().resolve()


def read(name):
    p = (ROOT / name).resolve()
    if ROOT not in p.parents:
        raise ValueError("音频路径必须位于素材目录内")
    data = subprocess.check_output(
        [
            "ffmpeg",
            "-v",
            "error",
            "-nostdin",
            "-i",
            str(p),
            "-vn",
            "-ac",
            "2",
            "-ar",
            "48000",
            "-f",
            "f32le",
            "-",
        ]
    )
    return np.frombuffer(data, "<f4").reshape(-1, 2)


def main():
    plan = json.loads((HERE.parent / "timeline/plan.json").read_text(encoding="utf-8"))
    fps = plan["canvas"]["fps"]
    samples = 48000 // fps
    n = round(max(row["end"] for row in plan["chapters"]) * fps) * samples
    track = np.zeros((n, 2))
    count = 0
    for row in plan["segments"]:
        if row["kind"] != "audio" or "口播" in row["track"]:
            continue
        a, b = [round(row[k] * fps) * samples for k in ("start", "end")]
        source = read(row["path"])
        z = source[: b - a]
        track[a : a + len(z)] += z * row["volume"]
        count += 1
    OUT.mkdir(parents=True, exist_ok=True)
    with (OUT / "音效.wav").open("xb") as file:
        with wave.open(file, "wb") as w:
            w.setparams((2, 2, 48000, 0, "NONE", "NONE"))
            w.writeframes(
                (np.clip(track, -0.999, 0.999) * 32767).round().astype("<i2").tobytes()
            )
    print(f"已合成 {count} 处音效，共 {n / 48000:.3f} 秒。")


if __name__ == "__main__":
    main()
