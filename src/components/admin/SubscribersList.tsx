"use client";

import { useEffect, useState, useMemo } from "react";
import { collection, deleteDoc, doc, getDocs } from "firebase/firestore";
import { db } from "@/firebase/config";
import toast from "react-hot-toast";
import { FaBell, FaCheck, FaCopy, FaSearch, FaTrash } from "react-icons/fa";
import { Button } from "@/components/ui/Button";
import { FilterButtonGroup } from "@/components/ui/Card";
import { useConfirm } from "@/components/ui/ConfirmDialog";

interface Subscriber {
  id: string;
  email: string;
  lang?: "en" | "vi";
  status?: "active" | "unsubscribed";
  subscribedAt?: string;
}

export function SubscribersList({ onCountChange }: { onCountChange?: () => void }) {
  const [items, setItems] = useState<Subscriber[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("Active");
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);
  const { confirm, dialog } = useConfirm();

  useEffect(() => {
    const load = async () => {
      try {
        const snap = await getDocs(collection(db, "subscribers"));
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Subscriber, "id">),
        }));
        list.sort(
          (a, b) =>
            new Date(b.subscribedAt || 0).getTime() -
            new Date(a.subscribedAt || 0).getTime()
        );
        setItems(list);
      } catch (err) {
        console.error("Error loading subscribers:", err);
        toast.error("Failed to load subscribers");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const activeSubscribers = useMemo(
    () => items.filter((s) => (s.status || "active") === "active"),
    [items]
  );

  const unsubscribedCount = items.length - activeSubscribers.length;

  const visible = useMemo(() => {
    const base =
      filter === "Active"
        ? activeSubscribers
        : filter === "Unsubscribed"
          ? items.filter((s) => s.status === "unsubscribed")
          : items;
    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter((s) => s.email?.toLowerCase().includes(q));
  }, [items, activeSubscribers, filter, query]);

  const handleCopyEmails = async () => {
    if (activeSubscribers.length === 0) return;
    try {
      await navigator.clipboard.writeText(activeSubscribers.map((s) => s.email).join(", "));
      setCopied(true);
      toast.success(`Copied ${activeSubscribers.length} active email(s)`);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy to clipboard");
    }
  };

  const handleDelete = async (sub: Subscriber) => {
    const ok = await confirm({
      title: "Remove subscriber?",
      message: `Remove ${sub.email} from your subscriber list?`,
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;

    try {
      await deleteDoc(doc(db, "subscribers", sub.id));
      setItems((prev) => prev.filter((x) => x.id !== sub.id));
      onCountChange?.();
      toast.success("Subscriber removed");
    } catch (err) {
      console.error("Failed to remove subscriber:", err);
      toast.error("Failed to remove subscriber");
    }
  };

  if (loading) {
    return <p className="secondary-color-text opacity-60 text-sm">Loading subscribers...</p>;
  }

  return (
    <div className="space-y-5">
      {/* Quick summary counts */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-[4px] border-2 border-[rgb(var(--primary-text-rgb)_/_0.45)] p-3.5 bg-[rgb(var(--primary-text-rgb)_/_0.03)]">
          <p className="text-xs font-heading secondary-color-text opacity-65">Active</p>
          <p className="font-mono text-2xl font-bold secondary-color-text mt-1 tabular-nums">
            {activeSubscribers.length}
          </p>
        </div>
        <div className="rounded-[4px] border-2 border-[rgb(var(--primary-text-rgb)_/_0.28)] p-3.5 bg-[rgb(var(--primary-text-rgb)_/_0.02)]">
          <p className="text-xs font-heading secondary-color-text opacity-65">Unsubscribed</p>
          <p className="font-mono text-2xl font-bold secondary-color-text opacity-70 mt-1 tabular-nums">
            {unsubscribedCount}
          </p>
        </div>
        <div className="rounded-[4px] border-2 border-[rgb(var(--primary-text-rgb)_/_0.28)] p-3.5 bg-[rgb(var(--primary-text-rgb)_/_0.02)]">
          <p className="text-xs font-heading secondary-color-text opacity-65">Total</p>
          <p className="font-mono text-2xl font-bold secondary-color-text mt-1 tabular-nums">
            {items.length}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterButtonGroup
          filters={["Active", "Unsubscribed", "All"]}
          activeFilter={filter}
          onFilterChange={setFilter}
        />

        <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end">
          <div className="relative flex-1 sm:w-56">
            <FaSearch
              size={11}
              className="absolute left-3 top-1/2 -translate-y-1/2 secondary-color-text opacity-45 pointer-events-none"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search email..."
              className="w-full pl-8 pr-3 py-1.5 text-xs border-2 border-[rgb(var(--primary-text-rgb)_/_0.35)] rounded-[4px] bg-[rgb(var(--primary-text-rgb)_/_0.04)] secondary-color-text placeholder:text-secondary-color/40 focus:outline-none focus:border-[rgb(var(--primary-text-rgb)_/_0.85)]"
            />
          </div>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={activeSubscribers.length === 0}
            onClick={handleCopyEmails}
            icon={copied ? <FaCheck size={11} /> : <FaCopy size={11} />}
          >
            {copied ? "Copied" : `Copy (${activeSubscribers.length})`}
          </Button>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="py-12 text-center border-2 border-dashed border-[rgb(var(--primary-text-rgb)_/_0.22)] rounded-[4px]">
          <FaBell className="mx-auto secondary-color-text opacity-35 mb-2" size={22} />
          <p className="secondary-color-text opacity-60 text-sm">
            No {filter.toLowerCase()} subscribers yet.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-dashed divide-[rgb(var(--primary-text-rgb)_/_0.18)] border-2 border-[rgb(var(--primary-text-rgb)_/_0.3)] rounded-[4px]">
          {visible.map((sub) => {
            const isActive = (sub.status || "active") === "active";
            return (
              <div
                key={sub.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="font-mono text-sm secondary-color-text truncate">
                    {sub.email}
                  </p>
                  <div className="flex items-center gap-2 mt-1 text-[11px] font-mono secondary-color-text opacity-55">
                    <span className="uppercase px-1.5 py-0.5 rounded-[2px] border border-[rgb(var(--primary-text-rgb)_/_0.35)]">
                      {sub.lang || "en"}
                    </span>
                    <span className={isActive ? "opacity-90" : "line-through opacity-60"}>
                      {isActive ? "active" : "unsubscribed"}
                    </span>
                    {sub.subscribedAt && (
                      <span>
                        / {new Date(sub.subscribedAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDelete(sub)}
                  aria-label={`Remove ${sub.email}`}
                  className="p-2 rounded-[4px] secondary-color-text opacity-55 hover:opacity-100 hover:bg-red-500/15 hover:text-red-400 transition-colors"
                >
                  <FaTrash size={12} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {dialog}
    </div>
  );
}
