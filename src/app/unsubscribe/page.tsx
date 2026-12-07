"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "@/firebase/config";
import { FaCheck, FaExclamationTriangle, FaSpinner } from "react-icons/fa";

function UnsubscribeContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get("email")?.trim().toLowerCase() || "";
  const token = searchParams.get("token")?.trim() || "";
  const [status, setStatus] = useState<"loading" | "done" | "invalid" | "error">("loading");

  useEffect(() => {
    const run = async () => {
      if (!email || !token) {
        setStatus("invalid");
        return;
      }
      try {
        const ref = doc(db, "subscribers", email);
        const snap = await getDoc(ref);
        if (!snap.exists() || snap.data()?.unsubscribeToken !== token) {
          setStatus("invalid");
          return;
        }
        await updateDoc(ref, {
          status: "unsubscribed",
          unsubscribedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        try {
          localStorage.removeItem("worty-blog-subscribed");
        } catch {
          // ignore
        }
        setStatus("done");
      } catch (err) {
        console.error("Unsubscribe error:", err);
        setStatus("error");
      }
    };
    run();
  }, [email, token]);

  return (
    <div className="w-full max-w-md mx-auto mg-panel mg-static p-7 text-center space-y-4">
      {status === "loading" && (
        <>
          <FaSpinner className="animate-spin mx-auto secondary-color-text opacity-70" size={24} />
          <p className="font-heading font-semibold secondary-color-text">
            Updating your subscription...
          </p>
        </>
      )}

      {status === "done" && (
        <>
          <div className="w-11 h-11 mx-auto rounded-[4px] secondary-color-bg primary-color-text flex items-center justify-center">
            <FaCheck size={18} />
          </div>
          <h1 className="font-heading text-2xl font-bold secondary-color-text">
            Unsubscribed
          </h1>
          <p className="text-sm secondary-color-text opacity-70 leading-relaxed">
            <span className="font-mono">{email}</span> has been removed from new article
            notifications. You can subscribe again anytime.
          </p>
          <div className="pt-2">
            <Link href="/" className="mg-btn">
              Back to home
            </Link>
          </div>
        </>
      )}

      {(status === "invalid" || status === "error") && (
        <>
          <div className="w-11 h-11 mx-auto rounded-[4px] border-2 border-[rgb(var(--primary-text-rgb)_/_0.6)] flex items-center justify-center secondary-color-text">
            <FaExclamationTriangle size={18} />
          </div>
          <h1 className="font-heading text-2xl font-bold secondary-color-text">
            {status === "invalid" ? "Invalid link" : "Something went wrong"}
          </h1>
          <p className="text-sm secondary-color-text opacity-70 leading-relaxed">
            {status === "invalid"
              ? "This unsubscribe link is missing or no longer valid."
              : "We couldn't update your subscription right now. Please try again later."}
          </p>
          <div className="pt-2">
            <Link href="/" className="mg-btn">
              Back to home
            </Link>
          </div>
        </>
      )}
    </div>
  );
}

export default function UnsubscribePage() {
  return (
    <main className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <Suspense
        fallback={
          <div className="mg-panel mg-static p-7 text-center secondary-color-text opacity-60 text-sm">
            Loading...
          </div>
        }
      >
        <UnsubscribeContent />
      </Suspense>
    </main>
  );
}
