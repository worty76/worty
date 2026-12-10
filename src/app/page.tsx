"use client";

import { Profile } from "@/components/main/Profile";
import Blog from "./(blog)";
import Link from "next/link";
import { OLD_SITE_URL, JOURNEY_ENABLED, DISPLAY_HALL_ENABLED } from "@/lib/site";
import { RoughGroup, RoughMark } from "@/components/ui/RoughMark";
import { useLang } from "@/context/lang-context";

export default function Home() {
  const { lang } = useLang();
  const isVi = lang === "vi";

  return (
    <main className="pt-6 pb-16 px-5 w-[95%] max-w-[1100px] mx-auto relative">
      <Profile />

      <RoughGroup key={lang} delay={320}>
        <section className="mt-9 max-w-[65ch]">
          {isVi ? (
            <>
              <h1 className="text-2xl sm:text-3xl md:text-[2rem] font-heading font-bold tracking-tight leading-[1.3] mb-6">
                Xin chào, mình là Worty, một người yêu thích cách{" "}
                <span className="whitespace-nowrap">
                  <RoughMark type="underline" order={1} strokeWidth={2} padding={3}>
                    hệ thống, máy móc
                  </RoughMark>
                </span>{" "}
                hoạt động.
              </h1>

              <div className="space-y-4 text-[15.5px] sm:text-base leading-[1.75] opacity-90">
                <p>
                  Mình chỉ là một người bình thường, không có thành tích hào nhoáng
                  hay xuất phát điểm đặc biệt, chỉ là một người thất bại hết lần
                  đến lần khác, rút ra bài học và cố gắng làm tốt hơn trong ngày
                  mai.
                </p>

                <p>
                  Mình đặc biệt hứng thú với hệ thống phân tán: muốn hiểu cách các
                  thành phần, service giao tiếp với nhau, hiểu về cách xử lý lỗi và
                  xây dựng hệ thống vận hành{" "}
                  <RoughMark type="highlight" order={2} padding={[1, 4]}>
                    ổn định ở quy mô lớn
                  </RoughMark>
                  . Ngôn ngữ yêu thích của mình là{" "}
                  <span className="whitespace-nowrap">
                    <RoughMark type="box" order={3} strokeWidth={1.4} padding={[1, 4]}>
                      Go
                    </RoughMark>
                    ,
                  </span>{" "}
                  một ngôn ngữ thiên về sự đơn giản, đồng thời và tốc độ nhanh.
                </p>

                <p>
                  Mình đã có khoảng 1–2 năm kinh nghiệm làm việc với xây dựng
                  backend, các kiến trúc như microservices, event-driven, tiếp xúc
                  với các kỹ thuật như messaging, concurrency và observability.
                </p>

                <p>
                  Mình luôn muốn học hỏi từ những anh em lập trình viên khác và
                  trao đổi về công nghệ. Nếu bạn muốn trò chuyện về hệ thống hoặc
                  cùng làm một dự án thú vị, cứ{" "}
                  <RoughMark type="underline" order={4} strokeWidth={1.4} padding={2}>
                    nhắn cho mình
                  </RoughMark>{" "}
                  nhé.
                </p>
              </div>
            </>
          ) : (
            <>
              <h1 className="text-2xl sm:text-3xl md:text-[2rem] font-heading font-bold tracking-tight leading-[1.3] mb-6">
                Hi, I&apos;m Worty, someone fascinated by how{" "}
                <span className="whitespace-nowrap">
                  <RoughMark type="underline" order={1} strokeWidth={2} padding={3}>
                    systems and machines
                  </RoughMark>
                </span>{" "}
                work.
              </h1>

              <div className="space-y-4 text-[15.5px] sm:text-base leading-[1.75] opacity-90">
                <p>
                  I&apos;m just an ordinary person with no flashy achievements or
                  extraordinary background, just someone who fails again and
                  again, learns from it, and tries to do better tomorrow.
                </p>

                <p>
                  I&apos;m especially drawn to distributed systems: understanding
                  how components and services communicate, how they handle
                  failures, and how to build systems that run{" "}
                  <RoughMark type="highlight" order={2} padding={[1, 4]}>
                    reliably at scale
                  </RoughMark>
                  . My favorite language is{" "}
                  <span className="whitespace-nowrap">
                    <RoughMark type="box" order={3} strokeWidth={1.4} padding={[1, 4]}>
                      Go
                    </RoughMark>
                    ,
                  </span>{" "}
                  a language built around simplicity, concurrency, and speed.
                </p>

                <p>
                  I have around 1&ndash;2 years of experience building backends,
                  working with architectures like microservices and event-driven
                  systems, and getting hands-on with messaging, concurrency, and
                  observability.
                </p>

                <p>
                  I&apos;m always eager to learn from fellow developers and talk
                  tech. If you&apos;d like to discuss systems or build something
                  interesting together, feel free to{" "}
                  <span className="whitespace-nowrap">
                    <RoughMark type="underline" order={4} strokeWidth={1.4} padding={2}>
                      reach out
                    </RoughMark>
                    .
                  </span>
                </p>
              </div>
            </>
          )}
        </section>
      </RoughGroup>

      <section className="mt-14 max-w-[46rem]">
        <h2 className="mg-section text-xl sm:text-2xl font-heading font-bold secondary-color-text mb-3">
          {isVi ? (
            <span>
              <span className="mg-brush">Bài viết</span> của mình
            </span>
          ) : (
            <span>
              My <span className="mg-brush">articles</span>
            </span>
          )}
        </h2>
        <div className="flex flex-wrap items-center gap-2.5 mb-4">
          <span className="mg-stamp">
            {isVi ? "100% viết tay" : "100% human-written"}
          </span>
          <p className="text-xs font-mono secondary-color-text opacity-60">
            {isVi
              ? "Mọi bài viết và nội dung trên trang đều do mình tự viết, không dùng AI."
              : "All articles and content here are written by hand, no AI."}
          </p>
        </div>
        <Blog />
      </section>

      {/* Mobile exploration links (desktop uses the quiet corner links below) */}
      <footer className="explore-links mt-12 pt-6 border-t border-dashed border-[rgb(var(--primary-text-rgb)_/_0.2)] flex flex-wrap items-center gap-2.5 md:hidden pb-14">
        {DISPLAY_HALL_ENABLED && (
          <Link href="/systems" className="mg-nav-btn px-3 !h-9 text-xs">
            {isVi ? "Phòng trưng bày" : "Display hall"}
          </Link>
        )}
        {JOURNEY_ENABLED && (
          <Link href="/journey" className="mg-nav-btn px-3 !h-9 text-xs">
            {isVi ? "Câu chuyện" : "My story"}
          </Link>
        )}
        <Link href="/timeline" className="mg-nav-btn px-3 !h-9 text-xs">
          {isVi ? "Hành trình" : "My journey"}
        </Link>
        <Link href="/music" className="mg-nav-btn px-3 !h-9 text-xs">
          {isVi ? "Nhạc yêu thích" : "Favorite music"}
        </Link>
        <a
          href={OLD_SITE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="ml-auto text-xs font-mono secondary-color-text opacity-50 hover:opacity-90 transition-opacity"
        >
          旧版 v1 ↗
        </a>
      </footer>

      {/* Archived first version — quiet footnote in the corner on desktop */}
      <a
        href={OLD_SITE_URL}
        target="_blank"
        rel="noopener noreferrer"
        title={isVi ? "Phiên bản đầu tiên của trang web" : "The first version of this site"}
        className="hidden md:inline-block fixed left-5 bottom-20 z-10 text-[11px] font-mono secondary-color-text px-2 py-0.5 rounded-[3px] border border-[rgb(var(--primary-text-rgb)_/_0.3)] primary-color-bg old-site-link"
      >
        旧版 v1 ↗
      </a>

      {/* Desktop corner shortcuts */}
      <div className="corner-links hidden md:flex fixed bottom-8 right-8 z-10 flex-col items-end gap-2.5">
        {DISPLAY_HALL_ENABLED && (
          <Link href="/systems" className="mg-nav-btn !h-9 px-3 text-xs group">
            <span>{isVi ? "Phòng trưng bày" : "Display hall"}</span>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="transition-transform duration-200 group-hover:translate-x-0.5"
            >
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="8.5" y="14" width="7" height="7" rx="1" />
              <path d="M6.5 10v2a2 2 0 0 0 2 2h0" />
              <path d="M17.5 10v2a2 2 0 0 1-2 2h0" />
            </svg>
          </Link>
        )}

        {JOURNEY_ENABLED && (
          <Link href="/journey" className="mg-nav-btn !h-9 px-3 text-xs group">
            <span>{isVi ? "Câu chuyện của mình" : "Walk through my story"}</span>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="transition-transform duration-200 group-hover:translate-x-0.5"
            >
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
          </Link>
        )}

        <Link href="/timeline" className="mg-nav-btn !h-9 px-3 text-xs group">
          <span>{isVi ? "Hành trình" : "My journey"}</span>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="transition-transform duration-200 group-hover:translate-x-0.5"
          >
            <path d="M5 12h14" />
            <path d="m12 5 7 7-7 7" />
          </svg>
        </Link>

        <Link href="/music" className="mg-nav-btn !h-9 px-3 text-xs group">
          <span>{isVi ? "Nhạc yêu thích" : "Favorite music"}</span>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="transition-transform duration-200 group-hover:translate-x-0.5"
          >
            <path d="M5 12h14" />
            <path d="m12 5 7 7-7 7" />
          </svg>
        </Link>
      </div>
    </main>
  );
}
