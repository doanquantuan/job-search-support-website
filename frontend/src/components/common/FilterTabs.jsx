export const FilterTabs = ({
  tabs = [],
  activeTab,
  onTabChange,
  onChange,
  className = "",
  size = "md", // "sm" | "md"
}) => {
  const handleSelect = onTabChange || onChange;

  const sizeStyles = {
    sm: "h-8 px-3 text-[12px]",
    md: "h-9 px-3.5 text-[13px]",
  };

  return (
    <div
      className={`inline-flex items-center flex-wrap gap-1.5 max-w-full ${className}`}
      role="tablist"
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        const Icon = tab.icon;

        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => handleSelect?.(tab.id)}
            className={`inline-flex items-center gap-1.5 border-b-2 font-medium transition-colors select-none shrink-0 cursor-pointer ${
              sizeStyles[size] || sizeStyles.md
            } ${
              isActive
                ? "border-[#005F78] text-[#005F78] font-semibold"
                : "border-transparent text-[#465860] hover:text-[#005F78]"
            }`}
          >
            {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
            <span>{tab.label}</span>
            {typeof tab.count === "number" && (
              <span
                className={`text-[12px] tabular-nums leading-none ${
                  isActive
                    ? "text-[#005F78]"
                    : "text-[#4F616A]"
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

export default FilterTabs;
