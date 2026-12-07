"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/Button";
import { FormInput, FormTextarea } from "@/components/ui/FormInput";
import { ImageUpload } from "./ImageUpload";
import toast from "react-hot-toast";
import { collection, addDoc, updateDoc, doc } from "firebase/firestore";
import { db } from "@/firebase/config";
import { invalidateCollectionCache } from "@/lib/firestore-cache";
import { resolvePendingImageUploads } from "@/lib/image-uploads";

type LanguageTab = "en" | "vi";

interface ProjectFormProps {
  initialData?: {
    docId?: string;
    title: string;
    description: string;
    techStack: string;
    imageUrl: string;
    githubUrl?: string;
    liveUrl?: string;
    order: number;
    featured: boolean;
    /** legacy field — old docs used a boolean instead of category */
    contributed?: boolean;
    category?: string;
    myRole?: string;
    contributions?: string;
    features?: string;
    stars?: number | string;
    installations?: number | string;
    titleVi?: string;
    descriptionVi?: string;
    whyItExists?: string;
    whyItExistsVi?: string;
    myRoleVi?: string;
    contributionsVi?: string;
    featuresVi?: string;
  };
  onSuccess?: () => void;
  onDirtyChange?: (dirty: boolean) => void;
}

const defaultValues = {
  title: "",
  description: "",
  whyItExists: "",
  techStack: "",
  imageUrl: "",
  githubUrl: "",
  liveUrl: "",
  order: 0,
  featured: false,
  category: "own",
  myRole: "",
  contributions: "",
  features: "",
  stars: "",
  installations: "",
  titleVi: "",
  descriptionVi: "",
  whyItExistsVi: "",
  myRoleVi: "",
  contributionsVi: "",
  featuresVi: "",
};

export function ProjectForm({ initialData, onSuccess, onDirtyChange }: ProjectFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [langTab, setLangTab] = useState<LanguageTab>("en");

  const initialValues = initialData
    ? {
        ...defaultValues,
        ...initialData,
        category: initialData.category ?? (initialData.contributed ? "contribute" : "own"),
      }
    : defaultValues;

  const [form, setForm] = useState(initialValues);
  const pristineRef = useRef(JSON.stringify(initialValues));
  const isDirty = JSON.stringify(form) !== pristineRef.current;

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    if (initialData) {
      const next = {
        ...defaultValues,
        ...initialData,
        category: initialData.category ?? (initialData.contributed ? "contribute" : "own"),
      };
      setForm(next);
      pristineRef.current = JSON.stringify(next);
    }
  }, [initialData]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.title.trim() || !form.description.trim()) {
      toast.error("Please fill in English title and description");
      return;
    }

    setIsLoading(true);
    try {
      const data = {
        title: form.title.trim(),
        description: form.description.trim(),
        whyItExists: form.whyItExists.trim(),
        techStack: form.techStack.trim(),
        imageUrl: form.imageUrl.trim(),
        githubUrl: form.githubUrl?.trim() || "",
        liveUrl: form.liveUrl?.trim() || "",
        order: Number(form.order) || 0,
        featured: form.featured,
        category: form.category,
        contributed: form.category === "contribute",
        myRole: form.myRole.trim(),
        contributions: form.contributions.split("\n").map((s) => s.trim()).filter(Boolean),
        features: form.features.split("\n").map((s) => s.trim()).filter(Boolean),
        stars: Number(form.stars) || 0,
        installations: Number(form.installations) || 0,
        titleVi: form.titleVi.trim(),
        descriptionVi: form.descriptionVi.trim(),
        whyItExistsVi: form.whyItExistsVi.trim(),
        myRoleVi: form.myRoleVi.trim(),
        contributionsVi: form.contributionsVi.split("\n").map((s) => s.trim()).filter(Boolean),
        featuresVi: form.featuresVi.split("\n").map((s) => s.trim()).filter(Boolean),
        updatedAt: new Date().toISOString(),
      };

      if (initialData?.docId) {
        await updateDoc(doc(db, "projects", initialData.docId), await resolvePendingImageUploads(data));
        toast.success("Project updated!");
      } else {
        await addDoc(collection(db, "projects"), {
          ...(await resolvePendingImageUploads(data)),
          createdAt: new Date().toISOString(),
        });
        toast.success("Project created!");
        setForm(defaultValues);
      }

      invalidateCollectionCache("projects");
      onSuccess?.();
    } catch (error) {
      console.error("Error saving project:", error);
      toast.error("Failed to save project. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Language toggle */}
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
            Optional (English shown as fallback)
          </span>
        )}
      </div>

      <FormInput
        label={langTab === "vi" ? "Project Title (Tiếng Việt)" : "Project Title"}
        name={langTab === "vi" ? "titleVi" : "title"}
        value={langTab === "vi" ? form.titleVi : form.title}
        onChange={handleChange}
        placeholder={langTab === "vi" ? "Tên dự án (để trống sẽ dùng tên tiếng Anh)" : "My Awesome Project"}
        required={langTab === "en"}
      />

      <FormTextarea
        label={langTab === "vi" ? "Description (Tiếng Việt)" : "Description"}
        name={langTab === "vi" ? "descriptionVi" : "description"}
        value={langTab === "vi" ? form.descriptionVi : form.description}
        onChange={handleChange}
        placeholder={langTab === "vi" ? "Mô tả ngắn về dự án..." : "A brief description of the project..."}
        required={langTab === "en"}
        rows={3}
      />

      <FormTextarea
        label={langTab === "vi" ? "Vì sao dự án này ra đời (Tiếng Việt)" : "Why it exists"}
        name={langTab === "vi" ? "whyItExistsVi" : "whyItExists"}
        value={langTab === "vi" ? form.whyItExistsVi : form.whyItExists}
        onChange={handleChange}
        placeholder={
          langTab === "vi"
            ? "Vấn đề thực tế, động lực hoặc câu chuyện khiến bạn tạo ra dự án này..."
            : "The problem, motivation, or story behind why you built this..."
        }
        rows={3}
      />

      <FormInput
        label="Tech Stack"
        name="techStack"
        value={form.techStack}
        onChange={handleChange}
        placeholder="Go, PostgreSQL, Docker"
      />
      <p className="text-xs secondary-color-text opacity-60 -mt-4">Separate with commas</p>

      <ImageUpload
        value={form.imageUrl}
        onChange={(url) => setForm((prev) => ({ ...prev, imageUrl: url }))}
        label="Project image"
      />

      <FormInput
        label="GitHub URL"
        name="githubUrl"
        value={form.githubUrl || ""}
        onChange={handleChange}
        placeholder="https://github.com/user/repo"
      />

      <FormInput
        label="Live Demo URL"
        name="liveUrl"
        value={form.liveUrl || ""}
        onChange={handleChange}
        placeholder="https://example.com"
      />

      {/* Project type */}
      <div>
        <label className="block text-sm font-heading font-semibold secondary-color-text mb-2">
          Project type
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { value: "own", label: "My own project", hint: "Something I built and maintain" },
            { value: "contribute", label: "Contribution", hint: "Work I did for a company or an existing product" },
          ].map((opt) => (
            <label
              key={opt.value}
              className={`flex items-start gap-3 p-3.5 rounded-[4px] border-2 cursor-pointer transition-colors ${
                form.category === opt.value
                  ? "border-[rgb(var(--primary-text-rgb)_/_0.85)] bg-[rgb(var(--primary-text-rgb)_/_0.07)] shadow-[3px_3px_0_rgb(var(--primary-text-rgb)_/_0.25)]"
                  : "border-[rgb(var(--primary-text-rgb)_/_0.25)] hover:border-[rgb(var(--primary-text-rgb)_/_0.5)]"
              }`}
            >
              <input
                type="radio"
                name="category"
                value={opt.value}
                checked={form.category === opt.value}
                onChange={handleChange}
                className="mt-0.5 w-4 h-4 accent-[rgb(var(--primary-text-rgb))]"
              />
              <span>
                <span className="block text-sm font-heading font-semibold secondary-color-text">
                  {opt.label}
                </span>
                <span className="block text-xs secondary-color-text opacity-60 mt-0.5">
                  {opt.hint}
                </span>
              </span>
            </label>
          ))}
        </div>
      </div>

      {form.category === "contribute" && (
        <FormInput
          label={langTab === "vi" ? "Your role (Tiếng Việt)" : "Your role"}
          name={langTab === "vi" ? "myRoleVi" : "myRole"}
          value={langTab === "vi" ? form.myRoleVi : form.myRole}
          onChange={handleChange}
          placeholder={langTab === "vi" ? "VD: Lập trình viên Backend" : "e.g., Backend Contributor"}
        />
      )}

      {form.category === "contribute" ? (
        <div>
          <FormTextarea
            label={
              langTab === "vi"
                ? "My contributions — Tiếng Việt (mỗi dòng 1 ý)"
                : "My contributions (one per line)"
            }
            name={langTab === "vi" ? "contributionsVi" : "contributions"}
            value={langTab === "vi" ? form.contributionsVi : form.contributions}
            onChange={handleChange}
            rows={4}
            placeholder={
              langTab === "vi"
                ? "Xây dựng service xác thực người dùng\nTối ưu truy vấn cơ sở dữ liệu"
                : "Implemented the authentication service\nOptimized database queries"
            }
          />
          <p className="text-xs secondary-color-text opacity-60 mt-1.5">
            Shown on the project page as a list
          </p>
        </div>
      ) : (
        <div>
          <FormTextarea
            label={
              langTab === "vi"
                ? "Key features — Tiếng Việt (mỗi dòng 1 ý)"
                : "Key features (one per line)"
            }
            name={langTab === "vi" ? "featuresVi" : "features"}
            value={langTab === "vi" ? form.featuresVi : form.features}
            onChange={handleChange}
            rows={4}
            placeholder={
              langTab === "vi"
                ? "Chat thời gian thực theo phòng\nHỗ trợ giao diện sáng / tối"
                : "Realtime chat with rooms\nDark mode support"
            }
          />
          <p className="text-xs secondary-color-text opacity-60 mt-1.5">
            Shown on the project page as a list
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <FormInput
          label="GitHub Stars"
          name="stars"
          type="number"
          value={String(form.stars)}
          onChange={handleChange}
          placeholder="0"
        />
        <FormInput
          label="Installations"
          name="installations"
          type="number"
          value={String(form.installations)}
          onChange={handleChange}
          placeholder="0"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <FormInput
          label="Order"
          name="order"
          type="number"
          value={String(form.order)}
          onChange={handleChange}
          placeholder="0"
        />

        <div className="flex items-end pb-3">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              name="featured"
              checked={form.featured}
              onChange={handleChange}
              className="w-4 h-4 rounded-[2px] accent-[rgb(var(--primary-text-rgb))]"
            />
            <span className="text-sm font-heading font-medium secondary-color-text">
              Featured project
            </span>
          </label>
        </div>
      </div>

      <Button type="submit" loading={isLoading} fullWidth size="lg">
        {initialData?.docId ? "Update Project" : "Create Project"}
      </Button>
    </form>
  );
}
