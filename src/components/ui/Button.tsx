"use client";

import { ButtonHTMLAttributes, ReactNode } from "react";
import { FaSpinner } from "react-icons/fa";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  icon?: ReactNode;
  fullWidth?: boolean;
}

const variants = {
  primary:
    "secondary-color-bg primary-color-text border-2 border-[var(--color-primary-text)] shadow-[3px_3px_0_rgb(var(--primary-text-rgb)_/_0.4)] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[4px_4px_0_rgb(var(--primary-text-rgb)_/_0.45)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_rgb(var(--primary-text-rgb)_/_0.45)]",
  secondary:
    "primary-color-bg secondary-color-text border-2 border-[rgb(var(--primary-text-rgb)_/_0.8)] shadow-[3px_3px_0_rgb(var(--primary-text-rgb)_/_0.8)] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[4px_4px_0_rgb(var(--primary-text-rgb)_/_0.9)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_rgb(var(--primary-text-rgb)_/_0.9)]",
  danger:
    "bg-red-600 text-white border-2 border-red-800 shadow-[3px_3px_0_rgba(127,29,29,0.55)] hover:bg-red-500 hover:-translate-x-[1px] hover:-translate-y-[1px] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_rgba(127,29,29,0.55)]",
  ghost:
    "border border-transparent secondary-color-text opacity-75 hover:opacity-100 hover:border-[rgb(var(--primary-text-rgb)_/_0.35)] hover:bg-[rgb(var(--primary-text-rgb)_/_0.07)]",
};

const sizes = {
  sm: "px-3 py-1.5 text-xs",
  md: "px-4 py-2 text-sm",
  lg: "px-6 py-2.5 text-sm",
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  icon,
  fullWidth = false,
  children,
  className = "",
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={`rounded-[4px] font-heading font-semibold tracking-wide transition-all duration-150 flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed disabled:transform-none ${variants[variant]} ${sizes[size]} ${fullWidth ? "w-full" : ""} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <>
          <FaSpinner className="animate-spin" size={14} />
          {children}
        </>
      ) : (
        <>
          {icon}
          {children}
        </>
      )}
    </button>
  );
}
