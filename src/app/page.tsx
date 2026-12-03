"use client";

import { Profile } from "@/components/main/Profile";
import Blog from "./(blog)";
import Link from "next/link";
import { OLD_SITE_URL, JOURNEY_ENABLED, DISPLAY_HALL_ENABLED } from "@/lib/site";
import { RoughGroup, RoughMark } from "@/components/ui/RoughMark";

export default function Home() {
  return (
    <main className="pt-6 pb-16 px-5 w-[95%] max-w-[1100px] mx-auto relative">
      <Profile />

      <RoughGroup delay={360}>
        <section className="mt-9 max-w-[65ch]">
          <h1 className="text-2xl sm:text-3xl md:text-[2rem] font-heading font-bold tracking-tight leading-[1.3] mb-6">
            Hi, I&apos;m Dat &mdash; a Go developer passionate about{" "}
            <RoughMark type="underline" order={1} strokeWidth={2} padding={3}>
              distributed systems
            </RoughMark>
            .
          </h1>

          <div className="space-y-4 text-[15.5px] sm:text-base leading-[1.75] opacity-90">
            <p>
              I&apos;m just a normal guy with no fancy achievements or
              extraordinary background &mdash; just someone who enjoys learning,
              building things, and becoming a little better every day.
            </p>

            <p>
              I&apos;m particularly interested in distributed systems, where
              multiple services, machines, and components have to work together{" "}
              <RoughMark type="highlight" order={2} padding={[1, 4]}>
                reliably at scale
              </RoughMark>
              . I enjoy thinking about how systems communicate, handle failures,
              process data, and remain resilient as they grow.
            </p>

            <p>
              My favorite stack revolves around{" "}
              <RoughMark type="box" order={3} strokeWidth={1.4} padding={[1, 5]}>
                Go
              </RoughMark>
              , especially for building high-performance backend services, APIs,
              message-driven systems, and real-time applications. I&apos;m
              always curious about topics like microservices, event-driven
              architecture, messaging, concurrency, observability, and system
              scalability.
            </p>

            <p>
              I&apos;m always looking to learn from other developers, explore
              interesting technical problems, and collaborate on projects
              involving backend engineering and distributed systems. If
              you&apos;re interested in discussing systems, exploring new ideas,
              or building something together, feel free to{" "}
              <RoughMark type="underline" order={4} strokeWidth={1.4} padding={2}>
                reach out
              </RoughMark>
              .
            </p>
          </div>
        </section>
      </RoughGroup>

      <section className="mt-14 max-w-[46rem]">
        <h2 className="mg-section text-xl sm:text-2xl font-heading font-bold secondary-color-text mb-4">
          <span>
            My <span className="mg-brush">articles</span>
          </span>
        </h2>
        <Blog />
      </section>

      {/* Mobile exploration links (desktop uses the quiet corner links below) */}
      <footer className="mt-12 pt-6 border-t border-dashed border-[rgb(var(--primary-text-rgb)_/_0.2)] flex flex-wrap items-center gap-2.5 md:hidden pb-14">
        {DISPLAY_HALL_ENABLED && (
          <Link href="/systems" className="mg-nav-btn px-3 !h-9 text-xs">
            Display hall
          </Link>
        )}
        {JOURNEY_ENABLED && (
          <Link href="/journey" className="mg-nav-btn px-3 !h-9 text-xs">
            My story
          </Link>
        )}
        <Link href="/timeline" className="mg-nav-btn px-3 !h-9 text-xs">
          My journey
        </Link>
        <Link href="/music" className="mg-nav-btn px-3 !h-9 text-xs">
          Favorite music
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
        title="The first version of this site"
        className="hidden md:inline-block fixed left-5 bottom-20 z-10 text-[11px] font-mono secondary-color-text px-2 py-0.5 rounded-[3px] border border-[rgb(var(--primary-text-rgb)_/_0.3)] primary-color-bg old-site-link"
      >
        旧版 v1 ↗
      </a>

      {/* Desktop corner shortcuts */}
      <div className="hidden md:flex fixed bottom-8 right-8 z-10 flex-col items-end gap-2.5">
        {DISPLAY_HALL_ENABLED && (
          <Link
            href="/systems"
            className="mg-nav-btn !h-9 px-3 text-xs group"
          >
            <span>Display hall</span>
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
          <Link
            href="/journey"
            className="mg-nav-btn !h-9 px-3 text-xs group"
          >
            <span>Walk through my story</span>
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

        <Link
          href="/timeline"
          className="mg-nav-btn !h-9 px-3 text-xs group"
        >
          <span>My journey</span>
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

        <Link
          href="/music"
          className="mg-nav-btn !h-9 px-3 text-xs group"
        >
          <span>Favorite music</span>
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
