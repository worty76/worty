"use client";

import { useState, useEffect, FormEvent } from "react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "@/firebase/config";
import toast from "react-hot-toast";
import { FaBell, FaCheck, FaTimes, FaSpinner } from "react-icons/fa";
import type { BlogLang } from "./LanguageToggle";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STORAGE_KEY = "worty-blog-subscribed";

interface SubscribeBoxProps {
  /** Automatically saved as the reader's preferred email language */
  defaultLang?: BlogLang;
  className?: string;
}

function generateToken(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().replace(/-/g, "");
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * Consent-first, 2-step article subscription card:
 * 1. Quiet invitation + "Subscribe" button at the end of an article
 * 2. Clicking "Subscribe" reveals the email input inline
 */
export function SubscribeBox({
  defaultLang = "en",
  className = "",
}: SubscribeBoxProps) {
  const isVi = defaultLang === "vi";
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY) === "1") {
        setSubscribed(true);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const normalized = email.trim().toLowerCase();

    if (!EMAIL_RE.test(normalized)) {
      toast.error("Please enter a valid email address");
      return;
    }

    setSubmitting(true);
    try {
      const ref = doc(db, "subscribers", normalized);
      const existing = await getDoc(ref);

      if (existing.exists() && existing.data()?.status === "active") {
        await setDoc(
          ref,
          { lang: defaultLang, updatedAt: new Date().toISOString() },
          { merge: true }
        );
        toast.success("You're already subscribed!");
      } else {
        const token = existing.data()?.unsubscribeToken || generateToken();
        await setDoc(ref, {
          email: normalized,
          lang: defaultLang,
          status: "active",
          unsubscribeToken: token,
          subscribedAt: existing.data()?.subscribedAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        toast.success("Subscribed! You'll be notified when new articles drop.");
      }

      try {
        localStorage.setItem(STORAGE_KEY, "1");
      } catch {
        // ignore
      }
      setSubscribed(true);
      setOpen(false);
      setEmail("");
    } catch (err) {
      console.error("Subscribe error:", err);
      toast.error("Could not subscribe right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-label={isVi ? "Đăng ký nhận bài viết mới" : "Subscribe to new articles"}
      className={`mg-panel mg-static px-6 py-7 ${className}`}
    >
      {subscribed && !open ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="w-9 h-9 rounded-[4px] secondary-color-bg primary-color-text flex items-center justify-center shrink-0">
              <FaCheck size={14} />
            </span>
            <div>
              <h3 className="font-heading font-bold text-base secondary-color-text">
                {isVi ? "Bạn đã đăng ký rồi" : "You're on the list"}
              </h3>
              <p className="text-xs sm:text-sm secondary-color-text opacity-65 mt-0.5">
                {isVi
                  ? "Mình sẽ gửi email mỗi khi có bài viết mới lên sóng."
                  : "I'll send a quiet email whenever a new article goes live."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="mg-nav-btn !h-9 px-3 text-xs shrink-0 self-start sm:self-auto"
          >
            {isVi ? "Đổi email" : "Change email"}
          </button>
        </div>
      ) : !open ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-heading font-bold text-lg secondary-color-text">
              {isVi ? "Nhận thông báo khi có bài viết mới?" : "Want a note when I publish next?"}
            </h3>
            <p className="text-sm secondary-color-text opacity-70 mt-1">
              {isVi
                ? "Những bài viết về Go, backend và hệ thống phân tán. Không spam, hủy đăng ký chỉ với 1 bấm."
                : "Occasional articles on Go, backend engineering, and distributed systems. No spam, 1-click unsubscribe."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="mg-btn mg-btn-ink shrink-0 self-start sm:self-auto"
          >
            <FaBell size={13} />
            <span>{isVi ? "Đăng ký" : "Subscribe"}</span>
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-heading font-bold text-lg secondary-color-text">
                {isVi ? "Đăng ký nhận bài viết mới" : "Subscribe to new articles"}
              </h3>
              <p className="text-xs sm:text-sm secondary-color-text opacity-65 mt-0.5">
                {isVi
                  ? "Chỉ gửi khi có bài mới. Bạn có thể hủy bất kỳ lúc nào."
                  : "Only when a new post is published. Unsubscribe anytime in one click."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="p-1.5 secondary-color-text opacity-55 hover:opacity-100 transition-opacity"
            >
              <FaTimes size={14} />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              autoFocus
              className="flex-1 px-3.5 py-2.5 text-sm border-2 border-[rgb(var(--primary-text-rgb)_/_0.4)] rounded-[4px] bg-[rgb(var(--primary-text-rgb)_/_0.04)] secondary-color-text placeholder:text-secondary-color/40 focus:outline-none focus:border-[rgb(var(--primary-text-rgb)_/_0.9)]"
            />
            <button
              type="submit"
              disabled={submitting}
              className="mg-btn mg-btn-ink justify-center shrink-0 disabled:opacity-50"
            >
              {submitting ? <FaSpinner className="animate-spin" size={13} /> : <FaBell size={13} />}
              <span>
                {submitting
                  ? isVi ? "Đang đăng ký..." : "Subscribing..."
                  : isVi ? "Đăng ký" : "Subscribe"}
              </span>
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
