"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import toast from "react-hot-toast";
import {
  FaBold,
  FaItalic,
  FaHeading,
  FaLink,
  FaImage,
  FaCode,
  FaFileCode,
  FaQuoteLeft,
  FaListUl,
  FaListOl,
  FaTable,
  FaMinus,
  FaExpand,
  FaCompress,
  FaColumns,
  FaPen,
  FaEye,
  FaSpinner,
} from "react-icons/fa";
import { MarkdownRenderer } from "@/components/blog/MarkdownRenderer";
import { uploadToImageKit } from "@/lib/image-uploads";

type EditorMode = "write" | "split" | "preview";

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** Called when the user presses Cmd/Ctrl+S inside the editor */
  onSaveShortcut?: () => void;
}

interface ToolbarButton {
  label: string;
  shortcut?: string;
  icon: React.ReactNode;
  prefix: string;
  suffix: string;
  block?: "line" | "block";
}

const TOOLBAR_BUTTONS: ToolbarButton[] = [
  { label: "Bold", shortcut: "⌘B", icon: <FaBold size={12} />, prefix: "**", suffix: "**" },
  { label: "Italic", shortcut: "⌘I", icon: <FaItalic size={12} />, prefix: "*", suffix: "*" },
  { label: "Heading", icon: <FaHeading size={12} />, prefix: "## ", suffix: "", block: "line" },
  { label: "Link", shortcut: "⌘K", icon: <FaLink size={12} />, prefix: "[", suffix: "](https://)" },
  { label: "Inline code", shortcut: "⌘E", icon: <FaCode size={13} />, prefix: "`", suffix: "`" },
  {
    label: "Go code block",
    icon: <FaFileCode size={12} />,
    prefix: "```go\n",
    suffix: "\n```",
    block: "block",
  },
  {
    label: "Callout / Quote",
    icon: <FaQuoteLeft size={12} />,
    prefix: "> **Note:** ",
    suffix: "",
    block: "line",
  },
  { label: "Bullet list", icon: <FaListUl size={12} />, prefix: "- ", suffix: "", block: "line" },
  { label: "Numbered list", icon: <FaListOl size={12} />, prefix: "1. ", suffix: "", block: "line" },
  {
    label: "Table",
    icon: <FaTable size={12} />,
    prefix: "| Column A | Column B |\n| --- | --- |\n| ",
    suffix: " |  |",
    block: "block",
  },
  { label: "Divider", icon: <FaMinus size={12} />, prefix: "\n---\n", suffix: "" },
];

export function MarkdownEditor({
  value,
  onChange,
  placeholder = "Write your markdown here... Paste or drop images directly.",
  onSaveShortcut,
}: MarkdownEditorProps) {
  const [mode, setMode] = useState<EditorMode>("write");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadingCount, setUploadingCount] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const latestValueRef = useRef(value);
  latestValueRef.current = value;

  // Escape exits fullscreen
  useEffect(() => {
    if (!isFullscreen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsFullscreen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isFullscreen]);

  const stats = useMemo(() => {
    const clean = value
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/[#*`>_~[\]()!-]/g, " ")
      .trim();
    const words = clean ? clean.split(/\s+/).filter(Boolean).length : 0;
    const chars = value.length;
    const mins = words ? Math.max(1, Math.round(words / 200)) : 0;
    return { words, chars, mins };
  }, [value]);

  const insertMarkdown = useCallback(
    (btn: ToolbarButton) => {
      const textarea = textareaRef.current;
      if (!textarea) return;

      const current = latestValueRef.current;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const selectedText = current.substring(start, end);
      let before = current.substring(0, start);
      const after = current.substring(end);

      if ((btn.block === "line" || btn.block === "block") && before.length > 0 && !before.endsWith("\n")) {
        before += "\n";
      }

      const insertion = selectedText
        ? `${btn.prefix}${selectedText}${btn.suffix}`
        : `${btn.prefix}${btn.suffix}`;

      const nextValue = before + insertion + after;
      onChange(nextValue);

      requestAnimationFrame(() => {
        textarea.focus();
        const cursorPos = before.length + insertion.length;
        if (selectedText) {
          textarea.selectionStart = before.length + btn.prefix.length;
          textarea.selectionEnd = cursorPos - btn.suffix.length;
        } else {
          textarea.selectionStart = textarea.selectionEnd = before.length + btn.prefix.length;
        }
      });
    },
    [onChange]
  );

  const handleImageFiles = useCallback(
    async (files: FileList | File[]) => {
      const imageFiles = Array.from(files).filter((f) => f.type.startsWith("image/"));
      if (imageFiles.length === 0) return;

      const textarea = textareaRef.current;
      const start = textarea?.selectionStart ?? latestValueRef.current.length;
      const end = textarea?.selectionEnd ?? latestValueRef.current.length;

      for (const file of imageFiles) {
        const cleanName = file.name.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ") || "image";
        const token = `![Uploading ${cleanName}...](uploading-${Date.now()})`;

        const current = latestValueRef.current;
        const prefix = start > 0 && !current.slice(0, start).endsWith("\n") ? "\n" : "";
        const inserted = `${prefix}${token}\n`;
        const withPlaceholder = current.slice(0, start) + inserted + current.slice(end);
        latestValueRef.current = withPlaceholder;
        onChange(withPlaceholder);

        setUploadingCount((c) => c + 1);
        try {
          const url = await uploadToImageKit(file);
          const replaced = latestValueRef.current.replace(token, `![${cleanName}](${url})`);
          latestValueRef.current = replaced;
          onChange(replaced);
          toast.success(`Inserted ${cleanName}`);
        } catch (err) {
          console.error("Image upload failed:", err);
          const cleaned = latestValueRef.current.replace(token, "");
          latestValueRef.current = cleaned;
          onChange(cleaned);
          toast.error("Image upload failed");
        } finally {
          setUploadingCount((c) => Math.max(0, c - 1));
        }
      }
    },
    [onChange]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const mod = e.metaKey || e.ctrlKey;

    if (mod && e.key.toLowerCase() === "s") {
      e.preventDefault();
      onSaveShortcut?.();
      return;
    }
    if (mod && e.key.toLowerCase() === "b") {
      e.preventDefault();
      insertMarkdown(TOOLBAR_BUTTONS[0]);
      return;
    }
    if (mod && e.key.toLowerCase() === "i") {
      e.preventDefault();
      insertMarkdown(TOOLBAR_BUTTONS[1]);
      return;
    }
    if (mod && e.key.toLowerCase() === "k") {
      e.preventDefault();
      insertMarkdown(TOOLBAR_BUTTONS[3]);
      return;
    }
    if (mod && e.key.toLowerCase() === "e") {
      e.preventDefault();
      insertMarkdown(TOOLBAR_BUTTONS[4]);
      return;
    }

    // Tab / Shift+Tab indentation inside textarea
    if (e.key === "Tab") {
      e.preventDefault();
      const textarea = e.currentTarget;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;

      if (start === end && !e.shiftKey) {
        const next = value.slice(0, start) + "  " + value.slice(end);
        onChange(next);
        requestAnimationFrame(() => {
          textarea.selectionStart = textarea.selectionEnd = start + 2;
        });
        return;
      }

      const lineStart = value.lastIndexOf("\n", start - 1) + 1;
      const block = value.slice(lineStart, end);
      const lines = block.split("\n");
      const updated = e.shiftKey
        ? lines.map((l) => (l.startsWith("  ") ? l.slice(2) : l.startsWith("\t") ? l.slice(1) : l))
        : lines.map((l) => `  ${l}`);
      const joined = updated.join("\n");
      const next = value.slice(0, lineStart) + joined + value.slice(end);
      onChange(next);
      requestAnimationFrame(() => {
        textarea.selectionStart = lineStart;
        textarea.selectionEnd = lineStart + joined.length;
      });
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.files;
    if (items && items.length > 0 && Array.from(items).some((f) => f.type.startsWith("image/"))) {
      e.preventDefault();
      handleImageFiles(items);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLTextAreaElement>) => {
    setIsDragging(false);
    const files = e.dataTransfer?.files;
    if (files && files.length > 0 && Array.from(files).some((f) => f.type.startsWith("image/"))) {
      e.preventDefault();
      handleImageFiles(files);
    }
  };

  const paneHeight = isFullscreen ? "flex-1 min-h-0" : "min-h-[540px] max-h-[680px]";

  const editorBody = (
    <div
      className={`w-full rounded-[4px] border-2 border-[rgb(var(--primary-text-rgb)_/_0.8)] primary-color-bg overflow-hidden flex flex-col ${
        isFullscreen ? "flex-1 min-h-0" : ""
      }`}
    >
      {/* Top control bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 border-b-2 border-dashed border-[rgb(var(--primary-text-rgb)_/_0.22)] bg-[rgb(var(--primary-text-rgb)_/_0.03)]">
        <div className="flex items-center gap-1.5">
          {(
            [
              { key: "write", label: "Write", icon: <FaPen size={11} /> },
              { key: "split", label: "Split", icon: <FaColumns size={11} /> },
              { key: "preview", label: "Preview", icon: <FaEye size={11} /> },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setMode(tab.key)}
              className={`mg-chip !py-1 !px-3 !text-xs ${mode === tab.key ? "is-on" : ""}`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {uploadingCount > 0 && (
            <span className="inline-flex items-center gap-1.5 text-xs font-mono secondary-color-text opacity-75">
              <FaSpinner className="animate-spin" size={11} />
              Uploading image...
            </span>
          )}
          <button
            type="button"
            onClick={() => setIsFullscreen((f) => !f)}
            className="mg-nav-btn !h-8 px-2.5 text-xs"
            title={isFullscreen ? "Exit fullscreen (Esc)" : "Fullscreen writing mode"}
          >
            {isFullscreen ? <FaCompress size={11} /> : <FaExpand size={11} />}
            <span className="hidden sm:inline">{isFullscreen ? "Exit" : "Focus"}</span>
          </button>
        </div>
      </div>

      {/* Formatting toolbar */}
      {mode !== "preview" && (
        <div className="flex flex-wrap items-center gap-1 px-2.5 py-2 border-b border-[rgb(var(--primary-text-rgb)_/_0.18)] bg-[rgb(var(--primary-text-rgb)_/_0.02)]">
          {TOOLBAR_BUTTONS.map((btn) => (
            <button
              key={btn.label}
              type="button"
              onClick={() => insertMarkdown(btn)}
              title={btn.shortcut ? `${btn.label} (${btn.shortcut})` : btn.label}
              aria-label={btn.label}
              className="w-8 h-8 rounded-[3px] flex items-center justify-center secondary-color-text opacity-75 hover:opacity-100 hover:bg-[rgb(var(--primary-text-rgb)_/_0.1)] transition-colors"
            >
              {btn.icon}
            </button>
          ))}

          <span
            aria-hidden="true"
            className="mx-1 h-4 w-[1px] bg-[rgb(var(--primary-text-rgb)_/_0.2)]"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Upload & insert image (or paste/drop directly)"
            aria-label="Upload image"
            className="h-8 px-2.5 rounded-[3px] inline-flex items-center gap-1.5 text-xs font-heading font-semibold secondary-color-text opacity-80 hover:opacity-100 hover:bg-[rgb(var(--primary-text-rgb)_/_0.1)] transition-colors"
          >
            <FaImage size={12} />
            <span className="hidden sm:inline">Image</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files) handleImageFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </div>
      )}

      {/* Editor & Preview panes */}
      <div
        className={`flex-1 min-h-0 grid ${
          mode === "split" ? "grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-dashed divide-[rgb(var(--primary-text-rgb)_/_0.25)]" : "grid-cols-1"
        }`}
      >
        {mode !== "preview" && (
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            placeholder={placeholder}
            className={`w-full p-4 sm:p-5 bg-transparent secondary-color-text placeholder:text-secondary-color/40 focus:outline-none font-mono text-sm leading-relaxed resize-y ${paneHeight} ${
              isDragging ? "ring-2 ring-inset ring-[rgb(var(--primary-text-rgb)_/_0.75)] bg-[rgb(var(--primary-text-rgb)_/_0.05)]" : ""
            }`}
          />
        )}

        {mode !== "write" && (
          <div className={`w-full p-5 sm:p-6 overflow-y-auto ${paneHeight}`}>
            {value.trim() ? (
              <MarkdownRenderer content={value} />
            ) : (
              <p className="secondary-color-text opacity-45 text-sm text-center py-20 font-mono">
                Nothing to preview yet. Start writing in Markdown.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Footer status bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 border-t border-dashed border-[rgb(var(--primary-text-rgb)_/_0.2)] bg-[rgb(var(--primary-text-rgb)_/_0.02)] text-[11px] font-mono secondary-color-text opacity-60">
        <div className="flex items-center gap-3">
          <span>{stats.words} words</span>
          <span>{stats.chars} chars</span>
          {stats.mins > 0 && <span>~{stats.mins} min read</span>}
        </div>
        <span className="hidden sm:inline">
          ⌘B bold · ⌘I italic · ⌘K link · ⌘S save · Paste/drop images
        </span>
      </div>
    </div>
  );

  if (isFullscreen) {
    return (
      <div className="fixed inset-0 z-50 primary-color-bg p-4 sm:p-6 flex flex-col">
        {editorBody}
      </div>
    );
  }

  return editorBody;
}
