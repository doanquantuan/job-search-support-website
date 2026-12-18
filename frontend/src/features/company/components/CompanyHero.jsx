import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { PillSearchBar } from '@/components/common/PillSearchBar';
import { CompanyLogo } from '@/components/common/CompanyLogo';
import { companyApi } from '@/features/company/services/companyApi';
import {
  COMPANY_LOCATIONS as LOCATIONS,
  POPULAR_COMPANY_KEYWORDS as POPULAR_KEYWORDS,
} from '@/constants/jobFilters';

export const CompanyHero = ({
  onSearch,
  initialSearch = '',
  initialLocation = 'all',
  totalCount = 0,
}) => {
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [selectedLocation, setSelectedLocation] = useState(initialLocation);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputContainerRef = useRef(null);

  useEffect(() => {
    setSearchTerm(initialSearch);
  }, [initialSearch]);

  useEffect(() => {
    setSelectedLocation(initialLocation);
  }, [initialLocation]);

  // Đóng dropdown gợi ý khi click ra ngoài
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (inputContainerRef.current && !inputContainerRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounce gợi ý tên công ty
  useEffect(() => {
    const trimmed = searchTerm.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }

    const abortController = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const items = await companyApi.suggestCompanies(trimmed, 5, abortController.signal);
        if (!abortController.signal.aborted) {
          setSuggestions(items);
        }
      } catch {
        // Bỏ qua lỗi khi request bị hủy
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      abortController.abort();
    };
  }, [searchTerm]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setShowSuggestions(false);
    onSearch({ search: searchTerm, location: selectedLocation });
  };

  const handleKeywordClick = (keyword) => {
    setSearchTerm(keyword);
    setShowSuggestions(false);
    onSearch({ search: keyword, location: selectedLocation });
  };

  const handleSelectSuggestion = (item) => {
    setSearchTerm(item.companyName || '');
    setShowSuggestions(false);
    onSearch({ search: item.companyName || '', location: selectedLocation });
  };

  const suggestionsSlot =
    showSuggestions && suggestions.length > 0 ? (
      <div className="absolute left-0 right-0 top-full mt-2 bg-white border border-[#D5E2E7] rounded-[4px] shadow-lg z-30 overflow-hidden text-[#152329]">
        <div className="px-3 py-1.5 text-[11px] font-semibold text-[#4F616A] bg-[#F4F7F9] border-b border-[#E5E9F0]">
          Gợi ý doanh nghiệp
        </div>
        <ul className="divide-y divide-[#E5E9F0]">
          {suggestions.map((item) => (
            <li key={item.companyId} className="flex items-center justify-between hover:bg-[#EFF6F8]">
              <button
                type="button"
                onClick={() => handleSelectSuggestion(item)}
                className="flex-1 flex items-center gap-3 px-3 py-2 text-left cursor-pointer min-w-0"
              >
                <CompanyLogo
                  src={item.logo}
                  name={item.companyName}
                  size="sm"
                  className="w-8 h-8 rounded-[4px] shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold text-[#152329] truncate">
                    {item.companyName}
                  </p>
                  <p className="text-[11px] text-[#4F616A] truncate">
                    {[item.industry, item.province].filter(Boolean).join(' · ')}
                  </p>
                </div>
              </button>
              <Link
                to={`/companies/${item.companyId}`}
                onClick={() => setShowSuggestions(false)}
                className="px-3 py-2 text-[12px] font-medium text-[#005F78] hover:underline shrink-0"
              >
                Xem
              </Link>
            </li>
          ))}
        </ul>
      </div>
    ) : null;

  return (
    <section className="bg-[#003B4C] text-white pt-6 pb-7">
      <div className="max-w-[1384px] mx-auto px-4 sm:px-6 space-y-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <h1 className="text-[24px] sm:text-[30px] leading-[1.25] font-semibold tracking-tight text-balance">
              Khám phá doanh nghiệp đang{'\u00A0'}tuyển{'\u00A0'}dụng
            </h1>
            {totalCount > 0 && (
              <span className="text-[15px] text-[#DCECF1] tabular-nums">
                ({totalCount} công ty)
              </span>
            )}
          </div>
          <p className="text-[15px] text-[#CBE0E7]">
            Tìm hiểu thông tin, quy mô, môi trường làm việc và các vị trí đang mở của doanh nghiệp CNTT.
          </p>
        </div>

        <PillSearchBar
          keyword={searchTerm}
          onKeywordChange={(val) => {
            setSearchTerm(val);
            setShowSuggestions(true);
          }}
          onKeywordFocus={() => setShowSuggestions(true)}
          inputContainerRef={inputContainerRef}
          suggestionsSlot={suggestionsSlot}
          placeholder="Nhập tên công ty hoặc lĩnh vực hoạt động..."
          location={selectedLocation}
          onLocationChange={setSelectedLocation}
          locationOptions={LOCATIONS}
          submitLabel="Tìm công ty"
          onSubmit={handleSubmit}
        />

        <div className="flex flex-wrap items-center gap-2 text-[12px]">
          <span className="text-[#DCECF1]">Tìm kiếm phổ biến:</span>
          {POPULAR_KEYWORDS.map((kw) => (
            <button
              key={kw}
              type="button"
              onClick={() => handleKeywordClick(kw)}
              className="px-2.5 py-1 rounded-[4px] bg-white/10 hover:bg-white/20 text-white font-medium transition-colors cursor-pointer"
            >
              {kw}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};

export default CompanyHero;
