"use client";

import { useEffect, useState, useMemo } from "react";
import { collection, deleteDoc, doc, getDocs } from "firebase/firestore";
import { db } from "@/firebase/config";
import toast from "react-hot-toast";
import { FaBell, FaCheck, FaCopy, FaTrash } from "react-icons/fa";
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

  const visible = useMemo(() => {
    if (filter === "Active") return activeSubscribers;
    if (filter === "Unsubscribed") {
      return items.filter((s) => s.status === "unsubscribed");
    }
    return items;
  }, [items, activeSubscribers, filter]);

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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterButtonGroup
          filters={["Active", "Unsubscribed", "All"]}
          activeFilter={filter}
          onFilterChange={setFilter}
        />

        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={activeSubscribers.length === 0}
          onClick={handleCopyEmails}
          icon={copied ? <FaCheck size={11} /> : <FaCopy size={11} />}
        >
          {copied ? "Copied" : `Copy active (${activeSubscribers.length})`}
        </Button>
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
