# 发布到 npm 与插件市场

这个插件以 `dsh-prompt-workbench` 为包名发布；原来的 `dsh-prompt-enhancer` 在 npm 上已被另一个同名插件占用，不能直接发布。

## 发布前检查

- [x] `package.json`：`name`、`version`、`description`、`license`、`author`、`repository`、`homepage`、`bugs`、`keywords`、`engines`。
- [x] `files` 包含宿主/客户端入口、补丁、locale、docs、assets、icon、README、LICENSE、`screenshots.json`。
- [x] MIT `LICENSE`。
- [x] `screenshots.json` 指向 `docs/preview.png`（市场要求位图，SVG 不收）。
- [x] 市场卡片图标 `assets/icon-180.png`，并在条目里用 `icon:` 指向 GitHub 托管的 raw 地址。
- [x] 提交市场目录用的 YAML：`publish/awesome-dsh-plugin/data/plugins/wanlte__dsh-prompt-workbench.yml`。
- [x] GitHub 仓库 `https://github.com/wanlte/dsh-prompt-workbench` 已创建并推送。
- [x] 仓库已添加 `dsh-plugin` topic，并填写 description 与 homepage。
- [x] npm 登录后已 `npm publish --access public`（2026-12-15 17:00 发布 `0.3.1`；`dist-tags.latest = 0.3.1`，`npm pack dsh-prompt-workbench@0.3.1` 可下载，shasum 与本地打包一致）。
- [ ] 已向 awesome-dsh-plugin 提交 PR（仓库需创建满 1 天；本仓库创建于 2026-12-14 21:10，2026-12-15 21:10 后可提交）。

## 1. 创建 GitHub 仓库并推送

在 GitHub 新建公开仓库 `wanlte/dsh-prompt-workbench`，然后在本目录执行：

```powershell
git remote add origin https://github.com/wanlte/dsh-prompt-workbench.git
git push -u origin main
```

仓库 Description 可写：`Prompt workbench inside the DeepSeek Harness composer`。
仓库 Topics 添加：`dsh-plugin`、`deepseek-harness`。

## 2. 发布 npm 包

先确认 npm 登录：

```powershell
npm login
npm whoami
```

再发布（当前版本 `0.3.1`，unscoped 包，所以 `--access public` 其实可省，写上更保险）：

```powershell
npm publish --access public
```

发布后可用 `npm view dsh-prompt-workbench version` 检查。
新版本发布后 pnpm 通常会有发布等待期（约 24 小时）；尝鲜用户可等一会儿，或参考 dsh-market 的“发布等待期”说明。

## 3. 提交 awesome-dsh-plugin 收录 PR

1. Fork `https://github.com/awesome-dsh-plugin/awesome-dsh-plugin`。
2. 把你 fork 的仓库 clone 到本地。
3. 复制本目录的 `publish/awesome-dsh-plugin/data/plugins/wanlte__dsh-prompt-workbench.yml` 到 fork 仓库的 `data/plugins/wanlte__dsh-prompt-workbench.yml`。
4. 提交 PR。不要手改 `README.md` / `README.zh.md`，合并后 CI 会自动生成。
5. 自动校验通过并合并后，插件会同步出现在 awesome-dsh-plugin、dsh-market 和 DSH 的“发现”索引。

参考：dsh-market 的《如何发布一个 DeepSeek Harness（DSH）插件并提交收录》（dshmarket.com/zh/guides/publish-a-plugin/）。
