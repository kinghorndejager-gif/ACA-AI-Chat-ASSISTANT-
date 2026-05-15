# AI Chat Assistant — 智能对话助手

<div align="center">
  <p><strong>基于 DeepSeek API + RAG 知识库 + ReAct Agent 的全栈 AI 对话系统</strong></p>
  <p>流式对话 · 知识库问答 · 工具调用 · 多人格 · 双主题</p>
</div>

---

## 目录

- [项目概述](#项目概述)
- [核心 AI 能力](#核心-ai-能力)
- [功能特性](#功能特性)
- [技术栈](#技术栈)
- [系统架构](#系统架构)
- [开发历程与难点](#开发历程与难点)
- [性能与优化](#性能与优化)
- [快速启动](#快速启动)
- [API 文档](#api-文档)
- [配置文件](#配置文件)
- [项目结构](#项目结构)

---

## 项目概述

AI Chat Assistant 是一个全栈 AI 对话系统，前端基于 **Next.js 14** + **TypeScript** + **Tailwind CSS**，后端基于 **Python FastAPI**。系统以 **DeepSeek API** 为底层大语言模型，融合 **RAG（检索增强生成）** 知识库、**ReAct Agent** 工具调用、**流式 SSE** 实时对话等能力，构建了一个功能完整、体验流畅的 AI 助手。

项目不仅实现了基础的 AI 问答，还围绕实用性和可扩展性做了大量优化：

- **本地优先的 RAG 知识库** — 上传文档后自动切片、向量化、语义检索，无需依赖外部 Embedding API
- **Agent 工具系统** — LLM 可自主调用计算器、网页搜索、网页抓取、日期时间等工具
- **多 AI 人格切换** — 段子手、代码审查官、猫娘、哲学家、脱口秀演员，带全屏转场动画
- **Apple 风格落地页** — p5.js 粒子动画 + 明暗双主题

---

## 核心 AI 能力

### 1. 流式对话（SSE）

基于 Server-Sent Events 实现打字机效果，AI 回复逐字输出，实时可见。

```
POST /api/chat/stream
→ SSE 事件流: chunk / tool_call_start / tool_call_end / done
→ 前端 ReadableStream 逐帧渲染
→ 支持中断 (AbortController)
```

**技术细节**：后端使用 `StreamingResponse` 配合 `async generator`，每一轮 ReAct 循环产生的文本块和工具调用事件都通过 SSE 实时推送到前端，前端使用 `fetch + ReadableStream` 解析事件流，实现无感知的流式渲染。

### 2. RAG 知识库（检索增强生成）

完整的本地 RAG 管线，无需任何外部 Embedding API：

| 阶段 | 实现 | 说明 |
|------|------|------|
| **文档解析** | PyMuPDF / 纯文本 | 支持 PDF、TXT、MD |
| **文本分块** | 500 字符/块 + 50 重叠 | 智能句子边界断开 |
| **向量化** | 字符 n-gram 哈希嵌入 | 384 维，L2 归一化，零模型下载 |
| **向量存储** | ChromaDB | 持久化，余弦距离 |
| **语义检索** | ChromaDB query | Top-K 相似度排序 |
| **上下文注入** | System prompt 动态插入 | 自动检索 3 个相关片段 |

**创新点**：使用 `LocalEmbedding`（字符 n-gram 哈希）替代 `sentence-transformers`，将 2GB+ 的模型依赖缩减为零，首次启动即用，无需下载任何模型文件。

### 3. ReAct Agent 工具调用

LLM 通过 function calling 自主决策工具调用，支持最多 5 轮 ReAct 循环：

| 工具 | 能力 | 实现方式 |
|------|------|----------|
| `get_datetime` | 获取当前日期时间 | datetime.now + 上海时区 |
| `calculator` | 数学表达式计算 | AST 白名单安全求值 |
| `web_search` | DuckDuckGo 搜索 | HTML 解析，最多 5 条结果 |
| `fetch_webpage` | 网页内容抓取 | aiohttp 获取 + 纯文本提取前 2000 字符 |

**并行执行**：同一轮的所有工具通过 `asyncio.gather` 并发执行，互不阻塞。

### 4. 多 AI 人格系统

通过 System Prompt 注入实现 5 种人格，每种人格有独立的全屏转场动画：

- **段子手** — 幽默风趣，善用比喻
- **代码审查官** — 严谨专业，代码优先
- **猫娘** — 萌系语气，情感陪伴
- **哲学家** — 深度思辨，苏格拉底式反问
- **脱口秀演员** — 犀利吐槽，节奏感强

---

## 功能特性

### 前端

- **流式打字机** — SSE 实时输出，带"思考中"动画
- **Markdown + LaTeX** — 代码块带行号和复制按钮，数学公式渲染
- **工具调用可视化** — Agent 调用工具的实时状态卡片
- **对话管理** — 侧边栏列表、重命名、标签分组、删除
- **斜杠命令菜单** — `/` 触发快捷命令
- **明暗双主题** — CSS 变量驱动，无闪烁切换
- **响应式布局** — 移动端适配，触摸友好
- **Apple 风格落地页** — p5.js 粒子背景动画

### 后端

- **异步全栈** — FastAPI + SQLAlchemy async + asyncio
- **对话持久化** — SQLite 数据库，JSON 消息列存储
- **知识库 CRUD** — 文档上传/列表/删除/语义搜索
- **健康检查** — 容器编排就绪
- **Docker 部署** — 一键 docker compose up

---

## 技术栈

| 层级 | 技术 | 用途 |
|------|------|------|
| **前端框架** | Next.js 14 + React 18 | SPA 页面路由与渲染 |
| **类型系统** | TypeScript 5.7 | 全类型安全 |
| **样式** | Tailwind CSS 3.4 + CSS 变量 | 双主题 + 响应式 |
| **Markdown** | react-markdown + remark + rehype + KaTeX | Markdown/LaTeX 渲染 |
| **动画** | p5.js | 落地页粒子背景 |
| **后端框架** | Python FastAPI 0.115 | REST + SSE API |
| **ASGI 服务器** | uvicorn 0.34 (h11 协议) | 高性能异步服务器 |
| **LLM 客户端** | openai 1.58 (DeepSeek 兼容) | 流式对话 + function calling |
| **数据库** | SQLite + SQLAlchemy async + aiosqlite | 对话持久化 |
| **向量数据库** | ChromaDB | 文档向量存储与检索 |
| **文档解析** | PyMuPDF (fitz) | PDF 文本提取 |
| **HTTP 客户端** | httpx | 工具服务 HTTP 调用 |
| **部署** | Docker + Docker Compose | 容器化一键部署 |

---

## 系统架构

```
┌─────────────────────────────────────────────────────────────┐
│                    用户浏览器                                │
│  ┌───────────────────────────────────────────────────────┐  │
│  │   Next.js 14 SPA                                      │  │
│  │   ┌──────────┐ ┌──────────┐ ┌───────────────────┐   │  │
│  │   │ 聊天页面  │ │ 落地页   │ │ 知识库管理弹窗   │   │  │
│  │   │ SSE 渲染 │ │ p5粒子  │ │ 文件上传/删除    │   │  │
│  │   └──────────┘ └──────────┘ └───────────────────┘   │  │
│  │   ┌──────────┐ ┌──────────┐ ┌───────────────────┐   │  │
│  │   │ AI人格   │ │ 工具调用 │ │ 设置面板          │   │  │
│  │   │ 选择器   │ │ 可视化   │ │ 温度/最大长度     │   │  │
│  │   └──────────┘ └──────────┘ └───────────────────┘   │  │
│  └───────────────────────────────────────────────────────┘  │
└──────────────────────────┬──────────────────────────────────┘
                           │ HTTP (Next.js Rewrites Proxy)
                           ▼
┌──────────────────────────────────────────────────────────────┐
│                   FastAPI 后端 (:8000)                       │
│                                                              │
│  ┌──────────────┐   ┌──────────────┐   ┌────────────────┐   │
│  │  对话路由     │   │  RAG 路由    │   │  健康检查      │   │
│  │  /api/chat/* │   │ /api/rag/*   │   │  /health       │   │
│  └──────┬───────┘   └──────┬───────┘   └────────────────┘   │
│         │                  │                                 │
│  ┌──────▼───────┐   ┌─────▼────────┐                        │
│  │  LLM 服务    │   │  RAG 服务    │                        │
│  │  DeepSeek    │   │  ChromaDB    │                        │
│  │  ReAct 循环  │   │  本地嵌入    │                        │
│  │  5轮tool_call│   │  文档分块    │                        │
│  └──────┬───────┘   └──────────────┘                        │
│         │                                                    │
│  ┌──────▼───────────────────────┐                           │
│  │  工具服务 (ToolRegistry)     │                           │
│  │  计算器 │ 网页搜索 │ 抓取 │ 日期  │                    │
│  └──────────────────────────────┘                           │
│                                                              │
│  ┌────────────────────────────────┐                         │
│  │  SQLite 数据库                 │                         │
│  │  conversations 表 (JSON 列)   │                         │
│  └────────────────────────────────┘                         │
└──────────────────────────────────────────────────────────────┘
```

### 数据流：一次完整的对话

```
用户输入 → ChatInput → page.tsx handleSend()
  → POST /api/chat/stream (SSE)
    → LLM 服务: messages + system_prompt → DeepSeek API
    → 检测到 tool_call → 并行执行工具 → 结果送回 LLM
    → 循环最多 5 轮, 或 LLM 返回文本
    → 同时: RAG 检索知识库 → 注入上下文
  → SSE 事件流推送到前端
    → chunk: 追加到 streamingContent, 实时渲染
    → tool_call_start: 显示工具调用卡片
    → tool_call_end: 更新工具调用状态/结果
    → done: 保存对话, 刷新侧边栏
```

---

## 开发历程与难点

### 难点 1：Windows 下 uvicorn POST 请求挂起

**现象**：Python 3.13 + uvicorn + httptools（默认协议）组合在 Windows 上，所有 POST 请求都在 TCP 层面卡死，GET 请求正常。

**排查过程**：
1. 排除代码 Bug — 最小 FastAPI 应用复现相同问题
2. 排除 curl 问题 — Python urllib 和 PowerShell 同样挂起
3. 排除防火墙 — 端口正常可达、GET 正常

**根因**：`httptools`（C 扩展的 HTTP 解析器）在 Windows + Python 3.13 环境下存在兼容性问题，`h11`（纯 Python HTTP 实现）则工作正常。

**解决**：uvicorn 启动参数指定 `--http h11 --loop asyncio`。

```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000 --http h11 --loop asyncio
```

### 难点 2：ChromaDB Embedding 函数冲突

**现象**：上传文件时请求挂起，后端无错误日志。

**排查**：
1. 日志无 500 记录，排除常规异常
2. 逐段代码隔离测试，定位到 ChromaDB 集合初始化
3. 发现首次开发时 ChromaDB 集合用默认 embedding 创建，后续代码自定义 `LocalEmbedding`，ChromaDB 检测到新旧 embedding 函数名冲突

**根因**：`LocalEmbedding` 类缺少 `name()` 方法，ChromaDB 获取到 `"NotImplemented"`（基类默认值），与已持久化的 `"default"` 冲突。

```python
# 修复前 — name 继承自 EmbeddingFunction 基类，返回 "NotImplemented"
class LocalEmbedding(EmbeddingFunction):
    ...

# 修复后 — 显式声明 name
class LocalEmbedding(EmbeddingFunction):
    @staticmethod
    def name() -> str:
        return "local_ngram"
```

### 难点 3：文本分块死循环

**现象**：短文本（< 50 字符）上传时请求无限挂起，超时后才返回 500。

**排查**：
1. 逐段代码加 flush 打印，定位到 `_chunk_text` 函数
2. 分析分块算法：`start = end - CHUNK_OVERLAP`，当文本短于 50 字符时 `start` 变负，循环永不终止

```python
# 修复前 — 短文本时 start 为负，死循环
while start < len(text):
    ...
    start = end - CHUNK_OVERLAP  # -9 < 41 → True → 无限循环

# 修复后 — 处理完末尾文本后立即退出
while start < len(text):
    ...
    if end >= len(text):
        break
    start = end - CHUNK_OVERLAP
```

### 难点 4：Next.js Rewrites 与访问日志

**现象**：前端访问 `/api/*` 路径不匹配 Next.js rewrites 规则，部分路径 404。

**解决**：将所有 API 路由统一到 `/api/*` 前缀下，rewrites 规则精确匹配 `source: "/api/:path*"`，既代理 API 请求又不影响前端路由。

### 难点 5：流式 SSE 的前端中断处理

**问题**：用户开始新对话时，之前的 SSE 流仍在后台运行，导致状态错乱。

**解决**：使用 `AbortController` 控制 fetch 生命周期，切换对话或新建时调用 `abort()` 中断上一个流，前端清理回调确保状态一致性。

---

## 性能与优化

### 1. 零外部 Embedding 模型依赖

使用字符 n-gram 哈希嵌入替代 `sentence-transformers`：

| 方案 | 模型大小 | 首次加载 | 适用场景 |
|------|----------|----------|----------|
| sentence-transformers | ~2.2GB | 数分钟下载 | 高精度语义搜索 |
| **LocalEmbedding** | **0MB** | **即时可用** | **本项目轻量 RAG** |

```python
class LocalEmbedding(EmbeddingFunction):
    """字符 n-gram 哈希嵌入 — 确定性、纯本地、零依赖"""
    def __call__(self, texts: List[str]) -> Embeddings:
        for text in texts:
            for i in range(len(text)):
                for n in range(1, 4):
                    idx = hash(text[i:i+n]) % self.dim  # 384维
                    vec[idx] += 1.0
            vec = L2_normalize(vec)
```

### 2. 全异步 I/O 架构

所有 I/O 操作基于 `asyncio`，无阻塞：

- FastAPI async routes → 不阻塞事件循环
- SQLAlchemy async session → 数据库查询不阻塞
- asyncio.gather → 并行工具执行
- httpx AsyncClient → 非阻塞 HTTP
- SSE StreamingResponse → 流式响应不占线程

### 3. 前端渲染优化

- **条件滚动**：用户滚动离开底部时禁止自动滚屏，不会干扰阅读
- **流式增量渲染**：`streamingContent` 增量追加，非全量重渲染
- **localStorage 缓存**：对话列表缓存最多 50 条，减少加载白屏
- **CSS 动画 GPU 加速**：仅使用 `transform` 和 `opacity` 做动画

```typescript
// 智能滚动：不强制滚动，尊重用户阅读位置
useEffect(() => {
  if (isAtBottom) {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }
}, [messages, streamingContent, isAtBottom]);
```

### 4. CSS 变量双主题架构

不使用 Tailwind `dark:`，而是完整的 CSS 变量体系：

```css
:root { --bg: #000; --text: #fff; --accent: #5e5eff; }
html.light { --bg: #f5f5f7; --text: #1d1d1f; --accent: #5e5eff; }
```

切换主题只需切换 `html` 的 `light` 类，0.5s 过渡，无闪烁、无布局位移。

### 5. 文本分块算法优化

- **智能边界检测**：在 `. `、`! `、`? `、`\n` 处断开，避免切碎语义单元
- **自适应边界**：只在边界距块尾 100 字符内时调整，防止块过短
- **死循环保护**：`if end >= len(text): break` 确保算法终止

### 6. Docker 多阶段构建

前端 Dockerfile 使用多阶段构建，产物仅保留必要文件：

```
builder 阶段: npm install + npm run build (完整开发工具)
runner 阶段: 仅 .next、public、node_modules (production)
```

### 7. 错误边界与降级

- RAG 知识库不可用时对话正常进行（跳过上下文注入）
- API 调用失败时局部错误提示，不崩页面
- 对话列表加载失败时使用缓存数据

---

## 快速启动

### 方式一：本地运行

**后端**：

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --http h11 --loop asyncio
```

**前端**：

```bash
cd frontend
npm install
npm run dev
```

打开 http://localhost:3000

### 方式二：Docker

```bash
docker compose up --build
```

打开 http://localhost:3000

### 方式三：开发模式（前后端分离）

```bash
# 终端 1 — 后端
cd backend
uvicorn app.main:app --reload --port 8000 --http h11 --loop asyncio

# 终端 2 — 前端
cd frontend
npm run dev
```

---

## API 文档

### 系统

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/health` | 健康检查 → `{status, service}` |

### 对话

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/conversations` | 对话列表（按创建时间倒序） |
| GET | `/api/conversations/{id}` | 对话详情（含消息数组） |
| POST | `/api/chat/stream` | 流式对话 SSE |
| DELETE | `/api/conversations/{id}` | 删除对话 |
| PATCH | `/api/conversations/{id}` | 更新标题/标签 |

### 知识库 (RAG)

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/rag/upload` | 上传文档 (PDF/TXT/MD) |
| GET | `/api/rag/documents` | 文档列表 |
| DELETE | `/api/rag/documents/{id}` | 删除文档 |
| POST | `/api/rag/search` | 语义搜索 (form-encoded) |

### SSE 事件格式

```
data: {"type":"meta","conversation_id":"abc123"}

data: {"type":"chunk","content":"你好，这是"}

data: {"type":"tool_call_start","name":"web_search","args":"...","tool_id":"call_1"}

data: {"type":"tool_call_end","name":"web_search","result":"...","tool_id":"call_1"}

data: {"type":"done","conversation_id":"abc123"}
```

---

## 配置文件

### 后端环境变量 (`backend/.env`)

| 变量 | 必填 | 默认值 | 说明 |
|------|------|--------|------|
| `DEEPSEEK_API_KEY` | 是 | — | DeepSeek API 密钥 |
| `DEEPSEEK_BASE_URL` | 否 | `https://api.deepseek.com` | API 地址 |
| `DEEPSEEK_MODEL` | 否 | `deepseek-chat` | 模型名称 |

### 前端 (`frontend/.env.local`)

| 变量 | 必填 | 默认值 | 说明 |
|------|------|--------|------|
| `NEXT_PUBLIC_API_URL` | 否 | `http://localhost:8000` | 后端 API 地址 (Docker 部署时自动设置) |

---

## 项目结构

```
F:/ai-chat-assistant/
├── README.md                     # ← 本文档
├── docker-compose.yml            # Docker 编排
├── CLAUDE.md                     # Claude 项目配置
│
├── backend/                      # Python FastAPI 后端
│   ├── .env                      # 环境变量 (API Key)
│   ├── .env.example              # 环境变量模板
│   ├── Dockerfile                # 后端容器构建
│   ├── requirements.txt          # Python 依赖
│   ├── app/
│   │   ├── main.py               # FastAPI 入口 + CORS + lifespan
│   │   ├── database.py           # SQLAlchemy async + 模型
│   │   ├── models/schemas.py     # Pydantic 数据模型
│   │   ├── routes/
│   │   │   ├── chat.py           # 对话 CRUD + SSE 流式
│   │   │   └── rag.py           # 知识库 CRUD + 搜索
│   │   ├── services/
│   │   │   ├── llm_service.py    # DeepSeek LLM + ReAct 循环
│   │   │   ├── rag_service.py    # ChromaDB 文档处理 + 检索
│   │   │   └── tool_service.py   # Agent 工具注册表
│   │   └── data/                 # 运行时数据
│   │       ├── chroma/           # ChromaDB 向量存储
│   │       ├── documents/        # 上传的文档
│   │       └── documents_meta.json  # 文档元数据
│   ├── tests/                    # pytest 测试
│   └── data/                     # 应用数据 (SQLite)
│       └── chat.db               # 对话数据库
│
├── frontend/                     # Next.js 14 TypeScript 前端
│   ├── Dockerfile                # 多阶段容器构建
│   ├── next.config.js            # Next.js 配置 + API 反代
│   ├── package.json              # Node 依赖
│   ├── tailwind.config.ts        # Tailwind CSS 主题
│   ├── tsconfig.json             # TypeScript 配置
│   ├── public/
│   │   └── apple-dark.html       # 落地页 (p5.js 粒子动画)
│   └── src/
│       ├── app/
│       │   ├── layout.tsx        # 根布局
│       │   ├── globals.css       # 全局样式 + CSS 变量
│       │   └── chat/page.tsx     # 主聊天页面
│       ├── components/
│       │   ├── ChatInput.tsx     # 输入框 + 斜杠命令
│       │   ├── ChatMessage.tsx   # 消息气泡 + Markdown
│       │   ├── ChatSettings.tsx  # 温度/长度设置
│       │   ├── CodeBlock.tsx     # 代码块渲染
│       │   ├── CommandMenu.tsx   # 命令菜单
│       │   ├── KnowledgeBase.tsx # 知识库管理
│       │   ├── MarkdownRenderer.tsx  # Markdown + LaTeX
│       │   ├── PersonalitySelector.tsx  # AI 人格切换
│       │   ├── Sidebar.tsx       # 对话列表
│       │   ├── ThinkingAnimation.tsx   # 思考动画
│       │   └── ToolCallCard.tsx  # 工具调用卡片
│       └── lib/
│           ├── api.ts            # API 客户端 + SSE 解析
│           ├── commands.ts       # 斜杠命令定义
│           ├── personalities.ts  # AI 人格定义
│           └── tags.ts           # 标签定义
└──
```

---

## 实现项目效果
<img width="1912" height="948" alt="395bb0de432974abaa022fa867f3ee36" src="https://github.com/user-attachments/assets/d6626b08-1df9-4b88-9147-b75550d8212a" />
<img width="1912" height="948" alt="a811e15c3f6a85e5e848823eedcba925" src="https://github.com/user-attachments/assets/f259efd9-4e52-46bb-958c-a7eb203de522" />
<img width="1912" height="948" alt="5920a2a5c1ebc65e40147fc72bd5f02a" src="https://github.com/user-attachments/assets/e293022a-1a7b-4725-a245-a384cc3dfb5f" />
<img width="1911" height="950" alt="image" src="https://github.com/user-attachments/assets/159bf608-2037-4e49-a27b-9a56294057fc" />


