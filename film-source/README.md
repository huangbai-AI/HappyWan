# 《友善小镇》分镜、提示词与剪辑

解压主分支后直接打开 [index.html](index.html)。顶部可以切换[第十三版静态分镜片](static13.html)、[逐镜审阅](v13.html)和[视频提示词与素材](prompts.html)。从成片跳到提示词时，页面会定位到当前镜头。批注只保存在本机浏览器。

在 [prompts.html](prompts.html) 中可查看 19 条生成原片及共用参考图与人声。点击顶部的“素材图”可查看角色、场景与道具。137 个首拍镜头加 11 个补拍镜头，共 148 镜。每镜都有静帧和视频切片，“按画面”依实际画面划分，“按时间”依提示词标注划分。部分切片内容相同，会引用同一文件。也可直接翻看[逐镜文字](docs/video_prompts/逐镜文字/)。

另有[生图记录](generation.html)，保留第十三版分镜所用的 33 组图片和相关提示词。

## 先选版本

- **第十三版 · 生图**，按[最新分镜](docs/happywan_v13/board.json)的 145 个镜号，查看每个画面来自哪一组图、哪一格，以及共用的提示词和参考图。33 组图包含沿用的旧图。多个镜号可能共用同一张图，一镜也可能切换画面。在[分镜图提示词](docs/happywan_v13/分镜图提示词.json)中可以按图片路径检索。[本版新增提示词](docs/happywan_v13/生图提示词.json)还包括市长和邻居的造型。清晨、市长和邻居的三组分镜原文误带了 `undefined`，复用时请去掉这个词并补上风格描述。
- **第十一版 · 视频生成**，按原来的 137 个台本镜号及补拍段落，查看[实际使用的提示词和剪辑点](docs/happywan_v11/实投/实际生成与剪辑.md)。视频展示整段生成原片，同一段的不同镜号共享原片。查看[参考图和声音清单](docs/happywan_v13/actual11.json)与[独立字幕](review_v11/友善小镇.srt)。生成视频时使用了人物、场景、道具和分段人声，四宫格分镜只用于看图和试剪。

两版的镜号和时间不同。对照同一场戏时，先选择场次，再切换版本。

## 重建第十三版静态分镜

先在仓库根目录运行 `python3 restore.py film` 以恢复混音母带等制作素材。以下命令在本目录执行。请使用 Python 3，安装支持中文的字体，原版字幕使用苹方。其他字体会影响字形和换行。

```sh
python3 -m pip install imageio-ffmpeg
python3 build_cinema_v13s/render.py
```

脚本读取[剪辑表](build_cinema_v13s/cuts.json)、静态图片、片名和片尾、混音文件 `build_cinema_v13s/master.wav`、[字幕样式与时间](build_cinema_v13s/lines.ass)和[章节](build_cinema_v13s/chapters.txt)。它在本地合成已有素材，不会调用生成服务。

输出为 `build_cinema_v13s/film-rebuilt.mp4`，保留原影片。预期 1440 × 1080，每秒 24 帧，共 10033 帧，时长约 6 分 58 秒。重建从已混好的声音开始，沿用现有配音和配乐。另附[画面与声音时间表](build_cinema_v13s/film-timeline.json)和[独立字幕](build_cinema_v13s/lines.srt)。
