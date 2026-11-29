import React from "react";
import { ChevronDown, Search, X } from "lucide-react";
import { Button } from "./Button";
import { LOCATIONS } from "@/constants/jobFilters";

export const SearchBar = ({
  keyword = "",
  onKeywordChange,
  location = "",
  onLocationChange,
  onSubmit,
  placeholder = "Tìm theo kỹ năng (React, Java, DevOps), vị trí hoặc công ty...",
  submitLabel = "Tìm việc",
  submitVariant = "accent",
  locations = LOCATIONS,
  className = "",
}) => {
  const handleFormSubmit = (e) => {
    e.preventDefault();
    onSubmit?.(e);
  };

  return (
    <form
      onSubmit={handleFormSubmit}
      className={`bg-surface border border-line-strong rounded-surface p-1.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 focus-within:border-petrol-600 focus-within:ring-2 focus-within:ring-petrol-600/20 transition-colors duration-150 ${className}`}
    >
      <div className="relative flex-1 flex items-center min-w-0">
        <Search className="w-4 h-4 text-ink-faint absolute left-3 pointer-events-none" aria-hidden="true" />
        <input
          type="text"
          value={keyword}
          onChange={(e) => onKeywordChange?.(e.target.value)}
          placeholder={placeholder}
          aria-label="Từ khóa tìm việc"
          className="w-full h-10 pl-9 pr-8 bg-transparent text-[14px] text-ink placeholder:text-ink-faint focus:outline-none"
        />
        {keyword && (
          <button
            type="button"
            onClick={() => onKeywordChange?.("")}
            aria-label="Xóa từ khóa"
            className="absolute right-2 p-1 text-ink-faint hover:text-ink cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="hidden sm:block w-px h-6 bg-line shrink-0" aria-hidden="true" />

      <div className="relative sm:w-44 shrink-0 border-t sm:border-t-0 border-line pt-1 sm:pt-0">
        <select
          value={location}
          onChange={(e) => onLocationChange?.(e.target.value)}
          aria-label="Chọn địa điểm"
          className="w-full h-10 pl-3 pr-8 bg-transparent text-[14px] text-ink focus:outline-none cursor-pointer appearance-none truncate"
        >
          {locations.map((loc) => (
            <option key={loc.value} value={loc.value}>
              {loc.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="w-4 h-4 text-ink-soft absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
      </div>

      <Button
        type="submit"
        variant={submitVariant}
        className="w-full sm:w-auto sm:px-5 shrink-0"
      >
        {submitLabel}
      </Button>
    </form>
  );
};

export default SearchBar;
