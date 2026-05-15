"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import CodeBlock from "./CodeBlock";
import type { Components } from "react-markdown";

const components: Components = {
  // Code blocks
  code({ className, children, ...props }) {
    const match = /language-(\w+)/.exec(className || "");
    const code = String(children).replace(/\n$/, "");

    if (match) {
      return <CodeBlock language={match[1]} code={code} />;
    }
    return (
      <code
        className="px-1.5 py-0.5 rounded-md text-sm bg-surface border border-surface-border text-accent-light"
        {...props}
      >
        {children}
      </code>
    );
  },

  // Task list items
  input({ ...props }) {
    return (
      <input
        {...props}
        className="accent-accent mr-1.5 -mt-0.5 inline-block align-middle"
      />
    );
  },

  // Tables
  table({ children }) {
    return (
      <div className="my-3 overflow-x-auto rounded-xl border border-surface-border">
        <table className="w-full text-sm border-collapse">{children}</table>
      </div>
    );
  },
  thead({ children }) {
    return <thead className="bg-surface-alt/80">{children}</thead>;
  },
  th({ children }) {
    return (
      <th className="px-4 py-2 text-left text-xs font-semibold text-text-secondary border-b border-surface-border">
        {children}
      </th>
    );
  },
  td({ children }) {
    return (
      <td className="px-4 py-2 text-sm border-t border-surface-border/50 text-text-primary">
        {children}
      </td>
    );
  },
  tr({ children }) {
    return <tr className="even:bg-surface-alt/30">{children}</tr>;
  },
};

export default function MarkdownRenderer({
  content,
}: {
  content: string;
}) {
  return (
    <div className="prose prose-custom max-w-none text-[15px]">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={components}
      >
        {content || ""}
      </ReactMarkdown>
    </div>
  );
}
