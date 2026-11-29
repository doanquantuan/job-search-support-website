import React from "react";
import { Loader2 } from "lucide-react";

const VARIANT_STYLES = {
  primary: "bg-petrol-700 text-white hover:bg-petrol-800 border border-petrol-700",
  accent: "bg-saffron-500 text-ink hover:bg-saffron-600 border border-saffron-500 font-semibold",
  marker: "bg-saffron-500 text-ink hover:bg-saffron-600 border border-saffron-500 font-semibold",
  secondary: "bg-surface text-ink border border-line-strong hover:border-petrol-600",
  ghost: "bg-transparent text-ink-soft hover:text-ink hover:bg-mist border border-transparent",
  danger: "bg-danger text-white hover:opacity-90 border border-danger",
};

const SIZE_STYLES = {
  sm: "h-10 sm:h-9 px-3.5 text-[13px]",
  md: "h-11 sm:h-10 px-4 text-[14px]",
  lg: "h-11 px-5 text-[15px]",
};

export const Button = ({
  variant = "primary",
  size = "md",
  type = "button",
  loading = false,
  disabled = false,
  className = "",
  children,
  ...props
}) => {
  const isDisabled = disabled || loading;
  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`relative inline-flex items-center justify-center gap-2 rounded-control font-medium transition-colors duration-150 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${VARIANT_STYLES[variant] || VARIANT_STYLES.primary} ${SIZE_STYLES[size] || SIZE_STYLES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />}
      <span>{children}</span>
    </button>
  );
};

export default Button;
