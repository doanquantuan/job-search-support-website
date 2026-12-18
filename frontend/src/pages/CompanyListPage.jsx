import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AppHeader } from '@/components/common/AppHeader';
import { AppFooter } from '@/components/common/AppFooter';
import { SelectDropdown } from '@/components/common/SelectDropdown';
import { CompanyHero } from '@/features/company/components/CompanyHero';
import { CompanyFilterSidebar } from '@/features/company/components/CompanyFilterSidebar';
import { CompanyCard } from '@/features/company/components/CompanyCard';
import { AlertCircle, SlidersHorizontal } from 'lucide-react';
import { Pagination } from '@/components/common/Pagination';
import { EmptyState } from '@/components/ui';
import { useCompanyStore } from '@/store/useCompanyStore';
import { COMPANY_LIST_TABS as CATEGORY_TABS } from '@/constants/categories';

const VALID_TABS = new Set(CATEGORY_TABS.map((t) => t.id));
const VALID_SORTS = new Set(['default', 'jobs', 'views', 'name']);

const parseArrayParam = (raw) =>
  raw
    ? raw
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean)
    : [];

export const CompanyListPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const isHydratedRef = useRef(false);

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
    activeTab,
    selectedIndustries,
    selectedSizes,
    sortBy,
    setHeroSearch,
    setActiveTab,
    setSelectedIndustries,
    setSelectedSizes,
    setSortBy,
    setCurrentPage,
    hydrateFilters,
    resetFilters,
    fetchCompanies,
  } = useCompanyStore();

  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Hydrate bộ lọc từ URL khi mở trang lần đầu
  useEffect(() => {
    const urlSearch = searchParams.get('search') || '';
    const urlLocation = searchParams.get('location') || 'all';
    const rawTab = searchParams.get('tab') || 'all';
    const urlTab = VALID_TABS.has(rawTab) ? rawTab : 'all';
    const urlIndustries = parseArrayParam(searchParams.get('industries'));
    const urlSizes = parseArrayParam(searchParams.get('sizes'));
    const rawSort = searchParams.get('sort') || 'default';
    const urlSort = VALID_SORTS.has(rawSort) ? rawSort : 'default';
    const parsedPage = parseInt(searchParams.get('page') || '1', 10);
    const urlPage = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

    hydrateFilters({
      searchTerm: urlSearch,
      location:
        urlTab === 'Hà Nội' || urlTab === 'TP. Hồ Chí Minh' ? urlTab : urlLocation,
      activeTab: urlTab,
      selectedIndustries: urlIndustries,
      selectedSizes: urlSizes,
      sortBy: urlSort,
      currentPage: urlPage,
    });
    isHydratedRef.current = true;
    fetchCompanies();
  }, []);

  // Đồng bộ URL + gọi API khi bộ lọc hoặc trang thay đổi sau khi hydrate
  useEffect(() => {
    if (!isHydratedRef.current) return;

    const nextParams = new URLSearchParams();
    if (searchTerm && searchTerm.trim()) nextParams.set('search', searchTerm.trim());
    if (location && location !== 'all') nextParams.set('location', location);
    if (activeTab && activeTab !== 'all') nextParams.set('tab', activeTab);
    if (selectedIndustries.length > 0) {
      nextParams.set('industries', selectedIndustries.join(','));
    }
    if (selectedSizes.length > 0) {
      nextParams.set('sizes', selectedSizes.join(','));
    }
    if (sortBy && sortBy !== 'default') nextParams.set('sort', sortBy);
    if (currentPage > 1) nextParams.set('page', String(currentPage));

    setSearchParams(nextParams, { replace: true });
    fetchCompanies();
  }, [
    searchTerm,
    location,
    activeTab,
    selectedIndustries,
    selectedSizes,
    sortBy,
    currentPage,
  ]);

  const startResult = totalCount === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endResult = Math.min(currentPage * itemsPerPage, totalCount);

  return (
    <div className="min-h-screen bg-[#F4F7F9] text-[#152329] flex flex-col font-sans">
      <AppHeader />

      <CompanyHero
        onSearch={setHeroSearch}
        initialSearch={searchTerm}
        initialLocation={location}
        totalCount={totalCount}
      />

      {/* Khung rộng đồng bộ 1384px với Header & trang Việc làm */}
      <main className="flex-1 max-w-[1384px] w-full mx-auto px-4 sm:px-6 py-7 space-y-5">
        {/* Category Tabs sắc góc 4px đồng bộ */}
        <div className="flex items-center gap-2.5 overflow-x-auto pb-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          {CATEGORY_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-[4px] text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#005F78] text-white'
                    : 'bg-white border border-[#D5E2E7] text-[#465860] hover:border-[#005F78] hover:text-[#005F78]'
                }`}
              >
                {tab.label.replace(/^★\s*/, '')}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col lg:flex-row items-start gap-6">
          {/* Desktop Sidebar */}
          <div className="hidden lg:block w-[280px] shrink-0">
            <CompanyFilterSidebar
              selectedIndustries={selectedIndustries}
              onIndustryChange={setSelectedIndustries}
              selectedSizes={selectedSizes}
              onSizeChange={setSelectedSizes}
              onResetFilters={resetFilters}
            />
          </div>

          {/* Right: Company Grid */}
          <div className="flex-1 min-w-0 w-full space-y-5">
            <div className="bg-white border border-[#D5E2E7] rounded-[4px] px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center justify-between sm:justify-start gap-3">
                <span className="text-[15px] text-[#465860] tabular-nums">
                  Hiển thị <strong className="text-[#152329] font-semibold">{startResult}–{endResult}</strong> /{' '}
                  <strong className="text-[#152329] font-semibold">{totalCount}</strong> doanh nghiệp
                </span>

                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
                  className="lg:hidden h-8 px-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[12px] font-medium text-[#465860] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Bộ lọc</span>
                </button>
              </div>

              <div className="self-end sm:self-auto">
                <SelectDropdown
                  value={sortBy}
                  onChange={setSortBy}
                  options={[
                    { value: 'default', label: 'Phù hợp nhất' },
                    { value: 'jobs', label: 'Nhiều việc tuyển nhất' },
                    { value: 'views', label: 'Được xem nhiều nhất' },
                    { value: 'name', label: 'Tên doanh nghiệp (A - Z)' },
                  ]}
                  prefixLabel="Sắp xếp:"
                  align="right"
                  menuWidthClass="w-56"
                  ariaLabel="Sắp xếp công ty"
                />
              </div>
            </div>

            {mobileFilterOpen && (
              <div className="lg:hidden">
                <CompanyFilterSidebar
                  selectedIndustries={selectedIndustries}
                  onIndustryChange={setSelectedIndustries}
                  selectedSizes={selectedSizes}
                  onSizeChange={setSelectedSizes}
                  onResetFilters={resetFilters}
                />
              </div>
            )}

            {error && !loading && (
              <div className="bg-red-50 border border-red-200 rounded-[4px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[13px] text-red-700">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
                <button
                  type="button"
                  onClick={fetchCompanies}
                  className="px-3 py-1.5 rounded-[4px] bg-white border border-red-300 text-red-700 font-semibold hover:bg-red-100 transition-colors cursor-pointer self-start sm:self-auto"
                >
                  Thử lại
                </button>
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

            {!loading && !error && companies.length === 0 && (
              <EmptyState
                title="Không tìm thấy công ty phù hợp"
                description="Thử tìm kiếm với từ khóa khác hoặc xóa bớt các tiêu chí lọc."
                actionLabel="Xóa tất cả bộ lọc"
                onAction={resetFilters}
              />
            )}

            {!loading && companies.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {companies.map((company) => (
                  <CompanyCard key={company.id} company={company} />
                ))}
              </div>
            )}

            {!loading && totalPages > 1 && (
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
