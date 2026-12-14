# 《友善小镇》与 HappyWan 拍摄教程

黄白 · 2026 年 12 月 14 日项目快照　|　[历史版本与制作附件](https://github.com/huangbai-AI/HappyWan/releases/tag/v2026.12.14) · [按用途下载](下载说明.md) · [图文教程](tutorial/图文教程.md)

**[下载最新版工作台和全部引用素材](https://github.com/huangbai-AI/HappyWan/archive/refs/heads/main.zip)**　完整解压后，用浏览器直接打开下面任一入口。两套审片台独立计时，批注只保存在自己的浏览器。

| 工作台 | 解压后打开 |
| --- | --- |
| 《友善小镇》动态成片、静态分镜、纯配乐 | `film-source/prompts.html`，顶部切换版本和 BGM |
| 审阅不同配乐的动态短片 | `film-source/index.html`，默认新片头，可切换原版和配乐二版 |
| 第十三版 145 镜逐镜审阅 | `film-source/v13.html` |
| 19 条生成原片、148 镜对照、提示词与输入素材 | `film-source/prompts.html` → 视频提示词与素材 |
| 33 组生图提示词和参考图 | `film-source/generation.html` |
| HappyWan 六剪、分镜表和净口播 | `tutorial/review/index.html` |

工作台所需媒体已随主分支一起提供。4K 口播分句、剪映高清导出、历史版本和重建用的音频母带另见[附件明细](下载说明.md)。

![《友善小镇》片中画面](tutorial/guide/shadow-pair.jpg)

| 想看什么 | 版本与时长 | 下载视频 | 制作记录 |
| --- | --- | --- | --- |
| 最新故事和镜头安排 | 第十三版静态分镜 · 06:58.04 | [1440 × 1080](https://github.com/huangbai-AI/HappyWan/releases/download/v2026.12.14/storyboard-v13.mp4) | [145 镜逐镜台本](film/第十三版分镜.md) |
| 已经拍成的动态短片 | 第十一版 · 06:25.58 | [新片头配乐版](https://raw.githubusercontent.com/huangbai-AI/HappyWan/main/film-source/build_cinema_v11/score3/film.mp4) · [原版](https://github.com/huangbai-AI/HappyWan/releases/download/v2026.12.14/film-v11.mp4) | [生成与剪辑记录](film-source/docs/happywan_v11/实投/实际生成与剪辑.md) |
| 后半段拍摄教程 | 第六剪 · 02:04.12 | [剪映高清导出](https://github.com/huangbai-AI/HappyWan/releases/download/v2026.12.14/tutorial-six-2k.mp4) · [轻量审片](https://github.com/huangbai-AI/HappyWan/releases/download/v2026.12.14/tutorial-six-review.mp4) | [口播与章节](tutorial/口播稿.md) |

两部分独立审阅。第十三版还在确认分镜和角色造型，动态镜头保留第十一版。六剪从“嘿嘿，别怕”开始，时间从零算起。历史附件里的二剪合片保留当时的版本，最新两段尚未合片。

## 01　《友善小镇》短片

[版本进度与待办](film/进度.md) · [第十一版剧本](film/第十一版剧本.txt) · [第十二版分镜](film/第十二版分镜.md) · [第十三版分镜](film/第十三版分镜.md)

- 从[三套选景方案](film/三套选景方案.md)到[西奥选角](film/西奥选角提示词.json)，查看人物和场景如何调整。
- [提示词与原片](film-source/README.md)收录 33 组静态分镜，以及第十一版首轮 14 段和补拍 5 段的生成记录。下载后可按场次、镜号对照原片与参考素材。
- [剪辑时间表](film-source/build_cinema_v13s/film-timeline.json)和[独立字幕](film-source/build_cinema_v13s/lines.srt)对应第十三版。原声、配乐和分镜图按目录打包，可从混音母带重建静态分镜片。

[![第十三版分镜预览](film/预览/check01.jpg)](film/预览/)

## 02　HappyWan 拍摄教程

[六剪进度](tutorial/进度.md) · [历版改动](tutorial/历史修改摘要.md) · [逐句口播](tutorial/口播稿.md) · [字幕](tutorial/口播字幕.srt) · [剪辑清单](tutorial/timeline/README.md) · [配画与声音](tutorial/制作说明.md) · [六剪工程模板](tutorial/project/README.md)

- 想跟着做，先读[图文教程](tutorial/图文教程.md)，再下载[实操包](https://github.com/huangbai-AI/HappyWan/releases/download/v2026.12.14/practice.zip)。里面有角色、场景、道具、声音和提示词。
- 想看镜头和节奏，打开[离线审片台说明](tutorial/进度.md)。可按镜头跳转、单听口播和记录本地批注。
- 想复查工程，按[下载说明](下载说明.md)恢复素材。六剪用到 43 句口播、5 个章节和 241 个时间线片段，保留全部 44 个本地分句供回看。片中的补数字对比为剪映示意。
- 工程模板可按本机素材路径生成独立副本，保留轨道、蒙版和关键帧。已验证数据重建，尚未实测剪映能否直接打开副本。画面与声音以六剪直接导出为准。

![六剪画面预览](tutorial/六剪预览.jpg)

## 归档范围

发布页收录 23 个附件，共约 5.48 GB。主分支保留工作台及其引用的素材、剧本、逐镜台本、提示词、图文教程、制作脚本和进度，附件保留成片、历史版本与制作素材。[文件清单](manifest.json)可核对路径、大小和校验值。

公开版移除了非公开合作资料、私人批注、登录和审片凭据、本机路径及缓存。相机存储卡原始长录制不在现有本地素材中。剪映的本机人像效果、第三方完整音效库和字体不随附。公开展示不代表授予肖像、声音或第三方素材的再利用许可，单独标明许可的文件沿用原许可。
