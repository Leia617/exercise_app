# My Progress

移动端优先的个人成长看板，帮助你在教资备考、求职、健身增肌与日常作息之间长期、稳定地前进，同时保留充足的自由时间。

不是效率最大化的任务管理器：不催促、不惩罚、不把一天塞满。

## 当前进度

### 第一阶段 · 首页与基础数据（已完成）

- 移动端优先的今日 Dashboard，桌面端自适应双栏布局
- 固定底部导航：今日 / 备考 / 求职 / 健身 / 我的
- 今日三大目标、每日任务自动生成、标准日 / 轻量日 / 休息日
- 任务完整操作：完成、跳过（不计入分母）、恢复、编辑、删除确认、移到明天（可撤销，不自动堆积）
- 今日时间轴、体重入口、每日小结自动保存、IndexedDB 持久化

### 第二阶段 · 教资备考与求职 CRM（已完成）

- **教资备考 `/study`**：12 周备考日历、阶段目标、每日学习任务、考试日期、章节进度、真题 / 主观题 / 模拟记录、错题本
- **求职 CRM `/career`**：岗位库、八段投递状态、Kanban 看板（桌面拖拽，手机端按钮 / 编辑）、列表视图、筛选搜索、本周投递统计、截止提醒、四类简历版本管理
- 两个模块的每日任务与首页共享同一条 `DayRecord`

### 第三阶段 · 健身增肌、饮食与体重（已完成）

**训练计划 `/fitness` → 训练计划**

- **12 周训练日历**：第 1–2 周全身基础（每周 3 次）、第 3–6 周上下肢分化（每周 4 次）、第 7–12 周稳步进阶（每周 4 次）；周日休息
- **上肢 / 下肢 / 全身 / 恢复日 / 休息日**：力量训练日为暖陶色 + 哑铃图标，恢复日为鼠尾草绿 + 叶子图标，休息日为中性灰 + 月亮图标；日历、日卡片和详情头部使用一致的视觉区分
- **训练日和恢复日不同记录方式**：训练日记录每个动作每一组的次数（平板支撑为秒数）和重量；恢复日使用轻松步行 / 拉伸清单；休息日不安排打卡
- **每组记录**：支持填写实际次数与重量、逐组勾选完成、加一组、删一组；动作和整次训练完成状态自动计算；空值校验
- **全部计划可修改**：任选一天打开「编辑计划」，可以修改当天类型（力量 / 恢复 / 休息）、名称、训练重点（全身 / 上肢 / 下肢）、动作列表、目标组数（1–8）和目标次数；恢复日可编辑恢复活动；支持恢复默认计划
- **与首页同步**：修改标准日的训练计划会同步更新首页自动生成的健身任务；完成 / 重新打开当天训练也会同步首页任务的完成状态；自定义任务不受影响
- **默认不安排大重量**：初始计划为 2–4 组、8–15 次（平板支撑 20–45 秒），强调动作质量优先

**动作库 → 动作库**

- **13 个零基础动作**：哑铃地板卧推、单臂哑铃划船、哑铃肩推、哑铃弯举、哑铃臂屈伸、徒手深蹲、高脚杯深蹲、哑铃罗马尼亚硬拉、臀桥、反向弓步、Bird Dog、Dead Bug、平板支撑
- 每个动作包含：名称、部位分类（上肢 / 下肢 / 核心）、主要肌群、器械、起始 / 发力双姿势示意插图、动作步骤、常见错误、新手起步组数次数
- 训练卡片中同样展示插图，并可展开「动作步骤与常见错误」；动作库支持按部位筛选，提供动作缩略预览

**饮食记录 → 饮食记录**

- **每日饮食记录**：按早餐 / 午餐 / 下午加餐 / 晚餐 / 睡前加餐记录，可切换或补记过去日期
- **份量控制**：0.5 / 1 / 1.5 / 2 份快捷选择 + 自定义份量（0.5–10 份，适合小份量、高能量密度食物）
- **热量与蛋白质统计**：当日热量进度、蛋白质进度，以及脂肪、碳水（按总热量推导的参考值）统计；文案温和不施压
- **可调目标**：默认热量 2100 kcal、蛋白质 90–100 g、脂肪 60–75 g（试行参考值，不是医疗处方），支持在界面中调整
- **食物库**：内置 16 种常见食物（覆盖初始食谱：牛奶、燕麦、香蕉、花生酱、米饭、鸡肉 / 牛肉、鸡蛋、蔬菜、酸奶、坚果、鱼肉、豆腐、吐司等），支持新增、编辑、删除、收藏为常用
- **历史快照**：饮食记录保存当时的每份营养数据，修改或删除食物不会改变历史记录

**体重趋势 → 体重趋势**

- **每周体重趋势图**：使用 Recharts 绘制周一至周日的真实平均体重折线，并标出目标区间 54–55 kg；没有记录的周不会生成数据点
- **体重记录管理**：可记录今天或补记过去某一天、修改、删除（二次确认）；同一天重复记录会更新原记录
- **首页共享**：与首页体重入口使用同一个 `weights` store
- 体重仅为真实数字记录，不做夸张预测，不生成虚构数据

### 第四阶段 · 质量检查与部署准备（已完成）

- **`/me` 设置与数据页**：JSON 备份导出 / 导入恢复 UI、PWA 安装入口与说明、当前基础资料概览、本地数据计数
- **JSON 导入导出**：导出包含全部数据（含资料、任务、学习、求职、训练、饮食、体重、营养目标）；导入前先校验并二次确认，取消或非法文件不会改动现有数据；兼容 v1 / v2 旧版备份自动升级
- **PWA**：Web App Manifest、192 / 512 / maskable PNG 图标、Apple Touch Icon、Service Worker（核心页面预缓存、静态资源缓存优先、离线回退）、生产环境自动注册；`/me` 支持安装按钮或 iOS / 浏览器安装指引
- **离线能力**：已访问页面和静态资源在断网时可从缓存打开，数据仍来自本机 IndexedDB
- **全量质量检查**：移动端 320 / 360 / 390 与桌面 1440 布局、底部导航、全部表单、刷新持久化、任务完成状态、体重图表随真实数据变化、导入导出、PWA 可安装性、TypeScript / ESLint / 构建
- **Vercel 部署准备**：`vercel.json` 缓存与 Service Worker 响应头、`DEPLOYMENT.md` 部署与迁移说明

## 技术栈

- Next.js 15（App Router）+ React 19 + TypeScript
- Tailwind CSS v4（固定在 4.1.14，兼容当前 Node 20.18 环境）
- shadcn/ui 组件（Radix UI 原语，源码在 `src/components/ui`）
- Recharts（每周体重趋势图）
- IndexedDB（`idb`）
- Playwright（使用本机 Chrome）用于端到端与移动端验证

## 本地运行

```bash
npm install
npm run dev
```

打开终端提示的本地地址。建议在浏览器开发者工具中切换到 390 × 844 的手机视口体验。

```bash
npm run typecheck   # TypeScript 检查
npm run lint        # ESLint
npm run build       # 生产构建
npm run test:e2e    # Playwright 端到端测试：会先构建并在 3100 端口启动生产服务
```

> `npm run test:e2e` 使用生产构建以验证 Service Worker 与 PWA，运行前请确保 3100 端口空闲，并已安装 Google Chrome。PWA 测试只在移动端项目执行；看板拖拽测试只在桌面端项目执行。

Vercel 部署步骤、部署后验证清单与数据迁移说明见 [`DEPLOYMENT.md`](./DEPLOYMENT.md)。

## 数据与持久化

IndexedDB 数据库：`my-progress`，当前版本 `3`。v1 / v2 数据库会自动原地升级，已有记录保留；导出 / 导入兼容 v1、v2 备份并自动补齐新数据结构。

| Store | Key | 内容 |
| --- | --- | --- |
| `meta` | `"profile"`、`"nutrition_targets"` 等 | 用户资料、固定作息、营养目标、初始化标记 |
| `days` | `date`（`YYYY-MM-DD`） | 当天节奏、首页 / 教资 / 求职共享任务、今日小结 |
| `weights` | `date` | 每日体重（长期保存，同一天覆盖更新） |
| `studyChapters` / `examRecords` / `mistakes` | `id` | 教资章节、练习记录、错题本 |
| `jobs` / `resumeVersions` | `id` | 求职岗位、简历版本 |
| `workoutPlans` | `date` | 用户自定义的训练计划覆盖（未修改的日期使用 12 周默认计划） |
| `workoutLogs` | `date` | 每日训练 / 恢复记录（每组次数、重量、完成状态、恢复清单） |
| `foods` | `id` | 食物库（名称、一人份、热量、蛋白质、脂肪、碳水、常用标记） |
| `mealEntries` | `id` | 每日饮食记录（含每份营养快照与份数） |

- 首次使用自动写入初始资料、13 个章节、4 个简历版本、16 种食物、营养目标与当天任务。
- 删除所有章节、简历版本或食物后不会在下次打开时被重新填充。
- 所有个人数据只写入当前浏览器，不发送到任何第三方服务。
- 数据层通过 `ProgressRepository` 接口访问，未来接入 Supabase 只需实现该接口并在 `src/lib/data/index.ts` 替换工厂。
- `/me` 页面提供完整的 JSON 备份导出与导入恢复 UI；导入前校验结构并二次确认，非法文件或取消不会改动数据。
- 备份导入 / 导出 / 重置接口覆盖全部数据，并兼容 v1、v2 备份文件自动补齐新字段。

### 训练与首页的同步规则

- 默认 12 周训练计划与首页自动生成的健身任务来自同一个 `getDefaultWorkoutPlan`。
- 某一天被自定义后，保存计划会更新该日首页的模板健身任务（仅标准日）；如果当天是轻量日 / 休息日，则等切换回标准日时按自定义计划重新生成。
- 训练或恢复记录从不完整变为完成（或反向）时，会同步首页模板健身任务的完成状态。
- 用户手动添加、改期或编辑的任务不会被计划同步覆盖。

## 文件结构（第三阶段新增部分）

```text
src/
├── app/fitness/page.tsx                 # 健身模块路由
├── components/fitness/
│   ├── fitness-page.tsx                 # 模块编排与四个标签页
│   ├── fitness-plan-view.tsx            # 12 周日历、每周安排、当日训练 / 恢复 / 休息
│   ├── exercise-session-card.tsx        # 动作卡片、教学展开、每组次数 / 重量记录
│   ├── workout-plan-sheet.tsx           # 计划编辑（类型 / 重点 / 动作 / 组数次数 / 恢复活动）
│   ├── exercise-illustrations.tsx       # 13 个动作的起始 / 发力双姿势 SVG 教学插图
│   ├── exercise-teaching.tsx            # 动作步骤与常见错误
│   ├── exercise-library-view.tsx        # 动作库（按部位筛选）
│   ├── nutrition-view.tsx               # 每日饮食记录、热量与宏量统计
│   ├── meal-entry-sheet.tsx             # 选择食物、份量、实时营养预览
│   ├── nutrition-targets-sheet.tsx      # 调整试行营养目标
│   ├── food-library-view.tsx            # 食物库增删改与收藏
│   ├── weight-trend-view.tsx            # 每周体重趋势图、记录列表
│   ├── fitness-weight-sheet.tsx         # 记录 / 补记某一天体重
│   └── presentation.ts                  # 阶段与训练日类型视觉映射
├── hooks/
│   ├── use-fitness-data.ts              # 训练计划 / 训练记录 / 食物 / 饮食 / 体重 / 目标
│   └── use-today-key.ts                 # 本地日期 key
└── lib/domain/
    ├── program.ts                       # 12 周周次与教资 / 健身阶段
    ├── exercise-library.ts              # 13 个动作定义、步骤、常见错误、默认组次
    ├── workout-plan.ts                  # 默认训练计划、任务同步、日志合并与完成状态
    ├── nutrition.ts                     # 食物种子、营养计算、每周体重聚合
    └── fitness-validation.ts            # 训练计划 / 食物 / 营养目标 / 体重日期校验
```

## PWA 与部署

- Web App Manifest：`public/manifest.webmanifest`（standalone、主题色、192 / 512 / maskable 图标）
- Service Worker：`public/sw.js`（核心页面预缓存、带哈希的 `/_next/static/` 缓存优先、页面网络优先 + 离线回退）
- 注册逻辑：`src/components/pwa-register.tsx`，仅在生产构建中注册，避免干扰开发热更新
- 图标：`public/icons/icon-192.png`、`icon-512.png`、`maskable-512.png`、`apple-touch-icon.png`
- `vercel.json`：为 `/sw.js` 与 `/manifest.webmanifest` 配置更新友好的响应头
- 部署说明：[`DEPLOYMENT.md`](./DEPLOYMENT.md)

### 质量检查与部署相关文件

```text
src/
├── app/me/page.tsx                     # 设置 / 数据备份 / PWA / 基础资料
├── components/
│   ├── settings/settings-page.tsx      # JSON 导出 / 导入校验、二次确认与恢复
│   └── pwa-register.tsx                # 生产环境注册 Service Worker
├── hooks/use-pwa-install.ts            # beforeinstallprompt、iOS 指引、独立运行检测
public/
├── manifest.webmanifest
├── sw.js
└── icons/{icon-192,icon-512,maskable-512,apple-touch-icon}.png
tests/
├── dashboard.spec.ts / study.spec.ts / career.spec.ts / fitness.spec.ts
├── settings-backup.spec.ts             # 真实下载导出、非法文件、取消、导入覆盖与全站生效
├── pwa.spec.ts                         # manifest、PNG 图标、Service Worker、可安装性、离线
├── layout.spec.ts                      # 全部页面与标签页 320 / 390 / 1440 宽度和底部导航
├── navigation.spec.ts / persistence.spec.ts
vercel.json                             # Service Worker / Manifest 响应头
DEPLOYMENT.md                           # Vercel 部署、验证与数据迁移说明
```

## 后续可继续完善

- 更多统计图表（教资学习时长、投递趋势、训练容量长期趋势）
- 基础资料与每日时间偏好的可视化编辑界面（目前可通过 JSON 导入更新）
- 更深层的可访问性审计与更多真实设备回归测试
