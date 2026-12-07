"use client";

import { useEffect, useState } from "react";
import { fetchCollectionCached } from "@/lib/firestore-cache";
import { useLang } from "@/context/lang-context";

interface Milestone {
  id?: string;
  title?: string;
  date?: string; // "YYYY-MM-DD"
  description?: string;
  category?: string;
  techStack?: string[];
  architecture?: string;
  deleted?: boolean;
}

const formatDate = (dateStr: string) => {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
};

export default function TimelinePage() {
  const { lang } = useLang();
  const isVi = lang === "vi";
  const [milestones, setMilestones] = useState<Milestone[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState("all");

  useEffect(() => {
    const load = async () => {
      try {
        const docs = await fetchCollectionCached<Milestone>("timeline");
        setMilestones(docs.filter((m) => m.deleted !== true));
      } catch {
        setMilestones([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const visible = milestones ?? [];
  const categories = Array.from(
    new Set(visible.map((m) => m.category).filter(Boolean))
  ).sort() as string[];

  const filtered = visible
    .filter((m) => categoryFilter === "all" || m.category === categoryFilter)
    .sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));

  return (
    <main className="min-h-screen px-4 py-12">
      <div className="relative max-w-2xl mx-auto">
        {/* Header */}
        <div className="mg-head mb-12">
          <span className="mg-kana">歩み</span>
          <h1 className="secondary-color-text font-heading text-4xl font-bold mb-5">
            {isVi ? (
              <>
                <span className="mg-brush">Hành trình</span> của mình
              </>
            ) : (
              <>
                My <span className="mg-brush">Journey</span>
              </>
            )}
          </h1>
          <p className="secondary-color-text opacity-60 text-lg">
            {isVi ? "Những cột mốc đáng nhớ trên con đường mình đi." : "Milestones that shaped my path."}
          </p>
        </div>

        {loading ? (
          <p className="text-center secondary-color-text opacity-40 text-sm">
            Loading…
          </p>
        ) : (
          <>
            {/* Category filter */}
            {categories.length > 1 && (
              <div className="flex gap-2 flex-wrap justify-center mb-10">
                {["all", ...categories].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={`mg-chip ${categoryFilter === cat ? "is-on" : ""}`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}

            {filtered.length === 0 ? (
              <p className="text-center secondary-color-text opacity-40 text-lg">
                No milestones in this category yet.
              </p>
            ) : (
              <div className="relative">
                {/* vertical line */}
                <div className="absolute left-[7px] top-1 bottom-1 w-px bg-[rgb(var(--primary-text-rgb)_/_0.15)]" />
                <ul>
                  {filtered.map((m, i) => (
                    <li
                      key={m.id ?? i}
                      className="group relative pl-8 pb-10 last:pb-0"
                    >
                      {/* dot */}
                      <span className="absolute left-[1px] top-1.5 w-[13px] h-[13px] rotate-45 border-2 border-[rgb(var(--primary-text-rgb))] bg-[var(--color-primary-bg)] transition-colors duration-300 group-hover:bg-[rgb(var(--primary-text-rgb))]" />
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="secondary-color-text opacity-50 text-xs font-medium uppercase tracking-wider">
                          {formatDate(m.date ?? "")}
                        </span>
                        {m.category && (
                          <span className="mg-caption !text-[10px]">
                            {m.category}
                          </span>
                        )}
                      </div>
                      <h3 className="secondary-color-text font-heading font-semibold text-lg mb-1">
                        {m.title}
                      </h3>
                      {m.description && (
                        <p className="secondary-color-text opacity-70 text-sm leading-relaxed">
                          {m.description}
                        </p>
                      )}
                      {m.techStack && m.techStack.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {m.techStack.map((t) => (
                            <span
                              key={t}
                              className="px-2 py-0.5 rounded-md bg-[rgb(var(--primary-text-rgb)_/_0.08)] border border-[rgb(var(--primary-text-rgb)_/_0.12)] secondary-color-text opacity-70 text-[11px] font-medium"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      )}
                      {m.architecture && (
                        <p className="mt-2 pl-3 border-l-2 border-[rgb(var(--primary-text-rgb)_/_0.2)] secondary-color-text opacity-55 text-xs leading-relaxed">
                          {m.architecture}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
