import React, { useState, useEffect, useRef } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import { useJobStore } from "@/store/useJobStore";
import { Button } from "@/components/ui";
import { LOCATIONS } from "@/constants/jobFilters";
import jobApi from "../services/jobApi";

export const JobSearchBar = () => {
  const { keyword, location, totalCount, setKeyword, setLocation, fetchJobs } =
    useJobStore();

  const [localKeyword, setLocalKeyword] = useState(keyword || "");
  const [localLocation, setLocalLocation] = useState(location || "");
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const searchContainerRef = useRef(null);

  useEffect(() => {
    setLocalKeyword(keyword || "");
  }, [keyword]);

  useEffect(() => {
    setLocalLocation(location || "");
  }, [location]);

  useEffect(() => {
    const trimmed = localKeyword.trim();
    if (!trimmed || trimmed.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const data = await jobApi.getAutocompleteSuggestions(trimmed, 6);
        setSuggestions(data || []);
        setShowSuggestions((data || []).length > 0);
      } catch {
        setSuggestions([]);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [localKeyword]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target)
      ) {
        setShowSuggestions(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setShowSuggestions(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleSearch = (e) => {
    if (e) e.preventDefault();
    setShowSuggestions(false);
    setKeyword(localKeyword.trim());
    setLocation(localLocation);
    fetchJobs();
  };

  const handleSelectSuggestion = (item) => {
    setLocalKeyword(item.text);
    setKeyword(item.text);
    setShowSuggestions(false);
    fetchJobs();
  };

  return (
    <section className="bg-surface border-b border-line py-7">
      <div className="max-w-page mx-auto px-4 md:px-6 xl:px-8 space-y-4">
        <div className="space-y-1">
          <h1 className="text-[28px] sm:text-[30px] leading-[1.25] font-bold text-ink tracking-tight tabular-nums">
            {totalCount > 0
              ? `${totalCount.toLocaleString("vi-VN")} việc làm IT`
              : "Tìm việc làm IT"}
          </h1>
          <p className="text-[15px] text-ink-soft">
            Mức lương công khai, kỹ năng cụ thể và trạng thái xét duyệt cập nhật trực tiếp từ nhà tuyển dụng.
          </p>
        </div>

        <form
          onSubmit={handleSearch}
          className="bg-surface border border-line-strong rounded-surface p-1.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 max-w-4xl focus-within:border-petrol-600 focus-within:ring-2 focus-within:ring-petrol-600/20 transition-colors"
        >
          <div className="relative flex-1 flex items-center min-w-0" ref={searchContainerRef}>
            <Search
              className="w-4 h-4 text-ink-faint absolute left-3 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={localKeyword}
              onChange={(e) => setLocalKeyword(e.target.value)}
              onFocus={() => {
                if (suggestions.length > 0) setShowSuggestions(true);
              }}
              placeholder="Tìm theo kỹ năng (React, Java, DevOps), vị trí hoặc công ty..."
              aria-label="Từ khóa tìm việc"
              className="w-full h-10 pl-9 pr-8 bg-transparent text-[14px] text-ink placeholder:text-ink-faint focus:outline-none"
            />
            {localKeyword && (
              <button
                type="button"
                onClick={() => setLocalKeyword("")}
                aria-label="Xóa từ khóa"
                className="absolute right-2 p-1 text-ink-faint hover:text-ink cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}

            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-2 bg-surface border border-line rounded-surface shadow-pop z-50 overflow-hidden divide-y divide-line">
                {suggestions.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectSuggestion(item)}
                    className="w-full px-3.5 py-2.5 text-left text-[13px] hover:bg-mist flex items-center justify-between gap-3 transition-colors cursor-pointer"
                  >
                    <span className="font-medium text-ink truncate">{item.text}</span>
                    {item.companyName && (
                      <span className="text-[12px] text-ink-faint truncate shrink-0">
                        {item.companyName}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="hidden sm:block w-px h-6 bg-line shrink-0" aria-hidden="true" />

          <div className="relative sm:w-48 shrink-0 border-t sm:border-t-0 border-line pt-1 sm:pt-0">
            <select
              value={localLocation}
              onChange={(e) => setLocalLocation(e.target.value)}
              aria-label="Chọn địa điểm"
              className="w-full h-10 pl-3 pr-8 bg-transparent text-[14px] text-ink focus:outline-none cursor-pointer appearance-none truncate"
            >
              {LOCATIONS.map((loc) => (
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

          <Button type="submit" variant="primary" className="w-full sm:w-auto sm:px-5 shrink-0">
            Tìm việc
          </Button>
        </form>
      </div>
    </section>
  );
};

export default JobSearchBar;
