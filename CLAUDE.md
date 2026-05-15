# AI Chat Assistant

## 技术栈
- **前端**: Next.js (TypeScript) + Tailwind CSS
- **后端**: FastAPI (Python)
- **容器**: Docker / docker-compose

## 通用规则
- 回复保持简洁，使用中文交流
- 注重代码效率、类型安全和性能
- 所有新项目放在 F 盘根目录

## UI/UX 设计规则（重要）

处理 `.tsx` / `.css` / `.ts` / `tailwind.config.ts` 等前端文件时，**必须自动遵循以下 ui-ux-pro-max 设计原则**，无需等待指令：

### 设计原则
1. **现代化设计语言** — 使用柔和的中性色调、圆角（8-16px）、细腻的阴影和边框
2. **深色/浅色主题** — 通过 CSS 变量实现完整双主题支持（已基于 `globals.css` 的 `:root` / `html.light`）
3. **响应式设计** — 移动优先，适配桌面/平板/手机
4. **动效细节** — 过渡动画 150-300ms ease-out，hover/focus 状态反馈
5. **可访问性** — 足够的对比度、aria-label、键盘导航支持
6. **一致性** — 保持现有的 CSS 变量体系（`--bg-*`, `--surface-*`, `--text-*`, `--accent-*`）

### 现有设计 Token（globals.css 已定义）
- 主色调: `--accent: #C27A5C`（暖褐色）
- 背景: 深色 `#2B2B30` / 浅色 `#F0F0F2`
- 圆角: 输入框 12px、按钮 8-10px、气泡 16px
- 边框: `--border` 变量控制

### 修改规范
- 新增组件必须使用现有的 CSS 变量体系，不引入硬编码颜色
- 新增样式采用 Tailwind `@apply` 指令 + CSS 变量组合
- 保持 `scroll-clean` 滚动条风格统一
- 保持 `prose-custom` Markdown 渲染风格一致
