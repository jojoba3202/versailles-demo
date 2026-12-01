# 《签字之前：凡尔赛 1919》音乐与音效素材策划案 V1.0

- 状态：推荐定稿候选，待试听、裁切与团队验收
- 素材来源核查：2026-12-01
- 配套文档：开场主界面策划案、结束界面策划案、`ANIMATION-DESIGN.md`
- 范围：选曲、音效、播放规则、授权与验收；不改变游戏机制，不包含实装代码。

## 1. 声音设计定位

欧洲古典室内乐与克制的电影叙事配乐，结合纸张、钢笔、封印、木质按钮及书封的拟真声音。开场庄重，谈判沉静，结尾有希望、隐忧或沉重感。避免现代电子节拍、欢呼和胜利号角。免费现成曲目不是真正的同一主题变奏；V1 采用统一作者与相近配器，后续如需同主题变奏再另行制作。

## 2. 素材库与授权原则

| 来源 | 用途 | 准入标准 |
|---|---|---|
| [Incompetech](https://incompetech.com/music/royalty-free/) | 首选音乐 | 曲目页面明确 CC BY 4.0，保留署名 |
| [Freesound](https://freesound.org/) | 首选拟真音效 | 单项 CC0，下载通常需登录免费账户 |
| [Kenney Interface Sounds](https://kenney.nl/assets/interface-sounds) | 备用界面音效 | CC0 |
| [Musopen](https://musopen.org/) | 备用历史古典录音 | 单独核实作曲与录音授权，参见 [FAQ](https://musopen.org/faq/) |
| [OpenGameArt](https://opengameart.org/) | 备用游戏音频 | 单项 CC0 或 CC BY 4.0 |
| [Mixkit](https://mixkit.co/free-sound-effects/) | 备用纸张音效 | 自有许可，核实原文件公开分发条件前不入公开仓库 |

优先 [CC0](https://creativecommons.org/publicdomain/zero/1.0/) 和 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，后者允许商业使用、修改与再分发，但须署名、标注许可及修改。避免 NC、ND、授权不明和仅允许嵌入而不允许原始文件分发的素材。音乐作品与录音的版权分别核查。项目代码许可证不得覆盖第三方音频原有许可。

## 3. 背景音乐清单（5 首）

所有曲目作者均为 Kevin MacLeod，来源 Incompetech，页面标示 CC BY 4.0。以下名称和时长为来源页面信息，使用场景为本项目设计建议，尚未实听确认。

| ID | 曲目及来源 | 时长约 | 场景与理由 | 本地目标文件 |
|---|---|---|---|---|
| B01 | [Feather Waltz](https://incompetech.com/music/royalty-free/index.html?Search=Search&isrc=USUAN1100658) | 1:30 | 主菜单、返回封面；舒缓钢琴华尔兹 | bgm_menu.mp3 |
| B02 | [Meditation Impromptu 01](https://incompetech.com/music/royalty-free/index.html?Search=Search&isrc=USUAN1100163) | 3:32 | 五日会期、档案阅读的备用曲；安静钢琴 | bgm_conference.mp3 |
| B03 | [At Rest](https://incompetech.com/music/royalty-free/index.html?Search=Search&isrc=USUAN1100748) | 3:27 | 希望类结局；钢琴、弦乐与人声，试听时确认无干扰 | bgm_ending_hope.mp3 |
| B04 | [Trio for Piano, Cello, and Clarinet](https://incompetech.com/music/royalty-free/index.html?Search=Search&isrc=USUAN1100033) | 2:39 | 隐忧类结局、历史档案馆；沉思感室内乐 | bgm_ending_uneasy.mp3 |
| B05 | [Sad Trio](https://incompetech.com/music/royalty-free/index.html?Search=Search&isrc=USUAN1100089) | 4:11 | 沉重类结局；钢琴、大提琴、英国管 | bgm_ending_somber.mp3 |

P1 可选危机音乐：[Long Note Three](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100424)，约 3:12，CC BY 4.0，弦乐与合成音，仅在泄密或外交破裂危机短暂低音量使用；如恐怖感过强则弃用。V1 不必加入第六首。

## 4. 七种结局映射

| 结局 | 副标题 | 音乐 ID |
|---|---|---|
| 脆弱的和平 | 一线窗口 | B03 |
| 严厉的和平 | 二十年的休战 | B04 |
| 妥协的休战 | 没有掌声的签字 | B04 |
| 秘密外交的代价 | 走廊的回声 | B05 |
| 被孤立的胜利 | 胜利者的孤独 | B05 |
| 悬而未决的条约 | 等待下一次危机 | B04 |
| 会议破裂 | 无人签字 | B05 |

结局 CG 与结案档案保持同一曲目的播放进度，不重启。历史档案馆默认 B04；回顾已解锁结局时切换对应曲目，返回馆内恢复 B04。主菜单与设置、制作名单共享 B01。

## 5. 音效素材清单（9 项逻辑事件，7 个源文件）

下表源文件为 Freesound 页面所示 CC0 素材。目标时长是拟剪辑规格，不是源文件实际长度；需试听后截取并标注处理记录。

| ID | 事件 | 素材名／作者／原始链接 | 目标时长 | 文件名 |
|---|---|---|---|---|
| S01 | 按钮悬浮 | [Wooden Click / BenjaminNelan](https://freesound.org/people/BenjaminNelan/sounds/321083/) | 0.086s，轻声复用 | ui_hover.wav |
| S02 | 确认点击 | [Wooden Click / BenjaminNelan](https://freesound.org/people/BenjaminNelan/sounds/321083/) | 0.086s，较强 | ui_confirm.wav |
| S03 | 开场翻书 | [Page turned / Beussa](https://freesound.org/people/Beussa/sounds/749880/) | 0.68–0.85s | book_open.wav |
| S04 | 钢笔书写 | [Pen writing / giddster](https://freesound.org/people/giddster/sounds/360529/) | 0.9s | pen_write.wav |
| S05 | 盖印 | [Wax seal / Cerise_Virtuelle](https://freesound.org/people/Cerise_Virtuelle/sounds/759526/) | 0.5–0.8s | seal_stamp.wav |
| S06 | 钢笔放下 | [pen drop on desk.wav / DrDufus](https://freesound.org/people/DrDufus/sounds/550868/) | 0.3–0.6s | pen_down.wav |
| S07 | 文书收拢 | [Paper Rustle / BenjaminNelan](https://freesound.org/people/BenjaminNelan/sounds/353125/) | 0.8s | paper_collect.wav |
| S08 | 档案页签切换 | [Page turned / Beussa](https://freesound.org/people/Beussa/sounds/749880/) | 0.2–0.45s | archive_tab.wav |
| S09 | 合书 | [Spinning Book Closes.wav / sirTmoney](https://freesound.org/people/sirTmoney/sounds/640436/) | 0.7–1.1s | book_close.wav |

S01/S02 可共享同一音频，由音量区分；S03/S08 可复用原始翻页声。无需额外制作现代提示音。所有音效可剪裁、淡出与适度 EQ；不要为匹配时长进行过度加速。S05 源素材模拟蜡封，可剪辑出盖印触点；结案封存印与条约签署不是同一法律行为。

## 6. 动画与音频时间轴

以下时间相对每段动画开始，允许 ±100ms 的拟音调校，接触声优先对齐视觉触点。

| 动画 | 时间 | 音频动作 |
|---|---|---|
| A00 主菜单 | 首次有效用户手势后 | B01 淡入 0.8s；悬浮 S01（解锁后才播放），点击 S02 |
| A01 翻开历史（1.2s） | 0s / 0.15s / 1.0s | S02；S03 与封面移动同步；B01 向 B02 交叉淡化，约 1s |
| A02-S 最后的落笔（2.5s） | 0s / 0.3s / 1.2s / 2.0s | 会期音乐降音；S04；S05 与盖印接触同步；对应结局音乐渐入 |
| A02-U 未完成的落笔（2.5s） | 0s / 0.3s / 1.2s / 2.0s | 会期音乐降音；S06；S07；对应结局音乐渐入。不播放签字或成功盖印声 |
| A03 历史的回响（0.7s） | 全段 | 延续结局音乐，不为文字每次淡入另加提示音 |
| A04 展开结案档案（0.45s） | 0s | S08，结局音乐不中断 |
| 档案页签与档案馆 | 切换时 | S08 或 S02，未解锁档案不触发播放 |
| A05 合上历史（1.4s） | 0s / 0.3s / 1.0s | S05 仅用于明确的档案封存画面；S09（合拢声对齐书封）；B01 渐入 |

确认按钮与动画触发不得重复播放 S02。跳过过场时停止未完成音效及未触发的定时事件，直接进入正确目标场景与音乐。减少动态效果时缩短过场，声音仍尊重静音与用户手势；不强制完整播放原时长。

## 7. 播放与混音规格

- 默认全局音量 80%，音乐 40%，音效 65%，悬浮音相对普通音效再减至约 25%；这些是初始调试值，需按听感统一响度。
- 音乐与音效独立控制，新增总静音及设置持久化；暂停页面时建议暂停或淡出音乐，恢复时不叠加。
- 一次只保留一个主音乐场景；交叉淡化期间允许两个音轨短暂并行。普通切换淡入淡出 0.8–1.2s；结案音效期间可暂时降低音乐约 6dB。
- 菜单、会期及档案馆采用循环或平滑衔接；结局音乐完整播放后低音量循环，确保阅读不受时间限制。循环点须实听调整，不直接假定原曲无缝。
- 浏览器默认禁止未经交互的有声自动播放：首次点击、触摸或键盘确认后解锁音频；拒绝播放时界面继续可用，提供音频开启入口。未解锁前 hover 仅视觉反馈。
- 悬浮节流建议 150ms；禁用按钮不发确认声；键盘确认使用相同事件。资源失败时无声降级，不阻塞游戏状态变化。
- 音乐交付 MP3 44.1kHz、128kbps 左右（可选 OGG）；短音效 WAV 44.1/48kHz 16-bit，优先单声道，必要时立体声。源音频保留在团队素材目录；发布版只放剪辑成品。初始发布预算约 20MB，实际体积以转码后为准。

## 8. GitHub 目录与授权记录（建议）

```text
assets/audio/
  bgm/                  # B01–B05
  sfx/                  # S01–S09，允许物理文件复用
  CREDITS.md             # 每项来源、作者、许可、编辑说明
  manifest.json          # ID、路径、类别、循环点、增益、来源
 docs/
  AUDIO-DESIGN.md
```

不要运行时热链第三方试听地址；从原作者页面合法下载本地资源后再提交。`CREDITS.md` 与游戏「制作名单」均展示署名。CC BY 4.0 音乐示例（实际编辑情况须准确填写）：

```text
"Feather Waltz" — Kevin MacLeod (incompetech.com)
Source: https://incompetech.com/music/royalty-free/index.html?Search=Search&isrc=USUAN1100658
License: CC BY 4.0 — https://creativecommons.org/licenses/by/4.0/
Changes: [填写实际裁切、淡入淡出、转码情况；未修改则注明]
```

其他音乐逐项同格式署名。CC0 音效虽通常不要求署名，也建议保存上表作者、链接及 CC0 许可。保留下载日期及原页面许可截图或记录。第三方音频与代码许可证分别标注。

## 9. 开发顺序与验收

P0：试听并批准五首音乐和七个音效源；裁切并归一化；建立来源清单；实现音乐/音效设置、浏览器解锁、动画同步与正确结局映射。

P1：危机短配乐、循环点优化、音量压低与混音细调；必要时再考虑同主题变奏。

- [ ] 每个正式音频文件具有明确许可、来源及署名记录。
- [ ] 主菜单首次交互后可播放；静音时始终无声。
- [ ] 七个结局均正确映射，档案阅读期间不重新开始音乐。
- [ ] 签署与未签署过场音效分支正确。
- [ ] 翻书、钢笔、盖印、合书声音与动作对齐；无重复点击音。
- [ ] 跳过、刷新、回读、切页、返回及开启新会期无残留音轨或重复结算。
- [ ] Chrome、Edge、Safari、Firefox 与手机至少验证音频解锁、静音和资源异常降级。
- [ ] 无外站热链依赖，发布体积符合预算。

## 10. 当前交付边界

本文件依据可检索的素材来源与授权说明制定，并非实际音频包。尚未逐个试听、下载、剪辑或进行浏览器实测；部分 Incompetech 页面依赖 JavaScript，下载及许可须在团队实际取得文件时再次确认。未修改项目源码、未提交 GitHub。所有文件名、音量、循环策略与优先级是建议规范，技术接入需结合最新项目代码确认。
