"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../../../firebase/config";
import Link from "next/link";
import { StatusBadge, BlogStatus } from "@/components/ui/StatusBadge";
import { TRANSLATIONS_ENABLED } from "@/lib/flags";
import {
  MarkdownRenderer,
  extractTocHeadings,
  type TocHeading,
} from "@/components/blog/MarkdownRenderer";
import { LanguageToggle } from "@/components/blog/LanguageToggle";
import { SubscribeBox } from "@/components/blog/SubscribeBox";
import { useLang } from "@/context/lang-context";

interface MyBlog {
  category: Array<string>;
  title: string;
  datetime: string;
  image: string;
  description: string;
  content: string;
  docId: string;
  prevState: null;
  readingTime?: string;
  status?: BlogStatus;
  titleVi?: string;
  descriptionVi?: string;
  contentVi?: string;
  readingTimeVi?: string;
}

function ReadingProgressBar() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const update = () => {
      const scrollable =
        document.documentElement.scrollHeight - window.innerHeight;
      if (scrollable <= 0) {
        setProgress(0);
        return;
      }
      setProgress(Math.min(100, Math.max(0, (window.scrollY / scrollable) * 100)));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[3px] z-40 pointer-events-none bg-[rgb(var(--primary-text-rgb)_/_0.12)]"
    >
      <div
        className="h-full secondary-color-bg transition-[width] duration-75"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}

function TableOfContents({
  headings,
  activeId,
  label,
}: {
  headings: TocHeading[];
  activeId: string;
  label: string;
}) {
  if (headings.length < 2) return null;

  return (
    <nav aria-label={label} className="space-y-1.5">
      <p className="font-heading text-xs font-bold secondary-color-text opacity-60 mb-2.5">
        {label}
      </p>
      <ul className="space-y-1.5 border-l-2 border-dashed border-[rgb(var(--primary-text-rgb)_/_0.25)] pl-3">
        {headings.map((h) => {
          const isActive = activeId === h.id;
          return (
            <li key={h.id} className={h.level === 3 ? "pl-3" : ""}>
              <a
                href={`#${h.id}`}
                className={`block text-xs leading-snug transition-opacity ${
                  isActive
                    ? "secondary-color-text font-semibold opacity-100"
                    : "secondary-color-text opacity-55 hover:opacity-95"
                }`}
              >
                {h.text}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default function Page({ params }: { params: { id: string } }) {
  const [blog, setBlog] = useState<MyBlog | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { lang: langPref, setLang } = useLang();
  const [activeHeadingId, setActiveHeadingId] = useState<string>("");
  const [scrolledPastHeader, setScrolledPastHeader] = useState(false);

  const lang = TRANSLATIONS_ENABLED ? langPref : "en";
  const isVi = lang === "vi";

  useEffect(() => {
    const onScroll = () => setScrolledPastHeader(window.scrollY > 340);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    async function fetchBlog() {
      try {
        const blogDoc = await getDoc(doc(db, "blog", params.id));

        if (!blogDoc.exists()) {
          setError("Blog not found");
          return;
        }

        const blogData = {
          docId: blogDoc.id,
          ...blogDoc.data(),
        } as MyBlog;

        setBlog(blogData);
      } catch (err) {
        setError("Failed to fetch blog");
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    }

    fetchBlog();
  }, [params.id]);

  const hasEnContent = Boolean(blog?.content?.trim());
  const hasViContent = Boolean(blog?.contentVi?.trim());
  const isMissingLangContent =
    Boolean(blog) &&
    TRANSLATIONS_ENABLED &&
    (lang === "vi" ? !hasViContent : !hasEnContent);

  const displayContent = !blog || isMissingLangContent
    ? ""
    : (lang === "vi" ? blog.contentVi : blog.content) || "";

  const headings = useMemo(() => extractTocHeadings(displayContent), [displayContent]);

  // Highlight whichever heading is currently in view
  useEffect(() => {
    if (headings.length < 2) return;
    const onScroll = () => {
      let current = headings[0]?.id || "";
      for (const h of headings) {
        const el = document.getElementById(h.id);
        if (el && el.getBoundingClientRect().top <= 130) {
          current = h.id;
        }
      }
      setActiveHeadingId(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [headings]);

  if (isLoading)
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="animate-pulse space-y-8">
          <div className="flex gap-2">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-6 w-20 bg-current opacity-20 rounded-full secondary-color-text"
              />
            ))}
          </div>

          <div className="space-y-3">
            <div className="h-10 w-3/4 bg-current opacity-20 rounded-lg secondary-color-text" />
            <div className="h-4 w-32 bg-current opacity-20 rounded secondary-color-text" />
          </div>

          <div className="aspect-w-16 aspect-h-9 bg-current opacity-20 rounded-xl secondary-color-text" />

          <div className="space-y-4">
            <div className="h-4 bg-current opacity-20 rounded w-full secondary-color-text" />
            <div className="h-4 bg-current opacity-20 rounded w-5/6 secondary-color-text" />
            <div className="h-4 bg-current opacity-20 rounded w-4/6 secondary-color-text" />
          </div>
        </div>
      </div>
    );

  if (error || !blog) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center gap-5 px-4">
        <p className="secondary-color-text opacity-70 text-lg">
          This article could not be found.
        </p>
        <Link href="/" className="mg-btn">
          Back to all articles
        </Link>
      </main>
    );
  }

  const displayTitle =
    lang === "vi" && blog.titleVi?.trim() ? blog.titleVi : blog.title;
  const displayDescription =
    lang === "vi" && blog.descriptionVi?.trim()
      ? blog.descriptionVi
      : blog.description;
  const displayReadingTime =
    lang === "vi" && blog.readingTimeVi?.trim()
      ? blog.readingTimeVi
      : blog.readingTime;
  const showToc = !isMissingLangContent && headings.length >= 2;

  return (
    <>
      <ReadingProgressBar />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <div
          className={
            showToc
              ? "grid grid-cols-1 xl:grid-cols-[minmax(0,700px)_210px] justify-center gap-12 items-start"
              : "max-w-[700px] mx-auto"
          }
        >
          <div className="min-w-0 max-w-[700px] w-full mx-auto">
            <header className="mb-6">
              <div className="flex flex-wrap gap-2 mb-4">
                {blog.category.map((item, index) => (
                  <div key={index} className="mg-caption">
                    {item}
                  </div>
                ))}
              </div>

              <h1 className="text-3xl sm:text-4xl font-heading font-bold leading-[1.22] sm:leading-[1.22] mb-4 secondary-color-text">
                {displayTitle}{" "}
                {blog.status && blog.status !== "published" && (
                  <StatusBadge status={blog.status} />
                )}
              </h1>

              <div className="flex items-center justify-between flex-wrap gap-3">
                <time className="secondary-color-text opacity-70 text-xs sm:text-sm font-mono">
                  {new Date(blog.datetime).toLocaleDateString(isVi ? "vi-VN" : "en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                  {blog.readingTime && (
                    <span> / {isVi ? `${displayReadingTime} đọc` : `${displayReadingTime} read`}</span>
                  )}
                </time>

                {TRANSLATIONS_ENABLED && (
                  <LanguageToggle lang={lang} onChange={setLang} variant="full" />
                )}
              </div>

              <p className="mt-4">
                <span className="mg-stamp">
                  {isVi ? "100% do Worty tự viết" : "100% human-written by Worty"}
                </span>
              </p>
            </header>

            <div className="my-7 w-full">
              <div className="aspect-video max-h-[400px] w-full relative overflow-hidden mg-panel mg-static">
                <Image
                  src={blog.image}
                  fill
                  priority
                  quality={95}
                  className="object-cover"
                  alt={displayTitle}
                />
              </div>
            </div>

            {/* Mobile / Tablet collapsible TOC */}
            {showToc && (
              <details className="xl:hidden mb-8 rounded-[4px] border-2 border-[rgb(var(--primary-text-rgb)_/_0.4)] primary-color-bg p-4">
                <summary className="cursor-pointer font-heading text-sm font-bold secondary-color-text select-none">
                  {isVi ? `Mục lục (${headings.length})` : `Table of contents (${headings.length})`}
                </summary>
                <div className="mt-3 pt-3 border-t border-dashed border-[rgb(var(--primary-text-rgb)_/_0.2)]">
                  <TableOfContents
                    headings={headings}
                    activeId={activeHeadingId}
                    label={isVi ? "Mục lục" : "On this page"}
                  />
                </div>
              </details>
            )}

            <article className="max-w-none w-full">
              {isMissingLangContent ? (
                <div className="my-10 mg-panel mg-static px-6 py-10 text-center space-y-4">
                  <p className="font-heading text-xl font-bold secondary-color-text">
                    {lang === "vi"
                      ? "Vietnamese version is coming soon"
                      : "English version is coming soon"}
                  </p>
                  <p className="text-sm secondary-color-text opacity-65 max-w-md mx-auto">
                    {lang === "vi"
                      ? "This article hasn't been translated into Vietnamese yet."
                      : "This article hasn't been translated into English yet."}
                  </p>
                  {lang === "vi" && hasEnContent && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => setLang("en")}
                        className="mg-btn mg-btn-ink"
                      >
                        Read in English
                      </button>
                    </div>
                  )}
                  {lang === "en" && hasViContent && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => setLang("vi")}
                        className="mg-btn mg-btn-ink"
                      >
                        Đọc bản Tiếng Việt
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <p className="text-lg secondary-color-text italic text-center my-8 opacity-80">
                    {displayDescription}
                  </p>
                  <MarkdownRenderer content={displayContent} />
                </>
              )}
            </article>

            <SubscribeBox defaultLang={lang} className="mt-12" />

            <div className="mt-8 mb-8 mx-auto max-w-xl text-center mg-panel mg-static px-6 py-8">
              <span className="mg-end secondary-color-text">おわり</span>
              <h3 className="text-xl font-heading font-semibold secondary-color-text mb-3">
                {isVi ? "Bạn thấy bài viết này hữu ích chứ?" : "Did you enjoy this article?"}
              </h3>
              <p className="mb-6 secondary-color-text opacity-80 text-sm sm:text-base">
                {isVi
                  ? "Nếu bài viết giúp ích cho bạn, bạn có thể ủng hộ mình một ly cà phê nhé!"
                  : "If you found this content helpful, consider supporting my work!"}
              </p>
              <Link href="/support" className="mg-btn mg-btn-ink">
                {isVi ? "Ủng hộ mình" : "Support My Work"}
              </Link>
            </div>
          </div>

          {/* Desktop sticky TOC */}
          {showToc && (
            <aside className="hidden xl:block sticky top-24 pt-2">
              <TableOfContents
                headings={headings}
                activeId={activeHeadingId}
                label={isVi ? "Mục lục" : "On this page"}
              />
            </aside>
          )}
        </div>
      </div>

      {/* Mid-article floating language switcher — appears only after scrolling past the header */}
      {TRANSLATIONS_ENABLED && scrolledPastHeader && (
        <div className="fixed bottom-6 right-6 z-30 animate-mascot-pop">
          <LanguageToggle lang={lang} onChange={setLang} variant="compact" />
        </div>
      )}
    </>
  );
}
