import React from "react";

const VARIANT_STYLES = {
  primary: "bg-[#005F78] text-white hover:bg-[#003B4C] border border-[#005F78]",
  cta: "bg-[#D98218] text-[#152329] hover:bg-[#BF6F0E] border border-[#D98218] font-semibold",
  marker: "bg-[#D98218] text-[#152329] hover:bg-[#BF6F0E] border border-[#D98218] font-semibold",
  secondary:
    "bg-white text-[#152329] border border-[#CBD5E1] hover:border-[#005F78] hover:text-[#005F78]",
  ghost:
    "bg-transparent text-[#465860] hover:text-[#005F78] hover:bg-[#EFF6F8] border border-transparent",
};

const SIZE_STYLES = {
  sm: "h-8 px-3 text-[13px]",
  md: "h-10 px-4 text-[14px]",
  lg: "h-11 px-6 text-[15px]",
};

export const Button = ({
  variant = "primary",
  size = "md",
  type = "button",
  className = "",
  children,
  ...props
}) => {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-[4px] font-medium transition-colors duration-150 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${VARIANT_STYLES[variant] || VARIANT_STYLES.primary} ${SIZE_STYLES[size] || SIZE_STYLES.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;
