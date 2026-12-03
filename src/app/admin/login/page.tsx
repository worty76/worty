"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/auth-context";
import { useTheme } from "@/context/theme-context";
import toast from "react-hot-toast";
import { FaEye, FaEyeSlash, FaSun, FaMoon, FaArrowLeft } from "react-icons/fa";
import { Button } from "@/components/ui/Button";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { signIn } = useAuth();
  const { isReversed, toggleTheme } = useTheme();
  const router = useRouter();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!email || !password) {
      toast.error("Please fill in all fields");
      return;
    }

    setLoading(true);
    try {
      await signIn(email, password);
      toast.success("Signed in");
      router.push("/admin");
    } catch (error: any) {
      console.error("Login error:", error);
      const errorMessage =
        error.code === "auth/invalid-credential"
          ? "Invalid email or password"
          : error.code === "auth/user-not-found"
            ? "User not found"
            : error.code === "auth/wrong-password"
              ? "Incorrect password"
              : "Failed to sign in. Please try again.";
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex flex-col justify-between px-4 py-6 sm:px-8 relative">
      {/* Top bar: theme toggle + back home */}
      <header className="w-full max-w-[1100px] mx-auto flex items-center justify-between">
        <Link href="/" className="mg-nav-btn px-3.5 text-xs sm:text-sm">
          <FaArrowLeft size={12} />
          <span>Back to site</span>
        </Link>
        <button
          type="button"
          onClick={toggleTheme}
          className="mg-nav-btn w-10 px-0"
          aria-label={isReversed ? "Switch to dark ink theme" : "Switch to paper light theme"}
          title={isReversed ? "Dark theme" : "Light theme"}
        >
          {isReversed ? <FaMoon size={14} /> : <FaSun size={14} />}
        </button>
      </header>

      {/* Centered login panel */}
      <div className="w-full max-w-[420px] mx-auto my-12">
        <div className="primary-color-bg rounded-[4px] border-2 border-[rgb(var(--primary-text-rgb)_/_0.85)] shadow-[6px_6px_0_rgb(var(--primary-text-rgb)_/_0.35)] overflow-hidden">
          <div className="px-7 py-6 border-b-2 border-dashed border-[rgb(var(--primary-text-rgb)_/_0.2)] bg-[rgb(var(--primary-text-rgb)_/_0.03)] flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-heading font-bold secondary-color-text tracking-tight">
                Admin <span className="mg-brush">sign in</span>
              </h1>
              <p className="secondary-color-text opacity-65 text-sm mt-1">
                Manage articles, projects, gallery, and music
              </p>
            </div>
            <span className="mg-stamp shrink-0">worty</span>
          </div>

          <form onSubmit={handleSubmit} className="p-7 space-y-5">
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-heading font-semibold secondary-color-text mb-2"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                autoComplete="email"
                autoFocus
                required
                className="w-full px-3.5 py-2.5 border-2 border-[rgb(var(--primary-text-rgb)_/_0.35)] rounded-[4px] bg-[rgb(var(--primary-text-rgb)_/_0.04)] secondary-color-text placeholder:text-secondary-color/40 focus:outline-none focus:border-[rgb(var(--primary-text-rgb)_/_0.9)] focus:shadow-[3px_3px_0_rgb(var(--primary-text-rgb)_/_0.25)] transition-all duration-150"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-heading font-semibold secondary-color-text mb-2"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  required
                  className="w-full px-3.5 py-2.5 pr-11 border-2 border-[rgb(var(--primary-text-rgb)_/_0.35)] rounded-[4px] bg-[rgb(var(--primary-text-rgb)_/_0.04)] secondary-color-text placeholder:text-secondary-color/40 focus:outline-none focus:border-[rgb(var(--primary-text-rgb)_/_0.9)] focus:shadow-[3px_3px_0_rgb(var(--primary-text-rgb)_/_0.25)] transition-all duration-150"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 secondary-color-text opacity-55 hover:opacity-100 transition-opacity"
                >
                  {showPassword ? <FaEyeSlash size={15} /> : <FaEye size={15} />}
                </button>
              </div>
            </div>

            <div className="pt-1">
              <Button type="submit" fullWidth size="lg" loading={loading}>
                {loading ? "Signing in..." : "Sign in"}
              </Button>
            </div>
          </form>
        </div>
      </div>

      {/* Bottom spacer */}
      <div className="h-6" aria-hidden="true" />
    </main>
  );
}
