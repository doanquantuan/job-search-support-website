import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Button, Tag } from '@/components/ui';
import {
  COMPANY_LOCATIONS as LOCATIONS,
  POPULAR_COMPANY_KEYWORDS as POPULAR_KEYWORDS,
} from '@/constants/jobFilters';

export const CompanyHero = ({ onSearch, initialSearch = '', initialLocation = 'all', totalCount = 0 }) => {
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [selectedLocation, setSelectedLocation] = useState(initialLocation);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch({ search: searchTerm, location: selectedLocation });
  };

  const handleKeywordClick = (keyword) => {
    setSearchTerm(keyword);
    onSearch({ search: keyword, location: selectedLocation });
  };

  return (
    <section className="bg-paper-raised border-b border-line py-7 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-5">
        <div className="space-y-1">
          <p className="font-mono text-[12px] text-ink-faint uppercase tracking-wider">
            Danh mục doanh nghiệp IT
          </p>
          <div className="flex flex-wrap items-baseline gap-3">
            <h1 className="text-[28px] sm:text-[32px] leading-[1.2] font-bold tracking-tight text-ink">
              Doanh nghiệp đang tuyển
            </h1>
            {totalCount > 0 && (
              <span className="font-mono text-[13px] text-ink-soft tabular-nums">
                {totalCount} công ty
              </span>
            )}
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col md:flex-row items-stretch bg-paper border border-ink rounded-[6px] p-1.5 gap-1.5 max-w-3xl"
        >
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Nhập tên công ty hoặc lĩnh vực..."
            className="flex-1 h-10 px-3 bg-transparent text-[14px] text-ink placeholder:text-ink-faint focus:outline-none"
          />

          <div className="hidden md:block w-px bg-line my-1.5" />

          <div className="relative md:w-48 shrink-0">
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              aria-label="Địa điểm"
              className="w-full h-10 pl-3 pr-7 bg-transparent text-[14px] text-ink focus:outline-none cursor-pointer appearance-none"
            >
              {LOCATIONS.map((loc) => (
                <option key={loc.value} value={loc.value}>
                  {loc.label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-ink-soft absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <Button type="submit" variant="marker" className="md:px-6 shrink-0">
            Tìm công ty
          </Button>
        </form>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[12px] text-ink-faint mr-1">Gợi ý:</span>
          {POPULAR_KEYWORDS.map((kw) => (
            <Tag key={kw} onClick={() => handleKeywordClick(kw)}>
              {kw}
            </Tag>
          ))}
        </div>
      </div>
    </section>
  );
};

export default CompanyHero;
