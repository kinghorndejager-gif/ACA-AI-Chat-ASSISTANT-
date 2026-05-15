export interface Command {
  id: string;
  trigger: string;
  emoji: string;
  title: string;
  description: string;
  prompt: string;
}

export const COMMANDS: Command[] = [
  {
    id: "code",
    trigger: "code",
    emoji: "🔍",
    title: "代码审查",
    description: "审查代码，指出问题和改进建议",
    prompt: "帮我审查以下代码，指出潜在问题、性能瓶颈和改进建议：\n\n",
  },
  {
    id: "explain",
    trigger: "explain",
    emoji: "💡",
    title: "通俗解释",
    description: "用简单的语言解释复杂概念",
    prompt: "用最简单的语言解释一下这个概念，最好举一个生活中的例子：\n\n",
  },
  {
    id: "write",
    trigger: "write",
    emoji: "✍️",
    title: "写作润色",
    description: "优化文本，使其更流畅专业",
    prompt: "帮我润色以下文本，使其更流畅、专业、有感染力：\n\n",
  },
  {
    id: "translate",
    trigger: "translate",
    emoji: "🌐",
    title: "翻译",
    description: "将内容翻译成中文",
    prompt: "将以下内容翻译成中文，保持原意的同时让表达自然：\n\n",
  },
  {
    id: "brainstorm",
    trigger: "brainstorm",
    emoji: "🧠",
    title: "头脑风暴",
    description: "围绕主题生成创意想法",
    prompt: "帮我想一些关于 [主题] 的创意方向，给出多样化、有洞察力的想法。",
  },
  {
    id: "summarize",
    trigger: "summarize",
    emoji: "📝",
    title: "总结摘要",
    description: "对内容进行简洁总结",
    prompt: "请对以下内容进行简洁的总结，提炼核心要点：\n\n",
  },
];
