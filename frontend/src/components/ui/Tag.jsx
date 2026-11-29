import React from "react";

export const Tag = ({
  active = false,
  onClick,
  className = "",
  children,
  ...props
}) => {
  const base =
    "inline-flex items-center gap-1 font-sans text-[12px] leading-[1.4] font-medium px-2.5 py-0.5 rounded-[4px] transition-colors duration-150";
  const state = active
    ? "bg-[#005F78] text-white border border-[#005F78]"
    : "bg-[#EEF2F6] text-[#475569] border border-transparent hover:bg-[#E2E8F0] hover:text-[#003B4C]";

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
