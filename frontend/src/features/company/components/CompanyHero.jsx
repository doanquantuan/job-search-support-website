import React, { useState, useEffect } from 'react';
import { PillSearchBar } from '@/components/common/PillSearchBar';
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

  useEffect(() => {
    setSearchTerm(initialSearch);
  }, [initialSearch]);

  useEffect(() => {
    setSelectedLocation(initialLocation);
  }, [initialLocation]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch({ search: searchTerm, location: selectedLocation });
  };

  const handleKeywordClick = (keyword) => {
    setSearchTerm(keyword);
    onSearch({ search: keyword, location: selectedLocation });
  };

  return (
    <section
      className="text-white pt-6 pb-7"
      style={{
        backgroundImage: 'linear-gradient(270deg, #006D87 0%, #002F3D 74%)',
      }}
    >
      <div className="max-w-[1384px] mx-auto px-4 sm:px-6 space-y-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <h1 className="text-[24px] sm:text-[30px] leading-[1.25] font-bold tracking-tight">
              Khám phá doanh nghiệp đang tuyển dụng
            </h1>
            {totalCount > 0 && (
              <span className="text-[15px] text-[#9FC5D1] tabular-nums">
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
          onKeywordChange={setSearchTerm}
          placeholder="Nhập tên công ty hoặc lĩnh vực hoạt động..."
          location={selectedLocation}
          onLocationChange={setSelectedLocation}
          locationOptions={LOCATIONS}
          submitLabel="Tìm công ty"
          onSubmit={handleSubmit}
        />

        <div className="flex flex-wrap items-center gap-2 text-[12px]">
          <span className="text-[#9FC5D1]">Tìm kiếm phổ biến:</span>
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
