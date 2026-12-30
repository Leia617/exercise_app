# 部署到 Vercel

My Progress 是纯前端 Next.js 应用：没有服务端数据库、没有环境变量、没有第三方 API Key。所有个人数据都保存在用户浏览器的 IndexedDB 中。

## 部署前检查

```bash
npm install
npm run typecheck
npm run lint
npm run build
npm run test:e2e   # 会构建并启动生产服务，使用本机 Chrome 跑完整端到端测试
```

以上命令全部通过后再部署。

## 方式一：通过 Git 导入（推荐）

1. 在 GitHub / GitLab 新建仓库并推送本项目：

   ```bash
   git init
   git add .
   git commit -m "My Progress: dashboard, study, career, fitness, nutrition, PWA"
   git branch -M main
   git remote add origin <你的仓库地址>
   git push -u origin main
   ```

2. 打开 [vercel.com/new](https://vercel.com/new)，选择该仓库。
3. Framework Preset 会自动识别为 **Next.js**，无需改动：
   - Install Command：`npm install`
   - Build Command：`npm run build`
   - Output Directory：默认（`.next`）
   - Root Directory：仓库根目录（如果项目位于子目录，选择对应子目录）
   - Node.js Version：20.x 或 22.x 均可
4. 不需要配置任何 Environment Variables。
5. 点击 **Deploy**，等待构建完成即可得到 `https://<project>.vercel.app`。

之后每次推送到 `main` 会自动部署生产版本，其他分支 / Pull Request 会生成预览地址。

## 方式二：使用 Vercel CLI

```bash
npm install -g vercel
vercel login
vercel            # 首次会询问并关联项目，生成预览部署
vercel --prod     # 发布生产环境
```

首次执行时按提示选择当前目录、项目名与团队即可；其余使用默认配置。

## 仓库内的部署相关文件

| 文件 | 作用 |
| --- | --- |
| `vercel.json` | 为 `/sw.js` 设置 `Cache-Control: no-cache` 与 `Service-Worker-Allowed: /`；为 `/manifest.webmanifest` 设置正确 Content-Type，保证 PWA 更新及时 |
| `public/manifest.webmanifest` | Web App Manifest（名称、图标、独立窗口、主题色） |
| `public/sw.js` | Service Worker：预缓存核心页面与图标，页面网络优先 + 离线回退，带哈希的静态资源缓存优先 |
| `public/icons/*` | 192 / 512 PNG 图标、maskable 图标、Apple Touch Icon |
| `src/app/layout.tsx` | 注入 manifest、图标与 iOS `appleWebApp` 元信息 |
| `src/components/pwa-register.tsx` | 仅在生产构建中注册 Service Worker |

Vercel 自动提供 HTTPS，这是浏览器允许安装 PWA 与注册 Service Worker 的前提；无需额外配置。

## 部署后验证清单

1. 用 HTTPS 地址打开首页，确认各模块数据正常。
2. 访问 `https://<domain>/manifest.webmanifest` 与 `https://<domain>/sw.js`，均返回 200。
3. 手机 Chrome：菜单中出现「安装应用 / 添加到主屏幕」；安装后从桌面图标启动，应为独立窗口（无地址栏）。
4. iPhone Safari：分享 → 添加到主屏幕；从主屏幕启动后为独立窗口。
5. 在 `/me` 页面导出 JSON 备份，修改数据后再导入该文件，确认数据恢复且刷新后仍在。
6. 安装后在飞行模式下重新打开已访问过的页面，应能显示应用外壳与本地数据；未缓存的页面会回退到已缓存首页或离线提示。

## 关于数据的重要说明

- 数据按浏览器来源（origin）隔离。你在 `http://localhost:3000` 里的记录不会自动出现在 `https://<project>.vercel.app`。
  迁移方法：本地打开 `/me` →「导出 JSON 备份」；部署后的站点打开 `/me` →「导入并恢复」选择同一个文件。
- 每个浏览器、每台设备的数据相互独立；换设备时请用 JSON 备份迁移。
- 如果未来接入 Supabase，再将服务端环境变量配置到 Vercel，并替换 `src/lib/data/index.ts` 的仓储工厂即可；当前版本不依赖任何服务端。

## 回滚

在 Vercel 项目的 **Deployments** 页面选择上一个正常版本，点击 **Promote to Production** 即可立即回滚。
