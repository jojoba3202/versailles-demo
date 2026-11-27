# GitHub Pages 部署说明

## 1. 仓库结构要求

本项目是纯静态网页，入口是根目录的 `index.html`，因此可以直接部署到 GitHub Pages。

当前文件：

```text
index.html
styles.css
game.js
.nojekyll
```

## 2. 启用 GitHub Pages

1. 打开仓库
2. 进入 `Settings`
3. 左侧选择 `Pages`
4. 在 `Build and deployment` 中：
   - Source 选择 `GitHub Actions`
5. 保存

仓库已包含 `.github/workflows/pages.yml`。推送到 `main` 后会自动部署。

## 3. 访问地址

部署完成后通常为：

```text
https://jojoba3202.github.io/versailles-demo/
```

如果页面 404，请检查：

- Pages 是否已启用
- Actions 是否成功
- 工作流是否有 `pages: write` 和 `id-token: write` 权限
- `index.html` 是否位于仓库根目录

## 4. 自定义域名

如果使用自定义域名：

1. 在仓库根目录添加 `CNAME`
2. 在 DNS 服务商处配置 CNAME
3. 在 GitHub Pages 设置中填写自定义域名
4. 等待证书签发

## 5. 本地预览

```powershell
python -m http.server 4173
```

访问：

```text
http://127.0.0.1:4173/
```

## 6. 部署前检查

- [ ] `index.html` 可直接打开
- [ ] 样式和脚本路径使用相对路径
- [ ] 没有提交 `.env` 或 API Key
- [ ] 页面自检 9/9 通过
- [ ] 最新版本已验证完整流程
