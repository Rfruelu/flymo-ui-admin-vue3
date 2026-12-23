# 飞牛服装 · 商品上新工作流（管理端）

飞牛服装商品上新工作流管理端，基于 [yudao-ui-admin-vue3](https://gitee.com/yudaocode/yudao-ui-admin-vue3) 二次开发，使用 Vue 3、Vite、Element Plus、TypeScript 和 pnpm，为商品上新流程提供流程任务、AI 内容生产、素材提示词、样衣台账与效率报表等管理页面。

后端服务仓库：[flymo](https://github.com/Rfruelu/flymo)。

## 功能页面

- **商品上新流程与任务**：上新流程列表/发起、任务列表、任务详情、款式确认、会签面板、平台并行上新面板、手动页面支线表单、静物图补拍表单，以及任务详情内的 AI 生成入口。
- **AI 生成**：图片/视频生成面板、生成历史、批量生成矩阵编辑器、生成计划与二次审批、调用账本抽屉、重试确认弹窗、提示词扩写弹窗。
- **款号进度台账**：按款号/颜色查看全链路节点进度、逾期和节点冲突。
- **上新效率日报**：按自然日查询流程、节点、AI 产出和样衣指标，并支持导出 Excel。
- **素材与提示词**：素材分类、素材列表与上传、道具素材页、提示词分类、提示词模板维护，以及流程表单中使用的提示词选择器。
- **样衣台账**：样衣档案建档、借出/拍摄/归还/退板等流转、超期筛选，以及盘点建单、实盘录入和盘点完成。
- **工作台入口**：`/flymo/index` 健康检查页，可查看后端模块状态。

## 技术栈

| 类别 | 选型 |
| --- | --- |
| 运行时 | Node.js >= 20.19.0，pnpm 10.28.0（由 `packageManager` 指定） |
| 框架 | Vue 3.5.34 |
| 构建 | Vite 8.1.4 |
| UI | Element Plus 2.13.7 |
| 语言 | TypeScript 6.0.3 |
| 状态与路由 | Pinia、Vue Router |
| 请求与权限 | 后端 `/admin-api` 接口，动态菜单与按钮权限 |
| 样式与图标 | UnoCSS、Iconify |

## 目录结构

```text
flymo-ui-admin-vue3/
├── src/
│   ├── api/flymo/                 商品上新接口封装
│   ├── components/FlymoPromptSelector/
│   ├── views/flymo/
│   │   ├── aigeneration/          AI 图片/视频生成、计划、历史、账本
│   │   ├── process/               上新流程
│   │   ├── task/                  上新任务与各节点表单
│   │   ├── ledger/                款号全链路进度台账
│   │   ├── report/                上新效率日报
│   │   ├── sample/                样衣台账与盘点
│   │   ├── material/              素材库
│   │   ├── prompt/                提示词管理与分类
│   │   └── index.vue              商品上新模块状态页
│   └── ...
├── .env / .env.local / .env.prod  各环境变量
├── build/                         Vite 构建与插件配置
├── package.json
└── vite.config.ts
```

页面使用后端下发的动态菜单和权限；大部分业务页面在 `src/views/flymo/` 下，接口定义在 `src/api/flymo/` 下。

## 本地运行

1. 启动后端 `flymo` 服务，默认地址 `http://localhost:48080`，接口前缀 `/admin-api`。
2. 安装依赖（项目锁定 pnpm 版本）：

```bash
pnpm install --frozen-lockfile
```

3. 检查 `.env.local` 中的后端地址，本地默认配置为：

```text
VITE_BASE_URL='http://localhost:48080'
VITE_API_URL=/admin-api
VITE_PORT=80
```

4. 启动开发服务器：

```bash
pnpm dev
```

`pnpm dev` 会使用 `env.local` 模式启动 Vite，访问日志中的本地地址并使用后台分配的账号登录。首次登录前需要确保后端已执行菜单/权限初始化脚本。

## 常用脚本

```bash
pnpm dev             # 本地开发
pnpm ts:check        # TypeScript 类型检查
pnpm build:local     # 本地环境构建
pnpm build:prod      # 生产环境构建
pnpm build:test      # 测试环境构建
pnpm lint            # ESLint + Stylelint + Prettier 检查
```

构建和类型检查需要较大的 Node 内存，脚本已配置 `--max_old_space_size=8192`。

## 环境配置说明

- `.env`：应用标题、端口、租户/验证码等公共开关；
- `.env.local`、`.env.dev`、`.env.test`、`.env.stage`、`.env.prod`：各环境的后端地址、接口前缀和构建开关；
- 环境配置中涉及的登录凭据、密钥、加密 Key、地图 Key 等敏感信息不要提交真实值，部署时通过环境变量或配置管理注入；
- 前端页面能力以 `/admin-api/flymo/ai-generation/capability` 等后端能力接口返回为准，模型配置、提示词和素材以后台实际配置为准。

## 与后端的关系

本管理端只负责展示与交互，流程实例推进、节点办理、AI 任务执行、调用账本、候选回写、样衣台账和报表计算均由 `flymo` 后端完成。需要本地完整验证时，请同时启动后端并导入后端仓库中的基础数据库脚本和 `sql/mysql/flymo/` 下的业务迁移脚本。

## License

本项目基于 yudao-ui-admin-vue3 二次开发，沿用仓库原有 [LICENSE](LICENSE) 许可。
