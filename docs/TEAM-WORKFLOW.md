# 团队协作规范

## 1. 基本原则

- `main` 分支始终保持可运行
- 所有新功能通过分支和 Pull Request 合并
- 不提交 API Key、密码、个人数据
- 不在微信中维护代码版本
- 文档、代码、测试记录分别有明确来源

## 2. 分支命名

```text
feature/treaty-workbench
feature/press-conference
fix/day4-no-npc
docs/historical-notes
art/character-portraits
test/full-flow-smoke
```

## 3. 日常工作流

```bash
git checkout main
git pull origin main
git checkout -b feature/your-feature

# 修改文件

git status
git diff
git add .
git commit -m "feat: add your feature"
git push -u origin feature/your-feature
```

然后在 GitHub 创建 Pull Request。

合并后：

```bash
git checkout main
git pull origin main
git branch -d feature/your-feature
```

## 4. Pull Request 要求

每个 PR 至少包含：

- 改了什么
- 为什么改
- 如何测试
- 截图或录屏
- 已知问题

建议使用仓库中的 PR 模板。

## 5. 代码所有权建议

当前主要文件：

- `index.html`：页面结构与界面
- `styles.css`：视觉样式
- `game.js`：状态、角色、对话、规则、结局

为避免冲突：

- 同一时间尽量只有一个主要修改者编辑 `game.js`
- UI 与数据内容尽量由不同人负责
- 新增大段内容前先拆分文件

建议下一阶段拆分为：

```text
src/
├─ data/npcs.js
├─ systems/negotiation.js
├─ systems/promises.js
├─ systems/endings.js
├─ ui/map.js
├─ ui/dialogue.js
└─ main.js
```

## 6. 提交信息

```text
feat: 新功能
fix: 修复问题
docs: 文档
art: 美术资源
test: 测试
refactor: 重构
chore: 工程配置
```

示例：

```text
feat: add treaty clause workbench
fix: keep playable NPCs available on day 4
docs: add historical research checklist
```

## 7. Issue 标签建议

- `type: feature`
- `type: bug`
- `area: ui`
- `area: mechanics`
- `area: historical-content`
- `area: ai`
- `priority: high`
- `priority: low`
- `needs: playtest`

## 8. 合并前检查

- [ ] 页面可运行
- [ ] 新功能有测试步骤
- [ ] 没有提交 `.env` 或密钥
- [ ] 没有无意修改无关文件
- [ ] 文档与实现一致
- [ ] 截图或录屏已附加

## 9. 大文件

- 图片、音频优先压缩
- 大量二进制资源使用 Git LFS
- 原始素材可放团队云盘
- Git 中只保留游戏实际需要的资源

## 10. 发布

建议使用版本标签：

```text
v0.1.0   first playable MVP
v0.2.0   treaty workbench prototype
v0.3.0   competition build
```

每个版本保留：

- 可玩链接或构建包
- 测试报告
- 已知问题列表
- 演示视频
