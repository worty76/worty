"use client";

import Link from "next/link";
import { fetchCollectionCached } from "@/lib/firestore-cache";
import { useEffect, useState, memo, useRef } from "react";
import { BlogCardSkeleton } from "@/components/blog/BlogCardSkeleton";
import { StatusBadge, BlogStatus } from "@/components/ui/StatusBadge";
import { usePagination } from "@/hooks/usePagination";
import { Pagination } from "@/components/ui/Pagination";
import { TRANSLATIONS_ENABLED } from "@/lib/flags";
import { annotate } from "rough-notation";
import { getThemeInkColor } from "@/components/ui/RoughMark";
import { useLang, type SiteLang as Lang } from "@/context/lang-context";

interface BlogPost {
  docId: string;
  title: string;
  description: string;
  datetime: string;
  readingTime?: string;
  status?: BlogStatus;
  deleted?: boolean;
  titleVi?: string;
  descriptionVi?: string;
  readingTimeVi?: string;
}

function formatDistance(dateString: string, lang: Lang): string {
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  const intervals: Array<[string, string, number]> = [
    ["year", "năm", 31536000],
    ["month", "tháng", 2592000],
    ["week", "tuần", 604800],
    ["day", "ngày", 86400],
    ["hour", "giờ", 3600],
    ["minute", "phút", 60],
  ];

  for (const [enUnit, viUnit, secondsInUnit] of intervals) {
    const interval = Math.floor(seconds / secondsInUnit);
    if (interval >= 1) {
      return lang === "vi"
        ? `Đăng ${interval} ${viUnit} trước`
        : `Posted ${interval} ${enUnit}${interval > 1 ? "s" : ""} ago`;
    }
  }
  return lang === "vi" ? "Vừa mới đăng" : "Posted just now";
}

const BlogCard = memo(({ post, lang }: { post: BlogPost; lang: Lang }) => {
  const { docId, title, datetime, readingTime, readingTimeVi, status, titleVi } = post;
  const hasVi = Boolean(titleVi);
  const displayTitle = (lang === "vi" && titleVi) ? titleVi : title;
  const displayReadingTime = (lang === "vi" && readingTimeVi) ? readingTimeVi : readingTime;

  const isPublished = status === "published";
  const titleRef = useRef<HTMLSpanElement>(null);
  const annotationRef = useRef<ReturnType<typeof annotate> | null>(null);

  useEffect(() => {
    return () => {
      if (annotationRef.current) {
        annotationRef.current.remove();
        annotationRef.current = null;
      }
    };
  }, []);

  const handleMouseEnter = () => {
    if (!titleRef.current) return;
    if (annotationRef.current) {
      annotationRef.current.remove();
      annotationRef.current = null;
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    annotationRef.current = annotate(titleRef.current, {
      type: "underline",
      color: getThemeInkColor(0.9),
      padding: 2,
      strokeWidth: 2,
      animationDuration: reduced ? 0 : 480,
      animate: !reduced,
    });

    annotationRef.current.show();
  };

  const handleMouseLeave = () => {
    if (annotationRef.current) {
      annotationRef.current.remove();
      annotationRef.current = null;
    }
  };

  const metaRow = (
    <div className="flex items-center flex-wrap gap-2.5 text-xs font-mono secondary-color-text opacity-55">
      <time dateTime={datetime}>{formatDistance(datetime, lang)}</time>
      {displayReadingTime && (
        <>
          <span aria-hidden="true" className="opacity-45">/</span>
          <span>{lang === "vi" ? `${displayReadingTime} đọc` : `${displayReadingTime} read`}</span>
        </>
      )}
      {TRANSLATIONS_ENABLED && hasVi && (
        <>
          <span aria-hidden="true" className="opacity-45">/</span>
          <span className="px-1.5 py-0.5 rounded-[2px] border border-[rgb(var(--primary-text-rgb)_/_0.4)] text-[10px] leading-none">
            EN · VI
          </span>
        </>
      )}
    </div>
  );

  return isPublished ? (
    <Link
      href={`/${docId}`}
      className="blog-row flex flex-col gap-1.5 py-4 first:pt-2 group"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <h3 className="article-title text-lg sm:text-xl font-heading font-semibold leading-snug secondary-color-text">
        <span ref={titleRef} className="inline">
          {displayTitle}
        </span>
      </h3>
      {metaRow}
    </Link>
  ) : (
    <div className="blog-row flex flex-col gap-1.5 py-4 first:pt-2 cursor-not-allowed opacity-70">
      <h3 className="article-title text-lg sm:text-xl font-heading font-semibold leading-snug secondary-color-text">
        <span ref={titleRef} className="inline">
          {displayTitle}
        </span>
        {status && (
          <span className="ml-2">
            <StatusBadge status={status} size="sm" />
          </span>
        )}
      </h3>
      {metaRow}
    </div>
  );
});

BlogCard.displayName = "BlogCard";

export default function Blog() {
  const { lang: prefLang } = useLang();
  const lang: Lang = TRANSLATIONS_ENABLED ? prefLang : "en";
  const [state, setState] = useState({
    posts: [] as BlogPost[],
    isLoading: true,
    error: null as string | null,
  });
  const { page, totalPages, paginatedItems: visiblePosts, setPage } = usePagination(
    state.posts,
    5
  );

  useEffect(() => {
    const fetchBlogs = async () => {
      try {
        const cached = await fetchCollectionCached<BlogPost & { id: string }>("blog");
        const blogsData = cached
          .map(({ id, ...data }) => ({ ...data, docId: id }) as BlogPost)
          .filter((post) => post.status !== "draft" && post.deleted !== true);

        setState((prev) => ({ ...prev, posts: blogsData, isLoading: false }));
      } catch (err) {
        console.error("Error fetching blogs:", err);
        setState((prev) => ({
          ...prev,
          error: "Failed to load blog posts",
          isLoading: false,
        }));
      }
    };

    fetchBlogs();
  }, []);

  if (state.isLoading) {
    return (
      <div className="w-full max-w-4xl px-4 py-12">
        <div className="flex flex-col gap-4">
          {[...Array(4)].map((_, index) => (
            <BlogCardSkeleton key={index} />
          ))}
        </div>
      </div>
    );
  }

  if (state.error) {
    return (
      <div className="w-full max-w-4xl px-4 py-12">
        <div className="text-red-500">{state.error}</div>
      </div>
    );
  }

  if (!state.posts.length) {
    return (
      <div className="w-full max-w-4xl px-4 py-12">
        <div className="secondary-color-text opacity-60">
          {lang === "vi" ? "Chưa có bài viết nào." : "No blog posts found."}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl py-2">
      <div className="blog-list flex flex-col divide-y divide-dashed divide-[rgb(var(--primary-text-rgb)_/_0.14)]">
        {visiblePosts.map((post) => (
          <BlogCard key={post.docId} post={post} lang={lang} />
        ))}
      </div>

      <Pagination
        page={page}
        totalPages={totalPages}
        onChange={(p) => {
          setPage(p);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        className="mt-8"
      />
    </div>
  );
}
