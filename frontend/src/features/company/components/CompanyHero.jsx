import { useState, useEffect } from 'react';
import { PillSearchBar } from '@/components/common/PillSearchBar';


export const CompanyHero = ({
  onSearch,
  initialSearch = '',
  initialLocation = 'all',
  totalCount = 0,
  locationOptions,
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
          onKeywordChange={setSearchTerm}
          placeholder="Nhập tên công ty hoặc lĩnh vực hoạt động..."
          location={selectedLocation}
          onLocationChange={setSelectedLocation}
          locationOptions={locationOptions}
          submitLabel="Tìm công ty"
          onSubmit={handleSubmit}
        />
      </div>
    </section>
  );
};

export default CompanyHero;
