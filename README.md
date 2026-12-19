# CitTabcula（证链表）

> 把经营材料变成一份能查证据的报告。

CitTabcula（证链表）是一个可审计的 AI 经营分析工作台。上传会议纪要、经营复盘或 CSV 后，它先找数字和原文，再算公式、查行业基准，最后告诉你哪些结论能用、哪些缺证据。

**核心原则：AI 说出的每个数字，都能点回原文。**

## 功能

- **证据链**：每个数字都能回到原文段落，查看公式、状态和置信度。
- **确定性校验**：数字由本地受限四则运算复算，不使用 `eval`；模型只负责抽取和解释。
- **行业基准**：BM25 检索公开资料摘要，再经规则重排（BM25 归一化 + 查询词覆盖 + 短语/标题命中）；引用与生成分开。
- **质疑官**：真 LLM 质疑（缺基期、分母不清、过度归因、把目标当结果等）+ 规则兜底；质疑室按严重度排序筛选。
- **修复回路**：对可修复的主张回原文重新定位/复算，最多 1 轮，修复结果逐条留痕。
- **可信度与发布闸门**：可信度评分、发布闸门；无依据/被拦截的主张不进入高管摘要和导出。
- **证据链总览图**：材料 → 主张 → 通过/拦截 → 摘要，可点击钻取；待核实主张用斜纹区分。
- **分层路由**：无 Key → 本地确定性引擎；材料 > 24,000 字 → 实时 Map-Reduce 分块抽取；其余 → 实时单轮管线。
- **看板**：KPI、柱/线/饼/漏斗图（自绘 SVG）、洞察、待办；图表可放大查看。
- **追问**：只基于当前看板回答，带 claim 引用，支持浏览器语音输入和朗读。
- **导出**：Markdown、**Excel（xlsx，多表）**、**证据链 PNG**、**单张图表 PNG / CSV**、**整页看板 PNG**、打印/PDF；Edge/Chrome 下弹「另存为」自选保存位置，其他浏览器回退到默认导出目录。
- **BYOK 与模型预设**：API 模型 / Base URL 支持 DeepSeek、MiniMax、智谱 GLM、通义千问、Kimi、豆包（火山方舟）一键预设；临时 Key 只存当前标签页 sessionStorage。
- **安全与治理**：按端点限流、幂等键、审计哈希链（/api/audit-log）、PII 脱敏、Prompt Injection 检测；MCP Server（/api/mcp，3 个工具）。
- **主题**：纸感审计风；浅色/深色、多种底色预设、强调色、字号。
- **工作区**：看板、证据链、质疑室、原始材料四个页签。

## 技术栈

- 前端：React 19、TypeScript、Vite 8、Tailwind CSS 4、Zustand、React Router、lucide-react
- 后端：Node.js、Express BFF、SSE（心跳 + 断线重连）
- AI：OpenAI 兼容接口（默认 DeepSeek），JSON Schema 约束输出 + 解析失败自修复
- 分析：确定性计算器、BM25 + 规则重排、质疑官、修复回路、可信度闸门
- 导出：xlsx-js-style（Excel 样式）、jszip（冻结窗格后处理）、html2canvas（看板 PNG）、Canvas 自绘（图表/证据链 PNG）

## 技术架构

```mermaid
flowchart LR
  subgraph WEB["前端 Web"]
    UI["React 19 + TypeScript<br/>Vite + Tailwind"]
    STATE["Zustand<br/>历史 / 主题 / 会话"]
    UI <--> STATE
  end

  subgraph SERVER["Express BFF"]
    API["API 路由<br/>SSE 阶段推送"]
    AUTH["登录 / 限流 / 幂等<br/>安全头 / 审计哈希链"]
  end

  subgraph PIPE["分析流水线（8 步）"]
    P1["1 解析"] --> P2["2 抽取"]
    P2 --> P3["3 公式复算"]
    P3 --> P4["4 基准检索"]
    P4 --> P5["5 质疑"]
    P5 --> P6["6 修复回路"]
    P6 --> P7["7 摘要与可信度"]
    P7 --> P8["8 发布闸门 / 导出"]
  end

  UI <-->|"分析 / 追问 / 导出"| API
  API --> P1
  P2 <-->|"JSON Schema"| LLM["DeepSeek / OpenAI 兼容"]
  P3 <--> CALC["受限四则运算"]
  P4 <--> KB["行业基准库 + 规则重排"]
  P5 <--> LLM
  P8 --> OUT["高管摘要 / KPI / 图表 / 导出"]
```

### 8 步分析流程

```text
解析 → 抽取 → 公式 → 基准 → 质疑 → 修复 → 摘要 → 导出
```

- **抽取**：模型只抽「指标 + 数值 + 连续原文」，不改写。
- **校验**：引文定位、数值比对、受限四则运算复算。
- **检索**：BM25 召回行业基准 + 规则重排，只解释，不替代企业数据。
- **质疑**：缺基期、分母不清、过度归因、目标当结果，标为待核实。
- **修复**：对可修复项回原文/复算，留痕；失败也记录。
- **闸门**：被拦截的主张不进高管摘要和导出报告。

## 目录结构

```text
CitTabcula/
├─ src/                 React 页面、组件、store、主题、导出器
├─ server/              Express BFF、分析流水线、BM25、质疑/修复、安全、MCP
├─ shared/types.ts      前后端共享类型
├─ tests/               单元测试（vitest）
├─ eval/                Golden Set 评测（cases.json / run.ts / live.ts / report）
├─ demo-dataset/        演示数据集（含视频演示导入材料）
├─ public/              静态资源
├─ index.html
├─ package.json
├─ pnpm-lock.yaml
├─ .env.example
├─ start.ps1 / open.ps1 / 一键启动.bat / 打开网页.bat
```

## 评测与质量

- `pnpm typecheck` 0 错误，`pnpm build` 通过；**59 个单元测试 / 10 个文件全部通过**（覆盖引用定位、数值/公式复算、CSV 统计、BM25、rerank、分层路由、可信度、质疑/修复、LLM 自修复、PII 脱敏、注入检测、安全闸门等）。
- Golden Set（`eval/cases.json` 22 条：10 正常 / 8 边界 / 4 注入）：
  - 本地确定性引擎：22/22 通过，召回 100%，误报 0，注入检出 100%，平均引用覆盖 97.7%；
  - 实时 LLM（deepseek-chat）：22/22 通过，召回 100%，误报 0，注入检出 100%，平均引用覆盖 100%，平均耗时约 4.2s。
- 运行：`pnpm tsx eval/run.ts`（本地）；实时评测把 Key 放进环境变量 `EVAL_API_KEY`（只用于当次进程，不写文件）。

## 演示数据

- `demo-dataset/demo-q3-retail.md`：主演示材料（含年份误抽陷阱）；
- `demo-dataset/demo-q3-retail.csv`：CSV 演示（含 3σ 异常值）；
- `demo-dataset/demo-crisis.md`：质疑官演示；`demo-dataset/demo-clean.md`：干净对照；
- `demo-dataset/演示材料_青禾咖啡_Q4经营复盘.md`：视频演示导入材料（目标达成、环比可复算、同比缺基期、过度归因、提示注入测试）。
- `demo-dataset/expected/`：本地引擎预期输出快照。

## 安装运行

```powershell
git clone https://github.com/AWA0427/CitTabcula.git
cd CitTabcula

corepack enable
pnpm install
Copy-Item .env.example .env.local
pnpm dev
```

打开 `http://127.0.0.1:3000`。

没有 pnpm 时：

```powershell
npm install
npm run dev
```

Windows 也可以直接双击根目录的 `一键启动.bat`，脚本会自动检查环境、安装依赖、生成 `.env.local` 并打开浏览器。

### 已经安装过，第二次启动

双击 **`打开网页.bat`**：服务已在运行则直接打开页面；没运行则先启动再打开。

## 导出与保存位置

- 在 Edge / Chrome 中点击导出（Excel / 证据链 PNG / 图表 PNG / 看板 PNG / Markdown / 历史 JSON 等）会弹出「另存为」对话框，可自由选择保存位置；
- 取消对话框则提示「已取消导出」；
- 浏览器不支持文件选择器时，回退写入 `../exports`（仓库在 `E:\bei\CitTabcula` 时即 `E:\bei\exports`）。

## 常用命令

| 命令 | 作用 |
| --- | --- |
| `pnpm dev` | 开发模式（Express + Vite 中间件） |
| `pnpm build` | TypeScript 检查 + 生产构建 |
| `pnpm typecheck` | 只跑 TypeScript 检查 |
| `pnpm test` | 运行 Vitest（59 项） |
| `pnpm start` | 启动生产服务 |
| `pnpm tsx eval/run.ts` | Golden Set 本地评测 |

## 环境变量

复制 `.env.example` 为 `.env.local`，不要提交到 Git。

| 变量 | 必填 | 说明 |
| --- | --- | --- |
| `PORT` | 否 | 端口，默认 3000 |
| `DEMO_MODE` | 否 | 默认 true；无 Key 也能演示 |
| `ALLOW_CLIENT_KEY` | 否 | 是否允许设置页临时 Key；公网建议 false |
| `DEEPSEEK_API_KEY` | 否 | 服务端模型 Key；不填用示例/本地模式 |
| `DEEPSEEK_BASE_URL` | 否 | 默认 `https://api.deepseek.com`（白名单内的客户端 Base URL 也接受） |
| `DEEPSEEK_MODEL` | 否 | 默认 `deepseek-chat` |
| `AUTH_REQUIRED` | 否 | true = 自定义材料必须先登录；示例不需要 |
| `REVIEW_USERNAME` | 否 | 默认 `review@evidenceflow.local` |
| `REVIEW_PASSWORD` | 否 | 默认 `EvidenceFlow2026` |
| `COOKIE_SECURE` | 否 | HTTPS 部署设 true |
| `VISION_API_KEY` / `VISION_BASE_URL` / `VISION_MODEL` | 否 | 视觉模型（多模态暂未开放） |
| `DATA_DIR` | 否 | 用户数据目录，默认 `./data` |
| `EXPORT_DIR` | 否 | 回退导出目录，默认 `../exports` |

安全约定：仓库只提交 `.env.example`；`.env.local` / `.env` 已忽略；临时 Key 只写 sessionStorage；日志不记录材料与 Key。

## 登录

- 登录页：`/login`，支持登录和注册
- 在线演示默认 `AUTH_REQUIRED=false`，无需登录即可体验三个内置示例
- 如需登录，默认评审账号：`review@evidenceflow.local` / `EvidenceFlow2026`
- 注册用户保存在 `data/users.json`，密码用 scrypt + 随机盐哈希，不存明文
- 登录后签发 HttpOnly Session Cookie；会话存在服务端内存，重启服务后失效
- 正式部署请改 `REVIEW_USERNAME` / `REVIEW_PASSWORD`，并持久化 `data/` 目录

## 测试

```powershell
pnpm typecheck
pnpm test
```

## 团队信息

- 队名：汗流浃背了对不队
- 学校：天津商务职业学院
- 组别：C组
- 成员：夏亮、冯浩然、马启然
- 指导老师：范晓东
