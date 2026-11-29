import React, { useState, useRef, useEffect, useMemo } from "react";
import { ChevronDown, Check } from "lucide-react";
import { useJobStore } from "@/store/useJobStore";
import { Tag } from "@/components/ui";
import {
  SALARY_OPTIONS,
  EXPERIENCE_OPTIONS,
  WORK_TYPE_OPTIONS,
  LEVEL_OPTIONS,
} from "@/constants/jobFilters";
import { INDUSTRY_DROPDOWN_OPTIONS as INDUSTRY_OPTIONS } from "@/constants/categories";
import jobApi from "../services/jobApi";

export const JobFilterBar = () => {
  const { filters, setFilter, resetFilters } = useJobStore();
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [adminOccupations, setAdminOccupations] = useState([]);
  const containerRef = useRef(null);

  useEffect(() => {
    let isMounted = true;
    jobApi
      .getOccupations()
      .then((data) => {
        if (isMounted && Array.isArray(data) && data.length > 0) {
          setAdminOccupations(
            data.filter((o) => o?.occupationName && o.occupationName.trim().length > 2),
          );
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setActiveDropdown(null);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setActiveDropdown(null);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const toggleDropdown = (key) => {
    setActiveDropdown((prev) => (prev === key ? null : key));
  };

  const industryOptions = useMemo(() => {
    if (adminOccupations.length > 0) {
      return [
        { value: "all", label: "Tất cả chuyên môn" },
        ...adminOccupations.map((occ) => ({
          value: occ.occupationId,
          label: occ.occupationName.replace(/\s*\(.*?\)\s*/g, "").trim(),
        })),
      ];
    }
    return [
      { value: "all", label: "Tất cả chuyên môn" },
      ...INDUSTRY_OPTIONS.filter((o) => o.value !== "all"),
    ];
  }, [adminOccupations]);

  const filterConfigs = useMemo(
    () => [
      { key: "industry", label: "Chuyên môn", options: industryOptions, currentValue: filters.industry },
      { key: "level", label: "Cấp bậc", options: LEVEL_OPTIONS, currentValue: filters.level },
      { key: "workType", label: "Hình thức", options: WORK_TYPE_OPTIONS, currentValue: filters.workType },
      { key: "salary", label: "Mức lương", options: SALARY_OPTIONS, currentValue: filters.salary },
      { key: "experience", label: "Kinh nghiệm", options: EXPERIENCE_OPTIONS, currentValue: filters.experience },
    ],
    [industryOptions, filters],
  );

  const activeChips = filterConfigs
    .filter((cfg) => cfg.currentValue && cfg.currentValue !== "all")
    .map((cfg) => ({
      key: cfg.key,
      label:
        cfg.options.find((o) => o.value === cfg.currentValue)?.label ||
        cfg.currentValue,
    }));

  return (
    <div ref={containerRef} className="space-y-3 mb-5">
      <div className="flex flex-wrap items-center gap-2">
        {filterConfigs.map((cfg) => {
          const isSelected = cfg.currentValue !== "all";
          const currentLabel =
            cfg.options.find((o) => o.value === cfg.currentValue)?.label || cfg.label;
          const isOpen = activeDropdown === cfg.key;

          return (
            <div key={cfg.key} className="relative">
              <button
                type="button"
                onClick={() => toggleDropdown(cfg.key)}
                aria-expanded={isOpen}
                className={`inline-flex items-center gap-1.5 h-10 sm:h-9 px-3 rounded-control border text-[13px] font-medium transition-colors cursor-pointer ${
                  isSelected
                    ? "border-petrol-600 bg-petrol-100 text-petrol-700"
                    : "border-line-strong bg-surface text-ink hover:border-petrol-600"
                }`}
              >
                <span className="truncate max-w-[150px]">
                  {isSelected ? currentLabel : cfg.label}
                </span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-150 ${
                    isOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              {isOpen && (
                <div
                  className={`absolute top-full left-0 mt-1.5 bg-surface border border-line rounded-surface shadow-pop py-1 z-30 max-h-64 overflow-y-auto ${
                    cfg.key === "industry" ? "w-72" : "w-52"
                  }`}
                >
                  {cfg.options.map((opt) => {
                    const isOptionActive = cfg.currentValue === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setFilter(cfg.key, opt.value);
                          setActiveDropdown(null);
                        }}
                        className={`w-full text-left px-3.5 py-2 text-[13px] flex items-center justify-between transition-colors cursor-pointer ${
                          isOptionActive
                            ? "font-semibold text-petrol-700 bg-petrol-50"
                            : "text-ink-soft hover:bg-mist hover:text-ink"
                        }`}
                      >
                        <span className="truncate pr-2">{opt.label}</span>
                        {isOptionActive && (
                          <Check className="w-4 h-4 text-petrol-700 shrink-0" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Các bộ lọc đang áp dụng dạng chip có nút xóa */}
      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {activeChips.map((chip) => (
            <Tag key={chip.key} onRemove={() => setFilter(chip.key, "all")}>
              {chip.label}
            </Tag>
          ))}
          <button
            type="button"
            onClick={resetFilters}
            className="text-[13px] font-medium text-petrol-700 hover:underline px-1.5 py-1 cursor-pointer"
          >
            Xóa tất cả
          </button>
        </div>
      )}
    </div>
  );
};

export default JobFilterBar;
