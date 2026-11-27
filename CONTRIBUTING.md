# 贡献指南

## 开始之前

1. 阅读 `README.md`
2. 阅读 `docs/GDD.md`
3. 查看当前 Issue 与 Pull Request
4. 从最新的 `main` 创建功能分支

```bash
git checkout main
git pull origin main
git checkout -b feature/your-feature
```

## 开发要求

- 保持静态网页可直接运行
- 不引入无法说明来源的第三方资源
- 不提交 API Key、`.env`、个人数据
- 修改玩法时同步更新 `docs/GDD.md`
- 修改历史内容时同步更新 `docs/HISTORICAL-NOTES.md`
- 新增角色时同步更新 `docs/CHARACTERS.md`

## 提交前测试

- 打开页面
- 点击「页面自检」
- 检查开始游戏、角色会谈、结束一天、进入下一日、最终结局
- 记录测试结果

## Pull Request

- 一个 PR 尽量只做一件事
- 写清楚改了什么、为什么改、怎么测试
- 附截图或录屏
- 等待至少一人 Review 后合并

## 问题反馈

请使用仓库中的 Issue 模板，附上：

- 复现步骤
- 浏览器与系统
- 页面版本
- 截图或录屏
