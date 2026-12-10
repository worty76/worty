"use client";

import React, { useState } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import { FaCheck, FaCopy } from "react-icons/fa";

/* eslint-disable @next/next/no-img-element */

export interface TocHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

/** Deterministic slug generator shared between MarkdownRenderer and TOC extraction */
export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

/** Extract ## and ### headings from raw markdown (ignoring fenced code blocks) */
export function extractTocHeadings(markdown: string): TocHeading[] {
  if (!markdown) return [];
  const withoutCode = markdown.replace(/```[\s\S]*?```/g, "");
  const headings: TocHeading[] = [];
  const seen = new Map<string, number>();

  for (const line of withoutCode.split("\n")) {
    const match = line.match(/^(#{2,3})\s+(.+?)\s*#*$/);
    if (!match) continue;
    const level = match[1].length as 2 | 3;
    const rawText = match[2]
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[`*_~]/g, "")
      .trim();
    if (!rawText) continue;

    const base = slugifyHeading(rawText) || "section";
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    const id = count === 0 ? base : `${base}-${count}`;
    headings.push({ id, text: rawText, level });
  }
  return headings;
}

function extractNodeText(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractNodeText).join("");
  if (React.isValidElement(node)) {
    return extractNodeText((node.props as { children?: React.ReactNode }).children);
  }
  return "";
}

function CodeBlock({
  language,
  codeText,
}: {
  language: string;
  codeText: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <div className="my-6 mg-code overflow-hidden bg-[rgb(30,26,27)]">
      <div className="flex items-center justify-between px-4 py-2 border-b border-white/10 bg-black/25">
        <span className="font-mono text-[11px] font-semibold tracking-wider uppercase text-[rgb(221,198,182)]/70">
          {language || "text"}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[3px] text-[11px] font-mono text-[rgb(221,198,182)]/80 hover:text-[rgb(221,198,182)] hover:bg-white/10 transition-colors"
          aria-label="Copy code"
        >
          {copied ? (
            <>
              <FaCheck size={10} />
              <span>Copied</span>
            </>
          ) : (
            <>
              <FaCopy size={10} />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="!m-0 !p-4 !bg-transparent !rounded-none overflow-x-auto">
        <code className="block whitespace-pre text-[rgb(231,214,196)] text-sm font-mono leading-relaxed">
          {codeText}
        </code>
      </pre>
    </div>
  );
}

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

export function MarkdownRenderer({ content, className = "" }: MarkdownRendererProps) {
  const seenSlugs = new Map<string, number>();

  const nextId = (children: React.ReactNode) => {
    const base = slugifyHeading(extractNodeText(children)) || "section";
    const count = seenSlugs.get(base) ?? 0;
    seenSlugs.set(base, count + 1);
    return count === 0 ? base : `${base}-${count}`;
  };

  const components: Components = {
    pre({ children }) {
      // Unwrap <pre> so CodeBlock controls the container cleanly
      return <>{children}</>;
    },
    code({ inline, className: codeClassName, children, ...props }: any) {
      const text = String(children).replace(/\n$/, "");
      const langMatch = /language-([\w-]+)/.exec(codeClassName || "");
      const isBlock = !inline && (Boolean(langMatch) || text.includes("\n"));

      if (isBlock) {
        return <CodeBlock language={langMatch?.[1] || ""} codeText={text} />;
      }

      return (
        <code
          className="px-1.5 py-0.5 rounded-[3px] text-[0.875em] font-mono secondary-color-text bg-[rgb(var(--primary-text-rgb)_/_0.1)]"
          {...props}
        >
          {children}
        </code>
      );
    },
    h1({ children, ...props }) {
      return (
        <h1
          className="text-3xl sm:text-4xl font-heading font-bold secondary-color-text mt-10 mb-4 tracking-tight"
          {...props}
        >
          {children}
        </h1>
      );
    },
    h2({ children, ...props }) {
      const id = nextId(children);
      return (
        <h2
          id={id}
          className="scroll-mt-24 text-2xl sm:text-[1.7rem] font-heading font-bold secondary-color-text mt-10 mb-4 pb-2 border-b border-dashed border-[rgb(var(--primary-text-rgb)_/_0.25)] tracking-tight"
          {...props}
        >
          {children}
        </h2>
      );
    },
    h3({ children, ...props }) {
      const id = nextId(children);
      return (
        <h3
          id={id}
          className="scroll-mt-24 text-xl sm:text-2xl font-heading font-bold secondary-color-text mt-8 mb-3 tracking-tight"
          {...props}
        >
          {children}
        </h3>
      );
    },
    h4({ children, ...props }) {
      return (
        <h4
          className="text-lg font-heading font-semibold secondary-color-text mt-6 mb-2"
          {...props}
        >
          {children}
        </h4>
      );
    },
    p({ children, ...props }) {
      return (
        <p className="text-[17px] sm:text-[18px] secondary-color-text opacity-90 leading-[1.78] my-5" {...props}>
          {children}
        </p>
      );
    },
    a({ children, href, ...props }) {
      const isExternal = href?.startsWith("http");
      return (
        <a
          href={href}
          className="md-link secondary-color-text underline decoration-[rgb(var(--primary-text-rgb)_/_0.45)] underline-offset-4 hover:decoration-current transition-colors font-medium"
          target={isExternal ? "_blank" : undefined}
          rel={isExternal ? "noopener noreferrer" : undefined}
          {...props}
        >
          {children}
        </a>
      );
    },
    blockquote({ children, ...props }) {
      return (
        <blockquote className="mg-quote secondary-color-text italic" {...props}>
          {children}
        </blockquote>
      );
    },
    ul({ children, ...props }) {
      return (
        <ul className="list-disc pl-6 my-5 space-y-2.5 text-[17px] sm:text-[18px] secondary-color-text opacity-90" {...props}>
          {children}
        </ul>
      );
    },
    ol({ children, ...props }) {
      return (
        <ol className="list-decimal pl-6 my-5 space-y-2.5 text-[17px] sm:text-[18px] secondary-color-text opacity-90" {...props}>
          {children}
        </ol>
      );
    },
    li({ children, ...props }) {
      return (
        <li className="leading-[1.75]" {...props}>
          {children}
        </li>
      );
    },
    hr({ ...props }) {
      return (
        <hr
          className="my-8 border-0 border-t-2 border-dashed border-[rgb(var(--primary-text-rgb)_/_0.25)]"
          {...props}
        />
      );
    },
    table({ children, ...props }) {
      return (
        <div className="overflow-x-auto my-6 rounded-[4px] border-2 border-[rgb(var(--primary-text-rgb)_/_0.65)]">
          <table className="min-w-full border-collapse text-sm" {...props}>
            {children}
          </table>
        </div>
      );
    },
    thead({ children, ...props }) {
      return (
        <thead className="bg-[rgb(var(--primary-text-rgb)_/_0.1)]" {...props}>
          {children}
        </thead>
      );
    },
    th({ children, ...props }) {
      return (
        <th
          className="px-4 py-2.5 text-left font-heading font-bold secondary-color-text border-b-2 border-[rgb(var(--primary-text-rgb)_/_0.4)]"
          {...props}
        >
          {children}
        </th>
      );
    },
    td({ children, ...props }) {
      return (
        <td
          className="px-4 py-2.5 secondary-color-text opacity-90 border-b border-dashed border-[rgb(var(--primary-text-rgb)_/_0.18)]"
          {...props}
        >
          {children}
        </td>
      );
    },
    img({ src, alt, ...props }) {
      return (
        <img
          src={src}
          alt={alt || ""}
          loading="lazy"
          className="mg-img my-6 max-w-full h-auto mx-auto block"
          {...props}
        />
      );
    },
    strong({ children, ...props }) {
      return (
        <strong className="font-bold secondary-color-text" {...props}>
          {children}
        </strong>
      );
    },
    em({ children, ...props }) {
      return (
        <em className="italic secondary-color-text" {...props}>
          {children}
        </em>
      );
    },
    del({ children, ...props }) {
      return (
        <del className="line-through secondary-color-text opacity-65" {...props}>
          {children}
        </del>
      );
    },
    input({ ...props }: any) {
      if (props.type === "checkbox") {
        return (
          <input
            type="checkbox"
            disabled
            className="mr-2 cursor-default accent-current"
            {...props}
          />
        );
      }
      return <input {...props} />;
    },
  };

  return (
    <div className={`md-body ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw]}
        components={components}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
