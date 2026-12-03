"use client";

import { InputHTMLAttributes, TextareaHTMLAttributes, SelectHTMLAttributes } from "react";

interface BaseInputProps {
  label?: string;
  error?: string;
  fullWidth?: boolean;
}

type InputProps = BaseInputProps & InputHTMLAttributes<HTMLInputElement>;
type TextareaProps = BaseInputProps & TextareaHTMLAttributes<HTMLTextAreaElement>;
type SelectProps = BaseInputProps & SelectHTMLAttributes<HTMLSelectElement> & {
  options: Array<{ value: string; label: string }>;
};

const baseClassName =
  "px-3.5 py-2.5 border-2 border-[rgb(var(--primary-text-rgb)_/_0.35)] rounded-[4px] bg-[rgb(var(--primary-text-rgb)_/_0.04)] secondary-color-text placeholder:text-secondary-color/40 focus:outline-none focus:border-[rgb(var(--primary-text-rgb)_/_0.9)] focus:bg-[rgb(var(--primary-text-rgb)_/_0.07)] focus:shadow-[3px_3px_0_rgb(var(--primary-text-rgb)_/_0.25)] transition-all duration-150";
const widthClassName = "w-full";

export function FormInput({ label, error, fullWidth = true, className = "", ...props }: InputProps) {
  return (
    <div className={fullWidth ? "w-full" : ""}>
      {label && (
        <label className="block text-sm font-heading font-semibold secondary-color-text mb-2">
          {label}
        </label>
      )}
      <input
        className={`${baseClassName} ${fullWidth ? widthClassName : ""} ${className}`}
        {...props}
      />
      {error && (
        <p className="text-red-500 text-xs font-medium mt-1.5">{error}</p>
      )}
    </div>
  );
}

export function FormTextarea({ label, error, fullWidth = true, className = "", rows = 4, ...props }: TextareaProps) {
  return (
    <div className={fullWidth ? "w-full" : ""}>
      {label && (
        <label className="block text-sm font-heading font-semibold secondary-color-text mb-2">
          {label}
        </label>
      )}
      <textarea
        rows={rows}
        className={`${baseClassName} ${fullWidth ? widthClassName : ""} resize-none ${className}`}
        {...props}
      />
      {error && (
        <p className="text-red-500 text-xs font-medium mt-1.5">{error}</p>
      )}
    </div>
  );
}

export function FormSelect({ label, error, fullWidth = true, className = "", options, ...props }: SelectProps) {
  return (
    <div className={fullWidth ? "w-full" : ""}>
      {label && (
        <label className="block text-sm font-heading font-semibold secondary-color-text mb-2">
          {label}
        </label>
      )}
      <select
        className={`${baseClassName} ${fullWidth ? widthClassName : ""} ${className}`}
        {...props}
      >
        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
            className="primary-color-bg secondary-color-text"
          >
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <p className="text-red-500 text-xs font-medium mt-1.5">{error}</p>
      )}
    </div>
  );
}

interface SwitchProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

export function Switch({ label, description, checked, onChange, disabled = false }: SwitchProps) {
  return (
    <div
      className={`flex items-center justify-between p-4 bg-[rgb(var(--primary-text-rgb)_/_0.03)] border-2 border-[rgb(var(--primary-text-rgb)_/_0.3)] rounded-[4px] ${
        disabled ? "opacity-50" : ""
      }`}
    >
      <div>
        <label className="block text-sm font-heading font-semibold secondary-color-text">
          {label}
        </label>
        {description && (
          <p className="text-xs secondary-color-text opacity-65 mt-0.5">
            {description}
          </p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => !disabled && onChange(!checked)}
        disabled={disabled}
        className={`relative inline-flex h-6 w-11 items-center rounded-[3px] border-2 border-[rgb(var(--primary-text-rgb)_/_0.8)] transition-colors duration-150 ${
          checked ? "secondary-color-bg" : "primary-color-bg"
        } ${disabled ? "cursor-not-allowed" : "cursor-pointer"}`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 rounded-[2px] transition-transform duration-150 ${
            checked
              ? "translate-x-5 primary-color-bg"
              : "translate-x-0.5 secondary-color-bg"
          }`}
        />
      </button>
    </div>
  );
}
