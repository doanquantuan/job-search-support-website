import React from "react";

export const Tabs = ({
  items = [],
  value,
  onChange,
  className = "",
}) => {
  return (
    <div
      role="tablist"
      className={`flex items-center gap-6 border-b border-line overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] ${className}`}
    >
      {items.map((item) => {
        const isActive = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange?.(item.value)}
            className={`relative pb-3 text-[14px] whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer border-b-2 -mb-px ${
              isActive
                ? "border-petrol-700 text-ink font-semibold"
                : "border-transparent text-ink-soft hover:text-ink font-medium"
            }`}
          >
            <span>{item.label}</span>
            {typeof item.count === "number" && (
              <span className="ml-1.5 text-[12px] text-ink-faint tabular-nums">
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

export default Tabs;
