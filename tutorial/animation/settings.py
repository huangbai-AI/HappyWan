"""用环境变量选择素材、中文字体和输出目录。"""

import os
from pathlib import Path
from PIL import ImageFont

BASE = Path.cwd()
ROOT = (
    Path(os.environ.get("HAPPYWAN_MEDIA", Path(__file__).resolve().parents[2]))
    .expanduser()
    .resolve()
)
OUTPUT = Path(os.environ.get("HAPPYWAN_BUILD", "HappyWan-build")).expanduser().resolve()
REF = ROOT / "work/pass6/ui"
WEB = ROOT / "work/pass5/web"


def face(key, size, index=0):
    path = os.environ.get(key)
    if not path:
        if key == "HW_CJK":
            raise SystemExit("请先用 HW_CJK 指定已安装的中文字体文件。")
        path = os.environ.get("HW_CJK")
        if not path:
            raise SystemExit(f"请设置 {key} 或 HW_CJK。")
    collection = Path(path).name.lower()
    if collection not in ("pingfang.ttc", "baskerville.ttc"):
        index = 0
    return ImageFont.truetype(str(BASE / Path(path).expanduser()), size, index=index)
