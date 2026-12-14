"""检查教程六剪的素材。只有指定 --output 时，才生成独立的本机清单。"""

import argparse
from collections import Counter
import json
from pathlib import Path, PurePosixPath
import sys

HERE = Path(__file__).resolve().parent
REPOSITORY = HERE.parent.parent


def locate(root, name):
    part = PurePosixPath(name)
    if (not part.parts or part.parts[0] not in {"work", "outputs", "film-source"}
            or ".." in part.parts or str(part) != name or "\\" in name or ":" in name):
        raise ValueError(f"不支持的素材路径 {name!r}")
    target = root.joinpath(*part.parts).resolve()
    if root not in target.parents:
        raise ValueError(f"素材指向项目目录之外 {name!r}")
    return target


def check(plan, media, root):
    references = [(plan, "cover")]
    references.extend((segment, "path") for segment in plan["segments"]
                      if segment["kind"] != "text")
    counts = Counter(item[key] for item, key in references)
    if len(media) != len(counts) or counts != {r["path"]: r["uses"] for r in media}:
        raise ValueError("素材表与剪辑清单不一致。请核对两个文件是否来自同一版本。")

    local = {}
    for name in sorted(counts):
        path = locate(root, name)
        if not path.is_file():
            print(f"缺少文件  {name}", file=sys.stderr)
            continue
        with path.open("rb") as stream:
            start = stream.read(128)
        if not start or start.startswith(b"version https://git-lfs.github.com/spec/v1"):
            print(f"尚无实际素材  {name}", file=sys.stderr)
            continue
        local[name] = path
    print(f"已找到 {len(local)}/{len(counts)} 个文件，含封面。")
    if len(local) != len(counts):
        return False
    for item, key in references:
        item[key] = str(local[item[key]])
    return True


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=REPOSITORY, help="解包后的素材根目录")
    parser.add_argument("--output", type=Path, help="在仓库外生成本机剪辑清单，文件须不存在")
    args = parser.parse_args()
    try:
        plan = json.loads((HERE / "plan.json").read_text(encoding="utf-8"))
        media = json.loads((HERE / "media.json").read_text(encoding="utf-8"))
        if not check(plan, media, args.root.resolve(strict=True)):
            return 1
        if args.output:
            destination = args.output.absolute()
            if REPOSITORY in destination.resolve().parents:
                raise ValueError("本机清单包含绝对路径，请把输出文件放在仓库外。")
            with destination.open("x", encoding="utf-8") as file:
                json.dump(plan, file, ensure_ascii=False, indent=2)
                file.write("\n")
            print("已生成本机剪辑清单。")
        return 0
    except (OSError, ValueError, RuntimeError, KeyError, TypeError) as error:
        print(f"检查未完成。{error}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
