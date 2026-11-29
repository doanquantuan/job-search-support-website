import React from "react";
import { X } from "lucide-react";

export const Tag = ({
  active = false,
  onClick,
  onRemove,
  className = "",
  children,
  ...props
}) => {
  const base =
    "inline-flex items-center gap-1.5 font-sans text-[12px] leading-[1.2] font-medium px-2.5 py-1.5 rounded-tag border transition-colors duration-150";
  const state = active
    ? "bg-petrol-100 text-petrol-700 border-petrol-600"
    : "bg-surface text-ink-soft border-line hover:border-line-strong hover:text-ink";

  if (onRemove) {
    return (
      <span className={`${base} bg-petrol-100 text-petrol-700 border-petrol-600 ${className}`} {...props}>
        <span>{children}</span>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Bỏ lọc ${typeof children === "string" ? children : ""}`}
          className="text-petrol-700 hover:text-ink cursor-pointer"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </span>
    );
  }

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`${base} ${state} cursor-pointer ${className}`}
        {...props}
      >
        {children}
      </button>
    );
  }

  return (
    <span className={`${base} ${state} ${className}`} {...props}>
      {children}
    </span>
  );
};

export default Tag;
