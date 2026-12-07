"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../../../firebase/config";
import {
  FaArrowLeft,
  FaStar,
  FaDownload,
  FaGithub,
  FaExternalLinkAlt,
  FaCheck,
} from "react-icons/fa";
import { useLang } from "@/context/lang-context";

interface ProjectDoc {
  id: string;
  title?: string;
  description?: string;
  whyItExists?: string;
  titleVi?: string;
  descriptionVi?: string;
  whyItExistsVi?: string;
  techStack?: string;
  imageUrl?: string;
  githubUrl?: string;
  liveUrl?: string;
  contributed?: boolean;
  myRole?: string;
  myRoleVi?: string;
  contributions?: string[];
  contributionsVi?: string[];
  features?: string[];
  featuresVi?: string[];
  stars?: number;
  installations?: number;
  deleted?: boolean;
}

export default function ProjectDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const { lang } = useLang();
  const isVi = lang === "vi";
  const [project, setProject] = useState<ProjectDoc | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const fetchProject = async () => {
      try {
        const snap = await getDoc(doc(db, "projects", params.id));
        if (!snap.exists() || snap.data().deleted) {
          setNotFound(true);
          return;
        }
        setProject({ id: snap.id, ...snap.data() } as ProjectDoc);
      } catch (e) {
        console.error("Error fetching project:", e);
        setNotFound(true);
      } finally {
        setIsLoading(false);
      }
    };
    fetchProject();
  }, [params.id]);

  if (isLoading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-[3px] border-[rgb(var(--primary-text-rgb))] border-t-transparent rounded-full animate-spin opacity-60" />
      </main>
    );
  }

  if (notFound || !project) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center gap-5 px-4">
        <p className="secondary-color-text opacity-70 text-lg">
          This project could not be found.
        </p>
        <Link
          href="/projects"
          className="mg-btn"
        >
          Back to projects
        </Link>
      </main>
    );
  }

  const displayTitle =
    isVi && project.titleVi?.trim() ? project.titleVi : project.title;
  const displayDescription =
    isVi && project.descriptionVi?.trim()
      ? project.descriptionVi
      : project.description;
  const displayWhyItExists =
    isVi && project.whyItExistsVi?.trim()
      ? project.whyItExistsVi
      : project.whyItExists;
  const displayRole =
    isVi && project.myRoleVi?.trim() ? project.myRoleVi : project.myRole;

  const techStack = (project.techStack ?? "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  const stats = [
    { label: isVi ? "Sao GitHub" : "Stars", value: project.stars ?? 0, icon: <FaStar size={16} /> },
    {
      label: isVi ? "Lượt cài đặt" : "Installations",
      value: project.installations ?? 0,
      icon: <FaDownload size={16} />,
    },
  ].filter((s) => s.value > 0);

  const rawContribs =
    isVi && project.contributionsVi && project.contributionsVi.length > 0
      ? project.contributionsVi
      : project.contributions ?? [];
  const rawFeatures =
    isVi && project.featuresVi && project.featuresVi.length > 0
      ? project.featuresVi
      : project.features ?? [];
  const contributions = rawContribs.filter(Boolean);
  const features = rawFeatures.filter(Boolean);

  return (
    <main className="min-h-screen px-4 py-12">
      <div className="max-w-3xl mx-auto">
        <Link
          href="/projects"
          className="inline-flex items-center gap-2 secondary-color-text opacity-60 hover:opacity-100 text-sm mb-8 transition-opacity"
        >
          <FaArrowLeft size={12} />
          {isVi ? "Quay lại dự án" : "Back to projects"}
        </Link>
      </div>

      {/* Hero image — spans wider than the text column on large screens */}
      {project.imageUrl && (
        <div className="relative aspect-video overflow-hidden mg-panel mg-static mb-10 max-w-6xl mx-auto w-full">
          <Image
            src={project.imageUrl}
            alt={displayTitle ?? "Project"}
            fill
            priority
            quality={100}
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 1152px"
          />
        </div>
      )}

      <div className="max-w-3xl mx-auto">
        {/* Title */}
        <div className="flex items-center gap-3 flex-wrap mb-3">
          <h1 className="secondary-color-text font-heading text-3xl md:text-4xl font-bold">
            {displayTitle}
          </h1>
          {project.contributed && (
            <span className="mg-stamp">
              {isVi ? "Đóng góp" : "Contributed"}
            </span>
          )}
        </div>

        {/* Description */}
        <p className="secondary-color-text opacity-80 text-lg leading-relaxed mb-5">
          {displayDescription}
        </p>

        {/* Links */}
        <div className="flex items-center gap-3 flex-wrap mb-8">
          {project.githubUrl && (
            <a
              href={project.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mg-btn"
            >
              <FaGithub /> {isVi ? "Mã nguồn" : "Source code"}
            </a>
          )}
          {project.liveUrl && (
            <a
              href={project.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mg-btn mg-btn-ink"
            >
              <FaExternalLinkAlt size={12} /> {isVi ? "Xem trực tiếp" : "Live demo"}
            </a>
          )}
        </div>

        {/* Stats */}
        {stats.length > 0 && (
          <div className="grid grid-cols-2 gap-4 mb-8">
            {stats.map((s) => (
              <div
                key={s.label}
                className="mg-panel mg-static p-5 flex items-center gap-4"
              >
                <span className="w-10 h-10 rounded-[3px] border-2 border-[rgb(var(--primary-text-rgb)_/_0.8)] flex items-center justify-center secondary-color-text">
                  {s.icon}
                </span>
                <div>
                  <p className="secondary-color-text font-heading text-2xl font-bold leading-none mb-1">
                    {s.value.toLocaleString()}
                  </p>
                  <p className="secondary-color-text opacity-60 text-xs">{s.label}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Why it exists */}
        {displayWhyItExists?.trim() && (
          <section className="mb-10">
            <h2 className="mg-section secondary-color-text font-heading text-xl font-bold mb-4">
              {isVi ? "Vì sao dự án này ra đời" : "Why it exists"}
            </h2>
            <div className="mg-quote !my-0">
              <p className="secondary-color-text opacity-90 leading-relaxed whitespace-pre-line text-[15.5px] sm:text-base">
                {displayWhyItExists}
              </p>
            </div>
          </section>
        )}

        {/* Contributions (contributed projects) */}
        {project.contributed && (
          <section className="mb-10">
            <h2 className="mg-section secondary-color-text font-heading text-xl font-bold mb-4">
              {isVi ? "Đóng góp của mình" : "My contributions"}
            </h2>
            {displayRole && (
              <p className="secondary-color-text opacity-70 text-sm mb-4">
                {isVi ? "Vai trò: " : "Role: "}
                <span className="font-semibold">{displayRole}</span>
              </p>
            )}
            {contributions.length > 0 && (
              <ul className="space-y-3">
                {contributions.map((c, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <span className="mt-1 mg-check is-done">
                      <FaCheck size={9} />
                    </span>
                    <span className="secondary-color-text opacity-85 leading-relaxed">{c}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {/* Features (own projects) */}
        {!project.contributed && features.length > 0 && (
          <section className="mb-10">
            <h2 className="mg-section secondary-color-text font-heading text-xl font-bold mb-4">
              {isVi ? "Tính năng chính" : "What it does"}
            </h2>
            <ul className="space-y-3">
              {features.map((f, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="mt-1 mg-check is-done">
                    <FaCheck size={9} />
                  </span>
                  <span className="secondary-color-text opacity-85 leading-relaxed">{f}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Tech stack */}
        {techStack.length > 0 && (
          <section className="mb-4">
            <h2 className="mg-section secondary-color-text font-heading text-xl font-bold mb-4">
              {isVi ? "Công nghệ sử dụng" : "Built with"}
            </h2>
            <div className="flex flex-wrap gap-2">
              {techStack.map((t) => (
                <span
                  key={t}
                  className="mg-chip"
                >
                  {t}
                </span>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
