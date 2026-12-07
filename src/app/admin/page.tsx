"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BlogForm } from "@/components/admin/BlogForm";
import { GalleryForm } from "@/components/admin/GalleryForm";
import { MusicForm } from "@/components/admin/MusicForm";
import { BucketListForm } from "@/components/admin/BucketListForm";
import { ProjectForm } from "@/components/admin/ProjectForm";
import { BlogList } from "@/components/admin/BlogList";
import { GalleryList } from "@/components/admin/GalleryList";
import { MusicList } from "@/components/admin/MusicList";
import { BucketList } from "@/components/admin/BucketList";
import { ProjectList } from "@/components/admin/ProjectList";
import { ProfileSettings } from "@/components/admin/ProfileSettings";
import { SubscribersList } from "@/components/admin/SubscribersList";
import { useAuth } from "@/context/auth-context";
import { db } from "@/firebase/config";
import {
  FaPen,
  FaImages,
  FaMusic,
  FaPlus,
  FaList,
  FaSignOutAlt,
  FaUserCircle,
  FaHome,
  FaArrowLeft,
  FaArrowRight,
  FaCode,
  FaSun,
  FaMoon,
  FaHistory,
  FaExternalLinkAlt,
  FaBell,
} from "react-icons/fa";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { LoadingSpinner } from "@/components/ui/LoadingStates";
import { BlogStatus } from "@/components/ui/StatusBadge";
import { useTheme } from "@/context/theme-context";
import { TimelineManager } from "@/components/admin/TimelineManager";
import { useConfirm } from "@/components/ui/ConfirmDialog";

export const dynamic = "force-dynamic";

type Tab = "home" | "blog" | "gallery" | "music" | "bucketlist" | "projects" | "timeline" | "subscribers" | "profile";
type View = "form" | "list";

interface EditingBlog {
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
}

interface EditingGallery {
  id?: string;
  title: string;
  description?: string;
  imageUrl: string;
  date: string;
  location?: string;
  category?: string;
  tags?: string[];
  featured?: boolean;
}

interface EditingMusic {
  id?: string;
  title: string;
  artist: string;
  album?: string;
  coverImage: string;
  year: string;
  genre: string[];
  spotifyLink?: string;
}

interface EditingBucketItem {
  id?: string;
  title: string;
  category: string;
  order: number;
  completed: boolean;
}

interface EditingProject {
  docId?: string;
  title: string;
  description: string;
  techStack: string;
  imageUrl: string;
  githubUrl?: string;
  liveUrl?: string;
  order: number;
  featured: boolean;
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
}

interface Stats {
  blogCount: number;
  galleryCount: number;
  musicCount: number;
  bucketCount: number;
  projectCount: number;
  timelineCount: number;
  subscriberCount: number;
}

const NAV_ITEMS: { key: Tab; label: string; icon: React.ReactNode }[] = [
  { key: "home", label: "Overview", icon: <FaHome size={15} /> },
  { key: "blog", label: "Blog Posts", icon: <FaPen size={14} /> },
  { key: "gallery", label: "Gallery", icon: <FaImages size={15} /> },
  { key: "music", label: "Music", icon: <FaMusic size={14} /> },
  { key: "bucketlist", label: "Bucket List", icon: <FaList size={14} /> },
  { key: "projects", label: "Projects", icon: <FaCode size={15} /> },
  { key: "timeline", label: "Timeline", icon: <FaHistory size={14} /> },
  { key: "subscribers", label: "Subscribers", icon: <FaBell size={14} /> },
  { key: "profile", label: "Profile", icon: <FaUserCircle size={15} /> },
];

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<Tab>("home");
  const [currentView, setCurrentView] = useState<View>("list");
  const [editingBlog, setEditingBlog] = useState<EditingBlog | null>(null);
  const [editingGallery, setEditingGallery] = useState<EditingGallery | null>(null);
  const [editingMusic, setEditingMusic] = useState<EditingMusic | null>(null);
  const [editingBucketItem, setEditingBucketItem] = useState<EditingBucketItem | null>(null);
  const [editingProject, setEditingProject] = useState<EditingProject | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [existingTags, setExistingTags] = useState<string[]>([]);
  const [existingGenres, setExistingGenres] = useState<string[]>([]);
  const [stats, setStats] = useState<Stats>({
    blogCount: 0,
    galleryCount: 0,
    musicCount: 0,
    bucketCount: 0,
    projectCount: 0,
    timelineCount: 0,
    subscriberCount: 0,
  });
  const [formDirty, setFormDirty] = useState(false);
  const { user, loading, logOut } = useAuth();
  const { isReversed, toggleTheme } = useTheme();
  const { confirm, dialog } = useConfirm();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push("/admin/login");
    }
  }, [user, loading, router]);

  // Warn before losing unsaved form edits (tab close / refresh)
  useEffect(() => {
    if (!formDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [formDirty]);

  // Fetch stats
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const { collection, getDocs } = await import("firebase/firestore");
        const [blogSnap, gallerySnap, musicSnap, bucketSnap, projectSnap, timelineSnap, subSnap] =
          await Promise.all([
            getDocs(collection(db, "blog")),
            getDocs(collection(db, "gallery")),
            getDocs(collection(db, "music")),
            getDocs(collection(db, "bucketlist")),
            getDocs(collection(db, "projects")),
            getDocs(collection(db, "timeline")),
            getDocs(collection(db, "subscribers")),
          ]);
        const activeSubs = subSnap.docs.filter((d) => (d.data().status || "active") === "active").length;
        setStats({
          blogCount: blogSnap.size,
          galleryCount: gallerySnap.size,
          musicCount: musicSnap.size,
          bucketCount: bucketSnap.size,
          projectCount: projectSnap.size,
          timelineCount: timelineSnap.size,
          subscriberCount: activeSubs,
        });
      } catch (e) {
        console.error("Error fetching stats:", e);
      }
    };
    fetchStats();
  }, [refreshTrigger]);

  useEffect(() => {
    const fetchTags = async () => {
      if (activeTab !== "gallery") return;
      try {
        const { collection, getDocs } = await import("firebase/firestore");
        const snap = await getDocs(collection(db, "gallery"));
        const tagsSet = new Set<string>();
        snap.docs.forEach((d) => {
          const data = d.data();
          if (data.tags && Array.isArray(data.tags)) {
            data.tags.forEach((tag: string) => tagsSet.add(tag));
          }
        });
        setExistingTags(Array.from(tagsSet));
      } catch (e) {
        console.error(e);
      }
    };
    fetchTags();
  }, [activeTab]);

  useEffect(() => {
    const fetchGenres = async () => {
      if (activeTab !== "music") return;
      try {
        const { collection, getDocs } = await import("firebase/firestore");
        const snap = await getDocs(collection(db, "music"));
        const genresSet = new Set<string>();
        snap.docs.forEach((d) => {
          const data = d.data();
          if (data.genre && Array.isArray(data.genre)) {
            data.genre.forEach((genre: string) => genresSet.add(genre));
          }
        });
        setExistingGenres(Array.from(genresSet));
      } catch (e) {
        console.error(e);
      }
    };
    fetchGenres();
  }, [activeTab]);

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <LoadingSpinner />
      </main>
    );
  }
  if (!user) return null;

  const handleBlogEdit = (blog: any) => {
    setEditingBlog({
      docId: blog.docId,
      title: blog.title,
      description: blog.description || "",
      content: blog.content || "",
      image: blog.image || "",
      category: blog.category || [],
      datetime: blog.datetime,
      status: blog.status || "draft",
      readingTime: blog.readingTime || "",
      titleVi: blog.titleVi || "",
      descriptionVi: blog.descriptionVi || "",
      contentVi: blog.contentVi || "",
      readingTimeVi: blog.readingTimeVi || "",
    });
    setCurrentView("form");
  };

  const handleGalleryEdit = (item: any) => {
    setEditingGallery({
      id: item.id,
      title: item.title,
      description: item.description || "",
      imageUrl: item.imageUrl,
      date: item.date,
      location: item.location || "",
      category: item.category || "Travel",
      tags: item.tags || [],
      featured: item.featured || false,
    });
    setCurrentView("form");
  };

  const handleMusicEdit = (item: any) => {
    setEditingMusic({
      id: item.id,
      title: item.title,
      artist: item.artist,
      album: item.album || "",
      coverImage: item.coverImage,
      year: item.year,
      genre: item.genre || [],
      spotifyLink: item.spotifyLink || "",
    });
    setCurrentView("form");
  };

  const handleBucketEdit = (item: any) => {
    setEditingBucketItem({
      id: item.id,
      title: item.title,
      category: item.category,
      order: item.order,
      completed: item.completed,
    });
    setCurrentView("form");
  };

  const handleProjectEdit = (item: any) => {
    setEditingProject({
      docId: item.docId,
      title: item.title,
      description: item.description,
      techStack: item.techStack,
      imageUrl: item.imageUrl,
      githubUrl: item.githubUrl,
      liveUrl: item.liveUrl,
      order: item.order,
      featured: item.featured,
      contributed: !!item.contributed,
      category: item.category,
      myRole: item.myRole || "",
      contributions: (item.contributions ?? []).join("\n"),
      features: (item.features ?? []).join("\n"),
      stars: item.stars ?? "",
      installations: item.installations ?? "",
      titleVi: item.titleVi || "",
      descriptionVi: item.descriptionVi || "",
      whyItExists: item.whyItExists || "",
      whyItExistsVi: item.whyItExistsVi || "",
      myRoleVi: item.myRoleVi || "",
      contributionsVi: (item.contributionsVi ?? []).join("\n"),
      featuresVi: (item.featuresVi ?? []).join("\n"),
    });
    setCurrentView("form");
  };

  const handleNewPost = () => {
    setEditingBlog(null);
    setEditingGallery(null);
    setEditingMusic(null);
    setEditingBucketItem(null);
    setEditingProject(null);
    setCurrentView("form");
  };

  const discardEditing = () => {
    setEditingBlog(null);
    setEditingGallery(null);
    setEditingMusic(null);
    setEditingBucketItem(null);
    setEditingProject(null);
    setFormDirty(false);
    setCurrentView("list");
  };

  const confirmDiscard = async () => {
    if (!formDirty) return true;
    return confirm({
      title: "Discard unsaved changes?",
      message: "Your edits haven't been saved yet.",
      confirmLabel: "Discard",
      danger: true,
    });
  };

  const handleSuccess = () => {
    setRefreshTrigger((prev) => prev + 1);
    discardEditing();
  };

  const handleCancelEdit = async () => {
    if (!(await confirmDiscard())) return;
    discardEditing();
  };

  const handleLogout = async () => {
    await logOut();
    router.push("/admin/login");
  };

  const handleTabChange = async (tab: Tab) => {
    if (activeTab === tab) {
      if (currentView !== "form") return;
      if (!(await confirmDiscard())) return;
      discardEditing();
      return;
    }
    if (!(await confirmDiscard())) return;
    setActiveTab(tab);
    discardEditing();
  };

  const formHeaderInfo =
    activeTab === "blog"
      ? {
          title: editingBlog?.docId ? "Edit blog post" : "Create new post",
          description: editingBlog?.docId
            ? "Update your existing article"
            : "Write and publish a new article",
        }
      : activeTab === "gallery"
        ? {
            title: editingGallery?.id ? "Edit memory" : "Add new memory",
            description: editingGallery?.id
              ? "Update photo details"
              : "Add a new moment to your gallery",
          }
        : activeTab === "music"
          ? {
              title: editingMusic?.id ? "Edit track" : "Add new track",
              description: editingMusic?.id
                ? "Update track metadata"
                : "Add a track to your collection",
            }
          : activeTab === "projects"
            ? {
                title: editingProject?.docId ? "Edit project" : "Add new project",
                description: editingProject?.docId
                  ? "Update project details"
                  : "Add a project to your showcase",
              }
            : {
                title: editingBucketItem?.id ? "Edit goal" : "Add bucket list item",
                description: editingBucketItem?.id
                  ? "Update this goal"
                  : "Add a new goal to your list",
              };

  const listHeaderInfo =
    activeTab === "blog"
      ? { title: "Blog posts", description: "Write, edit, and organize your articles" }
      : activeTab === "gallery"
        ? { title: "Memories", description: "Curate photos in your gallery" }
        : activeTab === "music"
          ? { title: "Music", description: "Manage your favorite tracks" }
          : activeTab === "projects"
            ? { title: "Projects", description: "Maintain your project showcase" }
            : { title: "Bucket list", description: "Track your goals and milestones" };

  const statCards = [
    { label: "Blog posts", count: stats.blogCount, tab: "blog" as Tab, icon: <FaPen size={16} /> },
    { label: "Gallery items", count: stats.galleryCount, tab: "gallery" as Tab, icon: <FaImages size={16} /> },
    { label: "Music tracks", count: stats.musicCount, tab: "music" as Tab, icon: <FaMusic size={16} /> },
    { label: "Projects", count: stats.projectCount, tab: "projects" as Tab, icon: <FaCode size={16} /> },
    { label: "Bucket list", count: stats.bucketCount, tab: "bucketlist" as Tab, icon: <FaList size={16} /> },
    { label: "Timeline", count: stats.timelineCount, tab: "timeline" as Tab, icon: <FaHistory size={16} /> },
    { label: "Subscribers", count: stats.subscriberCount, tab: "subscribers" as Tab, icon: <FaBell size={16} /> },
  ];

  const renderContent = () => {
    if (activeTab === "profile") {
      return (
        <Card noPadding>
          <CardHeader
            title="Your avatar"
            description="The photo shown at the top of your homepage"
          />
          <div className="p-6 sm:p-8">
            <ProfileSettings />
          </div>
        </Card>
      );
    }

    if (activeTab === "timeline") {
      return (
        <Card noPadding>
          <CardHeader
            title="Timeline"
            description="Milestones shown in the My journey section"
          />
          <div className="p-6 sm:p-8">
            <TimelineManager />
          </div>
        </Card>
      );
    }

    if (activeTab === "subscribers") {
      return (
        <Card noPadding>
          <CardHeader
            title="Subscribers"
            description="Readers who opted in to receive new article notifications"
          />
          <div className="p-6 sm:p-8">
            <SubscribersList onCountChange={() => setRefreshTrigger((n) => n + 1)} />
          </div>
        </Card>
      );
    }

    if (activeTab === "home") {
      return (
        <div className="space-y-10">
          <div>
            <h2 className="secondary-color-text font-heading text-2xl sm:text-3xl font-bold tracking-tight">
              Studio <span className="mg-brush">overview</span>
            </h2>
            <p className="secondary-color-text opacity-65 text-sm mt-2">
              Jump into any section or start something new.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {statCards.map((card) => (
              <button
                key={card.label}
                type="button"
                onClick={() => handleTabChange(card.tab)}
                className="mg-panel group text-left p-5 flex flex-col justify-between min-h-[128px]"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="w-9 h-9 rounded-[4px] border-2 border-[rgb(var(--primary-text-rgb)_/_0.65)] bg-[rgb(var(--primary-text-rgb)_/_0.05)] flex items-center justify-center secondary-color-text">
                    {card.icon}
                  </span>
                  <FaArrowRight
                    size={13}
                    className="secondary-color-text opacity-40 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150"
                  />
                </div>
                <div className="mt-5 flex items-baseline justify-between gap-2">
                  <p className="secondary-color-text font-heading text-sm font-semibold opacity-80">
                    {card.label}
                  </p>
                  <p className="secondary-color-text font-mono text-2xl font-bold tabular-nums">
                    {card.count}
                  </p>
                </div>
              </button>
            ))}
          </div>

          <div>
            <h3 className="mg-section secondary-color-text font-heading text-base font-bold mb-4">
              <span>Quick actions</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <Button
                variant="secondary"
                fullWidth
                onClick={() => {
                  setActiveTab("blog");
                  handleNewPost();
                }}
                icon={<FaPlus size={12} />}
              >
                New post
              </Button>
              <Button
                variant="secondary"
                fullWidth
                onClick={() => {
                  setActiveTab("gallery");
                  handleNewPost();
                }}
                icon={<FaPlus size={12} />}
              >
                New memory
              </Button>
              <Button
                variant="secondary"
                fullWidth
                onClick={() => {
                  setActiveTab("music");
                  handleNewPost();
                }}
                icon={<FaPlus size={12} />}
              >
                New track
              </Button>
              <Button
                variant="secondary"
                fullWidth
                onClick={() => {
                  setActiveTab("projects");
                  handleNewPost();
                }}
                icon={<FaPlus size={12} />}
              >
                New project
              </Button>
              <Button
                variant="secondary"
                fullWidth
                onClick={() => {
                  setActiveTab("bucketlist");
                  handleNewPost();
                }}
                icon={<FaPlus size={12} />}
              >
                New goal
              </Button>
            </div>
          </div>
        </div>
      );
    }

    if (currentView === "form") {
      return (
        <div>
          <button
            type="button"
            onClick={handleCancelEdit}
            className="mg-nav-btn !h-9 px-3 text-xs mb-6"
          >
            <FaArrowLeft size={11} />
            <span>Back to list</span>
          </button>
          <Card noPadding>
            <CardHeader
              title={formHeaderInfo.title}
              description={formHeaderInfo.description}
            />
            <div className="p-5 sm:p-8">
              {activeTab === "blog" ? (
                <BlogForm
                  initialData={editingBlog || undefined}
                  onSuccess={handleSuccess}
                  onDirtyChange={setFormDirty}
                />
              ) : activeTab === "gallery" ? (
                <GalleryForm
                  initialData={editingGallery || undefined}
                  onSuccess={handleSuccess}
                  existingTags={existingTags}
                  onDirtyChange={setFormDirty}
                />
              ) : activeTab === "music" ? (
                <MusicForm
                  initialData={editingMusic || undefined}
                  onSuccess={handleSuccess}
                  existingGenres={existingGenres}
                  onDirtyChange={setFormDirty}
                />
              ) : activeTab === "projects" ? (
                <ProjectForm
                  initialData={editingProject || undefined}
                  onSuccess={handleSuccess}
                  onDirtyChange={setFormDirty}
                />
              ) : (
                <BucketListForm
                  initialData={editingBucketItem || undefined}
                  onSuccess={handleSuccess}
                  onDirtyChange={setFormDirty}
                />
              )}
            </div>
          </Card>
        </div>
      );
    }

    return (
      <div>
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="secondary-color-text font-heading text-2xl sm:text-3xl font-bold tracking-tight">
              <span className="mg-brush">{listHeaderInfo.title}</span>
            </h2>
            <p className="secondary-color-text opacity-65 text-sm mt-2">
              {listHeaderInfo.description}
            </p>
          </div>
          <Button onClick={handleNewPost} icon={<FaPlus size={12} />}>
            Create new
          </Button>
        </div>
        <Card noPadding>
          <div className="p-5 sm:p-8">
            {activeTab === "blog" ? (
              <BlogList onEdit={handleBlogEdit} refreshTrigger={refreshTrigger} />
            ) : activeTab === "gallery" ? (
              <GalleryList onEdit={handleGalleryEdit} refreshTrigger={refreshTrigger} />
            ) : activeTab === "music" ? (
              <MusicList onEdit={handleMusicEdit} refreshTrigger={refreshTrigger} />
            ) : activeTab === "projects" ? (
              <ProjectList onEdit={handleProjectEdit} refreshTrigger={refreshTrigger} />
            ) : (
              <BucketList onEdit={handleBucketEdit} refreshTrigger={refreshTrigger} />
            )}
          </div>
        </Card>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r-2 border-[rgb(var(--primary-text-rgb)_/_0.22)] primary-color-bg sticky top-0 h-screen z-30">
        {/* Brand */}
        <div className="p-5 border-b-2 border-dashed border-[rgb(var(--primary-text-rgb)_/_0.2)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-[4px] secondary-color-bg primary-color-text border-2 border-[var(--color-primary-text)] shadow-[2px_2px_0_rgb(var(--primary-text-rgb)_/_0.35)] flex items-center justify-center font-heading font-bold text-base">
              W
            </div>
            <div>
              <h1 className="font-heading font-bold secondary-color-text text-sm leading-tight">
                worty studio
              </h1>
              <p className="text-[11px] font-mono secondary-color-text opacity-50">
                admin
              </p>
            </div>
          </div>

          <Link
            href="/"
            title="View public site"
            aria-label="View public site"
            className="mg-icon-btn !w-8 !h-8"
          >
            <FaExternalLinkAlt size={11} />
          </Link>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3.5 space-y-1.5 overflow-y-auto" aria-label="Admin sections">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.key;
            const count =
              item.key === "blog"
                ? stats.blogCount
                : item.key === "gallery"
                  ? stats.galleryCount
                  : item.key === "music"
                    ? stats.musicCount
                    : item.key === "bucketlist"
                      ? stats.bucketCount
                      : item.key === "projects"
                        ? stats.projectCount
                        : item.key === "timeline"
                          ? stats.timelineCount
                          : item.key === "subscribers"
                            ? stats.subscriberCount
                            : undefined;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleTabChange(item.key)}
                aria-current={active ? "page" : undefined}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[4px] font-heading text-sm font-semibold transition-all duration-150 border-2 ${
                  active
                    ? "secondary-color-bg primary-color-text border-[var(--color-primary-text)] shadow-[3px_3px_0_rgb(var(--primary-text-rgb)_/_0.35)]"
                    : "border-transparent secondary-color-text opacity-70 hover:opacity-100 hover:border-[rgb(var(--primary-text-rgb)_/_0.35)] hover:bg-[rgb(var(--primary-text-rgb)_/_0.05)]"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {count !== undefined && (
                  <span
                    className={`ml-auto font-mono text-[11px] tabular-nums ${
                      active ? "opacity-80" : "opacity-50"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Account + Theme + Logout */}
        <div className="p-4 border-t-2 border-dashed border-[rgb(var(--primary-text-rgb)_/_0.2)] space-y-3">
          <div className="flex items-center gap-2 px-1">
            <FaUserCircle className="secondary-color-text opacity-55 shrink-0" size={16} />
            <span className="secondary-color-text text-xs font-mono truncate opacity-75">
              {user.email}
            </span>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="mg-nav-btn !h-9 flex-1 text-xs"
            >
              {isReversed ? <FaMoon size={12} /> : <FaSun size={12} />}
              <span>Theme</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="mg-nav-btn !h-9 flex-1 text-xs"
            >
              <FaSignOutAlt size={12} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile header */}
      <div className="lg:hidden fixed inset-x-0 top-0 z-40 border-b-2 border-[rgb(var(--primary-text-rgb)_/_0.25)] primary-color-bg">
        <div className="flex items-center justify-between px-4 h-14">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[4px] secondary-color-bg primary-color-text border-2 border-[var(--color-primary-text)] flex items-center justify-center font-heading font-bold text-sm">
              W
            </div>
            <h1 className="font-heading font-bold secondary-color-text text-sm">
              worty studio
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              aria-label="View public site"
              className="mg-nav-btn !h-8 w-8 px-0"
            >
              <FaExternalLinkAlt size={11} />
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="mg-nav-btn !h-8 w-8 px-0"
            >
              {isReversed ? <FaMoon size={12} /> : <FaSun size={12} />}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Logout"
              className="mg-nav-btn !h-8 w-8 px-0"
            >
              <FaSignOutAlt size={12} />
            </button>
          </div>
        </div>

        {/* Mobile tabs */}
        <div className="flex gap-1.5 px-4 pb-3 overflow-x-auto">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => handleTabChange(item.key)}
              className={`mg-chip whitespace-nowrap !text-xs !py-1 !px-3 ${
                activeTab === item.key ? "is-on" : ""
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main content */}
      <main className="flex-1 pt-32 lg:pt-4 overflow-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-8">
          {renderContent()}
        </div>
      </main>

      {dialog}
    </div>
  );
}
