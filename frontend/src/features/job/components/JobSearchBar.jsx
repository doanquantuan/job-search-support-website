import React, { useState, useEffect, useRef } from 'react';
import { useJobStore } from '@/store/useJobStore';
import { PillSearchBar } from '@/components/common/PillSearchBar';
import { LOCATIONS } from '@/constants/jobFilters';
import jobApi from '../services/jobApi';

export const JobSearchBar = () => {
  const { keyword, location, setKeyword, setLocation, fetchJobs } = useJobStore();

  const [localKeyword, setLocalKeyword] = useState(keyword);
  const [localLocation, setLocalLocation] = useState(location);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const searchContainerRef = useRef(null);

  useEffect(() => {
    setLocalKeyword(keyword);
  }, [keyword]);

  useEffect(() => {
    setLocalLocation(location);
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
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = (e) => {
    if (e) e.preventDefault();
    setShowSuggestions(false);
    setKeyword(localKeyword);
    setLocation(localLocation);
    fetchJobs();
  };

  const handleSelectSuggestion = (item) => {
    setLocalKeyword(item.text);
    setKeyword(item.text);
    setShowSuggestions(false);
    fetchJobs();
  };

  const suggestionsDropdown =
    showSuggestions && suggestions.length > 0 ? (
      <div className="absolute left-0 right-0 top-full mt-2 bg-white border border-[#D5E2E7] rounded-[4px] shadow-float z-50 overflow-hidden divide-y divide-slate-100">
        {suggestions.map((item, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handleSelectSuggestion(item)}
            className="w-full px-3.5 py-2.5 text-left text-[14px] hover:bg-[#EFF6F8] flex items-center justify-between gap-3 transition-colors cursor-pointer"
          >
            <span className="font-medium text-[#152329] truncate">{item.text}</span>
            {item.companyName && (
              <span className="text-[12px] text-[#6A7C85] truncate shrink-0">
                {item.companyName}
              </span>
            )}
          </button>
        ))}
      </div>
    ) : null;

  return (
    <section
      className="pt-5 pb-6"
      style={{
        backgroundImage: 'linear-gradient(270deg, #006D87 0%, #002F3D 74%)',
      }}
    >
      <div className="max-w-[1384px] mx-auto px-4 sm:px-6 space-y-3.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-white">
          <h1 className="text-[22px] sm:text-[26px] leading-[1.25] font-bold tracking-tight">
            Tìm việc làm Công nghệ Thông tin
          </h1>
          <p className="text-[14px] text-[#9FC5D1]">
            Cập nhật liên tục từ các doanh nghiệp công nghệ hàng đầu Việt Nam
          </p>
        </div>

        <PillSearchBar
          keyword={localKeyword}
          onKeywordChange={setLocalKeyword}
          onKeywordFocus={() => {
            if (suggestions.length > 0) setShowSuggestions(true);
          }}
          placeholder="Tìm kiếm vị trí, kỹ năng (React, Java, DevOps...), công ty..."
          location={localLocation}
          onLocationChange={(val) => {
            setLocalLocation(val);
            setLocation(val);
            fetchJobs();
          }}
          locationOptions={LOCATIONS}
          submitLabel="Tìm kiếm"
          onSubmit={handleSearch}
          inputContainerRef={searchContainerRef}
          suggestionsSlot={suggestionsDropdown}
        />
      </div>
    </section>
  );
};
