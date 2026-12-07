"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { MarkdownEditor } from "./MarkdownEditor";
import { ImageUpload } from "./ImageUpload";
import { Button } from "@/components/ui/Button";
import { FormInput, FormSelect, Switch } from "@/components/ui/FormInput";
import { BlogStatus } from "@/components/ui/StatusBadge";
import { MarkdownGuide } from "./MarkdownGuide";
import toast from "react-hot-toast";
import { collection, addDoc, updateDoc, doc, getDocs } from "firebase/firestore";
import { db } from "@/firebase/config";
import { useAuth } from "@/context/auth-context";
import { invalidateCollectionCache } from "@/lib/firestore-cache";
import { isPendingImageUpload, resolvePendingImageUploads } from "@/lib/image-uploads";
import { FaCheckCircle, FaHistory, FaTrash } from "react-icons/fa";

interface BlogFormProps {
  initialData?: {
    docId?: string;
    title: string;
    description: string;
    content: string;
    image: string;
    category: string[];
    datetime: string;
    readingTime?: string;
    status?: BlogStatus;
    titleVi?: string;
    descriptionVi?: string;
    contentVi?: string;
    readingTimeVi?: string;
  };
  onSuccess?: () => void;
  onDirtyChange?: (dirty: boolean) => void;
}

const STATUS_OPTIONS: Array<{ value: BlogStatus; label: string }> = [
  { value: "published", label: "Published" },
  { value: "draft", label: "Draft" },
  { value: "in-progress", label: "In Progress" },
  { value: "archived", label: "Archived" },
];

type LanguageTab = "en" | "vi";

interface FormState {
  title: string;
  description: string;
  content: string;
  image: string;
  category: string;
  readingTime: string;
  status: BlogStatus;
  titleVi: string;
  descriptionVi: string;
  contentVi: string;
  readingTimeVi: string;
}

interface AutosavePayload {
  data: FormState;
  savedAt: string;
}

const defaultValues: FormState = {
  title: "",
  description: "",
  content: "",
  image: "",
  category: "",
  readingTime: "",
  status: "draft",
  titleVi: "",
  descriptionVi: "",
  contentVi: "",
  readingTimeVi: "",
};

function buildInitialForm(initialData?: BlogFormProps["initialData"]): FormState {
  if (!initialData) return { ...defaultValues };
  return {
    title: initialData.title || "",
    description: initialData.description || "",
    content: initialData.content || "",
    image: initialData.image || "",
    category: initialData.category?.join(", ") || "",
    readingTime: initialData.readingTime || "",
    status: initialData.status || "draft",
    titleVi: initialData.titleVi || "",
    descriptionVi: initialData.descriptionVi || "",
    contentVi: initialData.contentVi || "",
    readingTimeVi: initialData.readingTimeVi || "",
  };
}

/** Rough reading time (200 wpm) computed from markdown word count */
const computeReadingTime = (markdown: string) => {
  const words = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[#*`>_~[\]()!-]/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
  if (!words) return "";
  return `${Math.max(1, Math.round(words / 200))} min`;
};

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function BlogForm({ initialData, onSuccess, onDirtyChange }: BlogFormProps) {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [notifySubscribers, setNotifySubscribers] = useState(false);
  const [activeSubscriberCount, setActiveSubscriberCount] = useState<number | null>(null);
  const [langTab, setLangTab] = useState<LanguageTab>("en");
  const [readingTimeTouched, setReadingTimeTouched] = useState({
    en: Boolean(initialData?.readingTime),
    vi: Boolean(initialData?.readingTimeVi),
  });

  const autosaveKey = `worty-blog-autosave-${initialData?.docId || "new"}`;
  const initialForm = buildInitialForm(initialData);
  const [form, setForm] = useState<FormState>(initialForm);
  const pristineRef = useRef<string>(JSON.stringify(initialForm));
  const formRef = useRef<FormState>(form);
  formRef.current = form;

  const [lastAutosavedAt, setLastAutosavedAt] = useState<string | null>(null);
  const [recoverableDraft, setRecoverableDraft] = useState<AutosavePayload | null>(null);
  const formElementRef = useRef<HTMLFormElement>(null);

  const isDirty = JSON.stringify(form) !== pristineRef.current;
  const isDirtyRef = useRef(isDirty);
  isDirtyRef.current = isDirty;

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  // Load active subscriber count when post status is "published"
  useEffect(() => {
    if (form.status !== "published") {
      setNotifySubscribers(false);
      return;
    }
    let cancelled = false;
    getDocs(collection(db, "subscribers"))
      .then((snap) => {
        if (cancelled) return;
        const count = snap.docs.filter(
          (d) => (d.data().status || "active") === "active"
        ).length;
        setActiveSubscriberCount(count);
      })
      .catch(() => {
        if (!cancelled) setActiveSubscriberCount(null);
      });
    return () => {
      cancelled = true;
    };
  }, [form.status]);

  // Reset form when switching which post is being edited
  useEffect(() => {
    const next = buildInitialForm(initialData);
    setForm(next);
    pristineRef.current = JSON.stringify(next);
    setLastAutosavedAt(null);
    setReadingTimeTouched({
      en: Boolean(initialData?.readingTime),
      vi: Boolean(initialData?.readingTimeVi),
    });

    // Check for an unsaved local draft (e.g. after power loss or browser crash)
    try {
      const raw = localStorage.getItem(autosaveKey);
      if (raw) {
        const parsed = JSON.parse(raw) as AutosavePayload;
        if (parsed?.data && JSON.stringify(parsed.data) !== JSON.stringify(next)) {
          const hasAnyText = Boolean(
            parsed.data.title?.trim() ||
              parsed.data.description?.trim() ||
              parsed.data.content?.trim() ||
              parsed.data.titleVi?.trim() ||
              parsed.data.contentVi?.trim()
          );
          if (hasAnyText) {
            setRecoverableDraft(parsed);
            return;
          }
        }
      }
    } catch {
      // ignore corrupted localStorage entry
    }
    setRecoverableDraft(null);
  }, [initialData, autosaveKey]);

  // Write the whole form snapshot to localStorage safely
  const flushAutosave = useCallback(() => {
    if (!isDirtyRef.current) return;
    try {
      const current = formRef.current;
      // Pending File markers cannot survive a power outage; preserve any existing saved URL instead
      const safeImage = isPendingImageUpload(current.image)
        ? initialData?.image || ""
        : current.image;
      const payload: AutosavePayload = {
        data: { ...current, image: safeImage },
        savedAt: new Date().toISOString(),
      };
      localStorage.setItem(autosaveKey, JSON.stringify(payload));
      setLastAutosavedAt(payload.savedAt);
    } catch {
      // storage quota full or unavailable
    }
  }, [autosaveKey, initialData?.image]);

  // Fast debounced autosave (800ms after typing)
  useEffect(() => {
    if (!isDirty) return;
    const timer = window.setTimeout(flushAutosave, 800);
    return () => window.clearTimeout(timer);
  }, [form, isDirty, flushAutosave]);

  // Immediate synchronous flush on tab hide / page unload so sudden shutdowns lose nothing
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flushAutosave();
    };
    const onPageHide = () => flushAutosave();

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("beforeunload", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("beforeunload", onPageHide);
    };
  }, [flushAutosave]);

  const handleRestoreDraft = () => {
    if (!recoverableDraft) return;
    setForm(recoverableDraft.data);
    setLastAutosavedAt(recoverableDraft.savedAt);
    setRecoverableDraft(null);
    toast.success("Unsaved draft restored");
  };

  const handleDiscardDraft = () => {
    try {
      localStorage.removeItem(autosaveKey);
    } catch {
      // ignore
    }
    setRecoverableDraft(null);
    setLastAutosavedAt(null);
    toast("Discarded local draft");
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setForm((prev) => ({ ...prev, status: e.target.value as BlogStatus }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const requiredFields = ["title", "description", "content", "image", "category", "readingTime"] as const;
    const missingField = requiredFields.find((field) => !form[field]?.trim());

    if (missingField) {
      toast.error(`Please fill in ${missingField}`);
      return;
    }

    setIsLoading(true);
    try {
      const categories = form.category
        .split(",")
        .map((cat) => cat.trim())
        .filter((cat) => cat.length > 0);

      const blogData = {
        title: form.title.trim(),
        description: form.description.trim(),
        content: form.content.trim(),
        image: form.image.trim(),
        category: categories,
        readingTime: form.readingTime.trim(),
        status: form.status,
        datetime: initialData?.datetime || new Date().toISOString().split("T")[0],
        createdAt: initialData?.datetime || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        titleVi: form.titleVi.trim(),
        descriptionVi: form.descriptionVi.trim(),
        contentVi: form.contentVi.trim(),
        readingTimeVi: form.readingTimeVi.trim(),
      };

      let savedPostId = initialData?.docId || "";
      if (initialData?.docId) {
        await updateDoc(doc(db, "blog", initialData.docId), await resolvePendingImageUploads(blogData));
        toast.success("Blog updated!");
      } else {
        const docRef = await addDoc(collection(db, "blog"), await resolvePendingImageUploads(blogData));
        savedPostId = docRef.id;
        toast.success("Blog created!");
        setForm({ ...defaultValues });
      }

      // Optionally notify active subscribers when publishing
      if (notifySubscribers && form.status === "published" && savedPostId && user) {
        try {
          const snap = await getDocs(collection(db, "subscribers"));
          const subscribers = snap.docs
            .map((d) => d.data())
            .filter((s) => (s.status || "active") === "active" && s.email && s.unsubscribeToken)
            .map((s) => ({
              email: s.email as string,
              lang: (s.lang as "en" | "vi") || "en",
              unsubscribeToken: s.unsubscribeToken as string,
            }));

          if (subscribers.length > 0) {
            const idToken = await user.getIdToken();
            const res = await fetch("/api/notify-subscribers", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${idToken}`,
              },
              body: JSON.stringify({
                postId: savedPostId,
                title: blogData.title,
                description: blogData.description,
                readingTime: blogData.readingTime,
                titleVi: blogData.titleVi,
                descriptionVi: blogData.descriptionVi,
                readingTimeVi: blogData.readingTimeVi,
                subscribers,
              }),
            });
            const result = await res.json().catch(() => null);
            if (res.ok && result?.configured === false) {
              toast("Post saved! Add RESEND_API_KEY to .env to send notification emails.", {
                duration: 5000,
              });
            } else if (res.ok && result?.sent > 0) {
              toast.success(`Notified ${result.sent} subscriber(s) by email!`);
            } else if (!res.ok) {
              toast.error("Post saved, but email notification failed.");
            }
          }
        } catch (notifyErr) {
          console.error("Error notifying subscribers:", notifyErr);
          toast.error("Post saved, but email notification failed.");
        }
      }

      try {
        localStorage.removeItem(autosaveKey);
      } catch {
        // ignore
      }
      setLastAutosavedAt(null);
      setRecoverableDraft(null);
      invalidateCollectionCache("blog");
      onSuccess?.();
    } catch (error) {
      console.error("Error saving blog:", error);
      toast.error("Failed to save blog. Your local draft is still safe.");
    } finally {
      setIsLoading(false);
    }
  };

  const triggerSubmit = useCallback(() => {
    formElementRef.current?.requestSubmit();
  }, []);

  return (
    <form ref={formElementRef} onSubmit={handleSubmit} className="space-y-6">
      {/* Power-loss / Crash Recovery Banner */}
      {recoverableDraft && (
        <div className="rounded-[4px] border-2 border-[rgb(var(--primary-text-rgb)_/_0.85)] bg-[rgb(var(--primary-text-rgb)_/_0.07)] p-4 flex flex-wrap items-center justify-between gap-3 shadow-[3px_3px_0_rgb(var(--primary-text-rgb)_/_0.25)]">
          <div className="flex items-start gap-3 min-w-0">
            <FaHistory className="secondary-color-text mt-0.5 shrink-0" size={15} />
            <div className="min-w-0">
              <p className="font-heading font-bold text-sm secondary-color-text">
                Unsaved draft found from {formatDateTime(recoverableDraft.savedAt)}
              </p>
              {recoverableDraft.data.title && (
                <p className="text-xs font-mono secondary-color-text opacity-65 truncate mt-0.5">
                  &ldquo;{recoverableDraft.data.title}&rdquo;
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button type="button" size="sm" onClick={handleRestoreDraft}>
              Restore draft
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={handleDiscardDraft}
              icon={<FaTrash size={11} />}
            >
              Discard
            </Button>
          </div>
        </div>
      )}

      {/* Top row: Language Toggle + Live Autosave Indicator */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setLangTab("en")}
            className={`mg-chip !py-1 !px-3.5 ${langTab === "en" ? "is-on" : ""}`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => setLangTab("vi")}
            className={`mg-chip !py-1 !px-3.5 ${langTab === "vi" ? "is-on" : ""}`}
          >
            Tiếng Việt
          </button>
          {langTab === "vi" && (
            <span className="text-xs secondary-color-text opacity-50 ml-1">
              Optional — English shown as fallback
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-xs font-mono secondary-color-text opacity-65">
          {lastAutosavedAt ? (
            <>
              <FaCheckCircle size={11} className="opacity-80" />
              <span>Autosaved locally at {formatTime(lastAutosavedAt)}</span>
            </>
          ) : isDirty ? (
            <span>Saving local backup...</span>
          ) : (
            <span className="opacity-60">Autosave ready</span>
          )}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <FormSelect
          label="Status"
          name="status"
          value={form.status}
          onChange={handleStatusChange}
          options={STATUS_OPTIONS}
        />
        <FormInput
          label="Reading Time"
          name={langTab === "vi" ? "readingTimeVi" : "readingTime"}
          value={langTab === "vi" ? form.readingTimeVi : form.readingTime}
          onChange={(e) => {
            handleInputChange(e);
            setReadingTimeTouched((prev) => ({ ...prev, [langTab]: true }));
          }}
          placeholder="e.g., 5 min"
          required={langTab === "en"}
        />
      </div>
      <p className="text-xs secondary-color-text opacity-60 -mt-4">
        {form.status === "published"
          ? "This post will be visible to everyone"
          : form.status === "in-progress"
            ? "Readers will see this is still being worked on"
            : form.status === "draft"
              ? "This post is hidden from readers"
              : "This post is archived and won't appear in lists"}
      </p>

      <FormInput
        label={langTab === "vi" ? "Blog Title (Tiếng Việt)" : "Blog Title"}
        name={langTab === "vi" ? "titleVi" : "title"}
        value={langTab === "vi" ? form.titleVi : form.title}
        onChange={handleInputChange}
        placeholder={langTab === "vi" ? "Nhập tiêu đề..." : "Enter an engaging blog title..."}
        required={langTab === "en"}
      />

      <FormInput
        label={langTab === "vi" ? "Description (Tiếng Việt)" : "Description"}
        name={langTab === "vi" ? "descriptionVi" : "description"}
        value={langTab === "vi" ? form.descriptionVi : form.description}
        onChange={handleInputChange}
        placeholder={langTab === "vi" ? "Viết tóm tắt ngắn..." : "Write a brief summary (2-3 sentences)..."}
        required={langTab === "en"}
      />

      <ImageUpload
        value={form.image}
        onChange={(url) => setForm((prev) => ({ ...prev, image: url }))}
        label="Featured Image"
      />

      <FormInput
        label="Categories"
        name="category"
        value={form.category}
        onChange={handleInputChange}
        placeholder="e.g., Go, Distributed Systems, Architecture"
        required
      />
      <p className="text-xs secondary-color-text opacity-60 -mt-4">
        Separate multiple categories with commas
      </p>

      <div>
        <label className="block text-sm font-heading font-semibold secondary-color-text mb-2.5">
          Content (Markdown){langTab === "vi" ? " — Tiếng Việt" : ""}
        </label>
        <MarkdownEditor
          value={langTab === "vi" ? form.contentVi : form.content}
          onSaveShortcut={triggerSubmit}
          onChange={(content) => {
            const timeField = langTab === "vi" ? "readingTimeVi" : "readingTime";
            const contentField = langTab === "vi" ? "contentVi" : "content";
            setForm((prev) => ({
              ...prev,
              [contentField]: content,
              ...(readingTimeTouched[langTab]
                ? {}
                : { [timeField]: computeReadingTime(content) }),
            }));
          }}
        />
      </div>

      <MarkdownGuide />

      {form.status === "published" && (
        <Switch
          label="Notify subscribers by email"
          description={
            activeSubscriberCount === null
              ? "Send a notification email to active subscribers when saving"
              : activeSubscriberCount === 0
                ? "No active subscribers yet"
                : `Send a new-article email to ${activeSubscriberCount} active subscriber${activeSubscriberCount === 1 ? "" : "s"}`
          }
          checked={notifySubscribers}
          onChange={setNotifySubscribers}
          disabled={activeSubscriberCount === 0}
        />
      )}

      <Button type="submit" loading={isLoading} fullWidth size="lg">
        {initialData?.docId ? "Update blog post" : "Publish / Save blog post"}
      </Button>
    </form>
  );
}
