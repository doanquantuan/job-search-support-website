import { useState, useEffect } from 'react';
import { AppHeader } from '@/components/common/AppHeader';
import { AppFooter } from '@/components/common/AppFooter';
import { SelectDropdown } from '@/components/common/SelectDropdown';
import { CompanyHero } from '@/features/company/components/CompanyHero';
import { CompanyFilterSidebar } from '@/features/company/components/CompanyFilterSidebar';
import { CompanyCard } from '@/features/company/components/CompanyCard';
import { SlidersHorizontal } from 'lucide-react';
import { Pagination } from '@/components/common/Pagination';
import { EmptyState } from '@/components/ui';
import { useCompanyStore } from '@/store/useCompanyStore';
import { companyApi } from '@/features/company/services/companyApi';

const emptyFilters = { industries: [], provinces: [], sizes: [] };

export const CompanyListPage = () => {
  const {
    companies,
    loading,
    error,
    totalCount,
    totalPages,
    currentPage,
    itemsPerPage,
    searchTerm,
    location,
    selectedIndustries,
    selectedSizes,
    sortBy,
    setHeroSearch,
    setLocation,
    setSelectedIndustries,
    setSelectedSizes,
    setSortBy,
    setCurrentPage,
    resetFilters,
    fetchCompanies,
  } = useCompanyStore();

  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [filters, setFilters] = useState(emptyFilters);
  const [filtersError, setFiltersError] = useState('');
  const [filterReload, setFilterReload] = useState(0);
  const [listReload, setListReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setFiltersError('');
    companyApi.getCompanyFilters(controller.signal)
      .then((data) => { if (!controller.signal.aborted) setFilters(data); })
      .catch(() => {
        if (!controller.signal.aborted) setFiltersError('Không tải được bộ lọc công ty.');
      });
    return () => controller.abort();
  }, [filterReload]);

  useEffect(() => {
    const controller = new AbortController();
    fetchCompanies({ signal: controller.signal });
    return () => controller.abort();
  }, [
    searchTerm,
    location,
    selectedIndustries,
    selectedSizes,
    sortBy,
    currentPage,
    fetchCompanies,
    listReload,
  ]);

  const locationOptions = [
    { value: 'all', label: 'Tất cả địa điểm' },
    ...filters.provinces.map((province) => ({ value: province, label: province })),
  ];
  const sidebarProps = {
    industries: filters.industries,
    sizes: filters.sizes,
    selectedIndustries,
    onIndustryChange: setSelectedIndustries,
    selectedSizes,
    onSizeChange: setSelectedSizes,
    onResetFilters: resetFilters,
    filtersError,
    onRetryFilters: () => setFilterReload((count) => count + 1),
  };

  const startResult = totalCount === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endResult = Math.min(currentPage * itemsPerPage, totalCount);

  return (
    <div className="min-h-screen bg-[#F4F7F9] text-[#152329] flex flex-col font-sans">
      <AppHeader />

      <CompanyHero
        onSearch={setHeroSearch}
        initialSearch={searchTerm}
        initialLocation={location}
        locationOptions={locationOptions}
        totalCount={totalCount}
      />

      {/* Khung rộng đồng bộ 1384px với Header & trang Việc làm */}
      <main className="flex-1 max-w-[1384px] w-full mx-auto px-4 sm:px-6 py-7 space-y-5">
        {filters.provinces.length > 0 && (
          <div aria-label="Lọc công ty theo địa điểm" role="group" className="flex flex-wrap items-center gap-x-5 gap-y-1 border-b border-[#D5E2E7]">
            {locationOptions.map((tab) => {
              const active = location === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setLocation(tab.value)}
                  className={`py-2.5 border-b-2 -mb-px text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'border-[#005F78] text-[#005F78] font-semibold'
                      : 'border-transparent text-[#465860] hover:text-[#005F78]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}

        <div className="flex flex-col lg:flex-row items-start gap-6">
          {/* Desktop Sidebar */}
          <div className="hidden lg:block w-[260px] shrink-0 border-r border-[#D5E2E7] pr-6">
            <CompanyFilterSidebar {...sidebarProps} />
          </div>

          {/* Right: Company Grid */}
          <div className="flex-1 min-w-0 w-full space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-[#D5E2E7] pb-2">
              <div className="flex items-center justify-between sm:justify-start gap-3">
                <span className="text-[15px] text-[#465860] tabular-nums">
                  Hiển thị <strong className="text-[#152329] font-semibold">{startResult}–{endResult}</strong> /{' '}
                  <strong className="text-[#152329] font-semibold">{totalCount}</strong> doanh nghiệp
                </span>

                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
                  aria-expanded={mobileFilterOpen}
                  className="lg:hidden inline-flex h-9 items-center gap-1.5 text-sm font-medium text-[#005F78] hover:underline cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Bộ lọc</span>
                </button>
              </div>

              <div className="ml-auto">
                <SelectDropdown
                  value={sortBy}
                  onChange={setSortBy}
                  options={[
                    { value: 'default', label: 'Mới nhất' },
                    { value: 'views', label: 'Lượt xem nhiều nhất' },
                    { value: 'name', label: 'Tên doanh nghiệp (A - Z)' },
                  ]}
                  prefixLabel="Sắp xếp:"
                  variant="pill-inline"
                  align="right"
                  menuWidthClass="w-56"
                  ariaLabel="Sắp xếp công ty"
                />
              </div>
            </div>

            {mobileFilterOpen && (
              <div className="lg:hidden border-b border-[#D5E2E7] pb-4">
                <CompanyFilterSidebar {...sidebarProps} />
              </div>
            )}

            {loading && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5, 6].map((sk) => (
                  <div
                    key={sk}
                    className="bg-white border border-[#D5E2E7] rounded-[4px] h-[256px]"
                  />
                ))}
              </div>
            )}

            {!loading && error && (
              <EmptyState
                title="Không tải được danh sách công ty"
                description="Vui lòng thử tải lại danh sách."
                actionLabel="Thử lại"
                onAction={() => setListReload((count) => count + 1)}
              />
            )}

            {!loading && !error && companies.length === 0 && (
              <EmptyState
                title="Không tìm thấy công ty phù hợp"
                description="Thử tìm kiếm với từ khóa khác hoặc xóa bớt các tiêu chí lọc."
                actionLabel="Xóa tất cả bộ lọc"
                onAction={resetFilters}
              />
            )}

            {!loading && !error && companies.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {companies.map((company) => (
                  <CompanyCard key={company.id} company={company} />
                ))}
              </div>
            )}

            {!loading && !error && totalPages > 1 && (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                totalItems={totalCount}
                itemName="doanh nghiệp"
                onPageChange={(page) => {
                  setCurrentPage(page);
                  window.scrollTo({ top: 200, behavior: 'smooth' });
                }}
              />
            )}
          </div>
        </div>
      </main>

      <AppFooter />
    </div>
  );
};

export default CompanyListPage;
