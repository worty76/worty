"use client";

import { ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  className?: string;
  noPadding?: boolean;
}

export function Card({ children, className = "", noPadding = false }: CardProps) {
  return (
    <div
      className={`primary-color-bg rounded-[4px] border-2 border-[rgb(var(--primary-text-rgb)_/_0.85)] shadow-[5px_5px_0_rgb(var(--primary-text-rgb)_/_0.28)] overflow-hidden ${className}`}
    >
      {noPadding ? children : <div className="p-6 sm:p-8">{children}</div>}
    </div>
  );
}

interface CardHeaderProps {
  title: string;
  description?: string;
  emoji?: string;
}

export function CardHeader({ title, description, emoji }: CardHeaderProps) {
  return (
    <div className="px-6 sm:px-8 py-5 border-b-2 border-dashed border-[rgb(var(--primary-text-rgb)_/_0.22)] bg-[rgb(var(--primary-text-rgb)_/_0.03)]">
      <h2 className="text-xl sm:text-2xl font-bold secondary-color-text font-heading tracking-tight">
        {emoji && <span className="mr-2">{emoji}</span>}
        {title}
      </h2>
      {description && (
        <p className="secondary-color-text opacity-65 text-sm mt-1">
          {description}
        </p>
      )}
    </div>
  );
}

interface FilterButtonGroupProps {
  filters: string[];
  activeFilter: string;
  onFilterChange: (filter: string) => void;
}

export function FilterButtonGroup({
  filters,
  activeFilter,
  onFilterChange,
}: FilterButtonGroupProps) {
  return (
    <div className="flex flex-wrap gap-2 mb-3">
      {filters.map((filter) => (
        <button
          key={filter}
          type="button"
          onClick={() => onFilterChange(filter)}
          className={`mg-chip ${activeFilter === filter ? "is-on" : ""}`}
        >
          {filter}
        </button>
      ))}
    </div>
  );
}
