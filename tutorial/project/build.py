"""校验六剪时间线，按需在空白位置构建一份本地工程副本。"""

import argparse
import json
import re
import shutil
import sys
import time
import uuid
from collections import Counter
from pathlib import Path, PurePosixPath

HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent
TABLES = HERE.parent / "timeline"


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def write(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("x", encoding="utf-8") as stream:
        json.dump(value, stream, ensure_ascii=False, separators=(",", ":"), allow_nan=False)


def check(ok, message):
    if not ok:
        raise ValueError(message)


def media_paths(root, media):
    result = {}
    for item in media:
        name = item["path"]
        part = PurePosixPath(name)
        check(part.parts and part.parts[0] in {"film-source", "outputs", "work"}
              and ".." not in part.parts and str(part) == name
              and ":" not in name and "\\" not in name, "素材表路径有误")
        source = root.joinpath(*part.parts).resolve()
        check(root in source.parents and source.is_file(), f"请先解压素材  {name}")
        with source.open("rb") as stream:
            header = stream.read(128)
        check(header and not header.startswith(b"version https:"), f"尚未取得媒体文件  {name}")
        result[name] = str(source)
    return result


def segments(draft):
    for track in draft["tracks"]:
        for clip in track["segments"]:
            yield track["name"], clip


def verify(draft, plan, media):
    chapters = draft["materials"]["drafts"]
    outer = list(segments(draft))
    check(len(outer) == len(chapters) == len(plan["chapters"]) == 5, "章节数量不一致")
    fps = plan["canvas"]["fps"]
    expected = Counter((s["track"], s.get("path") or s.get("text"),
                        round(s["start"] * fps), round(s["end"] * fps))
                       for s in plan["segments"])
    actual = Counter()
    paths = Counter([plan["cover"]])
    for doc in [draft] + [c["draft"] for c in chapters]:
        ids = {item["id"] for group in doc["materials"].values() for item in group}
        for _, segment in segments(doc):
            check({segment["material_id"], *segment["extra_material_refs"]} <= ids,
                  "时间线片段存在无效引用")
    for (_, clip), chapter, row in zip(outer, chapters, plan["chapters"]):
        section = chapter["draft"]
        base = clip["target_timerange"]["start"]
        check(chapter["id"] in clip["extra_material_refs"] and section["name"] == row["name"]
              and abs(base - row["start"] * 1e6) < 2
              and abs(base + section["duration"] - row["end"] * 1e6) < 2,
              "章节名称、时长或顺序不匹配")
        items = {item["id"]: item for group in section["materials"].values() for item in group}
        for name, segment in segments(section):
            item = items[segment["material_id"]]
            if item["type"] == "text":
                source = json.loads(item["content"])["text"]
            else:
                source = item["path"]
                paths[source] += 1
            start = base + segment["target_timerange"]["start"]
            end = start + segment["target_timerange"]["duration"]
            actual[name, source, round(start * fps / 1e6), round(end * fps / 1e6)] += 1
    check(actual == expected and len(plan["segments"]) == 241, "时间线和剪辑清单不一致")
    check(paths == {r["path"]: r["uses"] for r in media} and len(paths) == len(media),
          "素材表和工程引用不一致")


def new_id():
    return str(uuid.uuid4()).upper()


def localize(value, ids, files):
    if isinstance(value, list):
        return [localize(v, ids, files) for v in value]
    if isinstance(value, dict):
        obj = {k: localize(v, ids, files) for k, v in value.items()}
        if obj.get("path"):
            obj["path"] = files[obj["path"]]
        return obj
    if isinstance(value, str) and re.fullmatch(r"ref-[0-9]+", value):
        if value not in ids:
            ids[value] = new_id()
        return ids[value]
    return value


def check_destination(folder, root):
    check(not folder.exists() and folder.parent.is_dir(), "请指定现有目录下一个尚不存在的新目录")
    check(REPO not in folder.parents and root not in folder.parents, "请在仓库和素材目录外构建")
    protected = {"jianyingpro", "capcut", "com.lveditor.draft"}
    markers = ("draft_content.json", "draft_meta_info.json", "root_meta_info.json")
    for parent in (folder, *folder.parents):
        check(parent.name.casefold() not in protected
              and not any((parent / name).exists() for name in markers),
              "请勿写入剪辑软件或现有工程目录")


def build(folder, draft, plan, files):
    main = localize(draft, {}, files)
    now = time.time_ns() // 1000
    main_id = main["id"]
    project_id = new_id()
    main.update(create_time=now, update_time=now)
    folder.mkdir()
    for chapter in main["materials"]["drafts"]:
        sub = chapter["draft"]
        sub.update(create_time=now, update_time=now)
        ident = sub["id"]
        check(re.fullmatch(r"[0-9A-F-]{36}", ident), "分章编号有误")
        directory = folder / "subdraft" / ident
        data_file = directory / "draft_content.json"
        config_file = directory / "sub_draft_config.json"
        chapter.update(draft_file_path=str(data_file), draft_config_path=str(config_file),
                       draft_cover_path="")
        write(data_file, sub)
        write(config_file, {
            "id": ident, "project_id": ident, "name": sub["name"],
            "draft_json_file": data_file.name, "cover_path": "", "audio_path": "",
            "source": "timeline", "type": "video", "is_from_sub_draft": True,
            "is_from_multi_timeline": False, "rough_cut_duration": sub["duration"],
            "rough_cut_start": 0, "create_time": now // 1000000, "import_time_ms": now // 1000,
        })
    for name in ("draft_content.json", "draft_info.json", f"Timelines/{main_id}/draft_info.json"):
        write(folder / name, main)
    write(folder / "Timelines/project.json", {
        "config": {"color_space": -1, "hdr_vivid": False, "mixed_track_mode_on": False,
                   "render_index_track_mode_on": False, "use_float_render": False},
        "version": 0, "id": project_id, "main_timeline_id": main_id,
        "create_time": now, "update_time": now,
        "timelines": [{"id": main_id, "name": main["name"], "is_marked_delete": False,
                       "create_time": now, "update_time": now}],
    })
    write(folder / "timeline_layout.json", {
        "activeTimeline": main_id, "layoutOrientation": 1,
        "dockItems": [{"dockIndex": 0, "ratio": 1, "timelineIds": [main_id],
                       "timelineNames": [main["name"]]}],
    })
    cover = folder / "draft_cover.png"
    shutil.copyfile(files[plan["cover"]], cover)
    write(folder / "draft_meta_info.json", {
        "draft_id": project_id, "draft_name": folder.name, "draft_fold_path": str(folder),
        "draft_root_path": str(folder.parent), "draft_cover": cover.name,
        "draft_new_version": main["new_version"], "tm_duration": main["duration"],
        "tm_draft_create": now, "tm_draft_modified": now,
    })


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=REPO, help="解包后的素材根目录")
    parser.add_argument("--output", type=Path, help="新工程目录，省略时只做检查")
    args = parser.parse_args()
    try:
        root = args.root.resolve(strict=True)
        draft = read(HERE / "timeline.json")
        media = read(TABLES / "media.json")
        plan = read(TABLES / "plan.json")
        verify(draft, plan, media)
        files = media_paths(root, media)
        print(f"核对通过。5 章、241 个片段、{len(files)} 个文件（含封面）。")
        if args.output is not None:
            check(not args.output.is_symlink(), "输出目录不能是链接")
            folder = args.output.resolve()
            check_destination(folder, root)
            build(folder, draft, plan, files)
            print("已生成独立副本。新目录含本机路径，请勿公开。")
        return 0
    except (OSError, ValueError, KeyError, TypeError, RuntimeError) as exc:
        print(f"构建未完成。{exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
