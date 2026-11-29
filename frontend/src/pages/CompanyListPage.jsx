import React, { useState, useEffect } from "react";
import { SlidersHorizontal } from "lucide-react";
import { AppHeader } from "@/components/common/AppHeader";
import { AppFooter } from "@/components/common/AppFooter";
import { CompanyFilterSidebar } from "@/features/company/components/CompanyFilterSidebar";
import { CompanyCard } from "@/features/company/components/CompanyCard";
import {
  EmptyState,
  Pagination,
  SearchBar,
  Tag,
} from "@/components/ui";
import { useCompanyStore } from "@/store/useCompanyStore";
import { COMPANY_LIST_TABS as CATEGORY_TABS } from "@/constants/categories";

export const CompanyListPage = () => {
  const {
    companies,
    loading,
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
    resetFilters,
    fetchCompanies,
  } = useCompanyStore();

  const [localKeyword, setLocalKeyword] = useState(searchTerm || "");
  const [localLocation, setLocalLocation] = useState(location || "");
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  useEffect(() => {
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

  const handleSearchSubmit = (e) => {
    e?.preventDefault();
    setHeroSearch(localKeyword.trim(), localLocation);
  };

  return (
    <div className="min-h-screen bg-mist text-ink flex flex-col font-sans">
      <AppHeader />

      {/* Đầu trang tìm kiếm công ty */}
      <section className="bg-surface border-b border-line py-7">
        <div className="max-w-page mx-auto px-4 md:px-6 xl:px-8 space-y-4">
          <div className="space-y-1">
            <h1 className="text-[28px] sm:text-[30px] leading-[1.25] font-bold text-ink tabular-nums">
              {totalCount > 0
                ? `${totalCount.toLocaleString("vi-VN")} công ty công nghệ`
                : "Công ty công nghệ"}
            </h1>
            <p className="text-[15px] text-ink-soft">
              Tìm hiểu môi trường làm việc, quy mô và các vị trí đang tuyển tại từng doanh nghiệp.
            </p>
          </div>

          <SearchBar
            keyword={localKeyword}
            onKeywordChange={setLocalKeyword}
            location={localLocation}
            onLocationChange={setLocalLocation}
            onSubmit={handleSearchSubmit}
            placeholder="Tìm theo tên công ty hoặc lĩnh vực..."
            submitLabel="Tìm công ty"
            submitVariant="accent"
            className="max-w-4xl"
          />
        </div>
      </section>

      <main className="flex-1 max-w-page w-full mx-auto px-4 md:px-6 xl:px-8 py-7 space-y-6">
        {/* Hàng chip lĩnh vực cuộn ngang */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          {CATEGORY_TABS.map((tab) => (
            <Tag
              key={tab.id}
              active={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="whitespace-nowrap shrink-0"
            >
              {tab.label.replace(/^★\s*/, "")}
            </Tag>
          ))}
        </div>

        <div className="flex flex-col lg:flex-row items-start gap-6">
          {/* Sidebar bộ lọc trên desktop */}
          <div className="hidden lg:block w-64 shrink-0">
            <CompanyFilterSidebar
              selectedIndustries={selectedIndustries}
              onIndustryChange={setSelectedIndustries}
              selectedSizes={selectedSizes}
              onSizeChange={setSelectedSizes}
              onResetFilters={resetFilters}
            />
          </div>

          {/* Danh sách công ty dạng hàng ngang */}
          <div className="flex-1 min-w-0 w-full space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-line">
              <div className="flex items-center justify-between sm:justify-start gap-3">
                <span className="text-[13px] text-ink-soft tabular-nums">
                  <strong className="text-ink font-semibold">{totalCount}</strong> công ty
                </span>

                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
                  className="lg:hidden h-9 px-3 rounded-control border border-line-strong bg-surface text-[13px] font-medium text-ink inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                  <span>Bộ lọc</span>
                </button>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                <label htmlFor="company-sort" className="text-[13px] text-ink-soft">
                  Sắp xếp:
                </label>
                <select
                  id="company-sort"
                  value={sortBy === "views" ? "default" : sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="h-9 px-3 rounded-control border border-line-strong bg-surface text-[13px] font-medium text-ink focus:outline-none focus:border-petrol-600 cursor-pointer"
                >
                  <option value="default">Phù hợp nhất</option>
                  <option value="jobs">Nhiều việc đang mở nhất</option>
                  <option value="name">Tên công ty (A–Z)</option>
                </select>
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

            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-24 rounded-surface border border-line bg-surface animate-pulse"
                  />
                ))}
              </div>
            ) : companies.length === 0 ? (
              <EmptyState
                title="Chưa có công ty nào khớp bộ lọc này."
                description="Thử tìm bằng từ khóa khác hoặc bỏ bớt tiêu chí lọc."
                actionLabel="Xóa bộ lọc"
                onAction={resetFilters}
              />
            ) : (
              <div className="space-y-3">
                {companies.map((company) => (
                  <CompanyCard key={company.id || company.companyId} company={company} />
                ))}
              </div>
            )}

            {!loading && companies.length > 0 && (
              <Pagination
                page={currentPage}
                totalPages={totalPages}
                totalItems={totalCount}
                pageSize={itemsPerPage}
                itemLabel="công ty"
                onPageChange={(page) => {
                  setCurrentPage(page);
                  window.scrollTo({ top: 180, behavior: "smooth" });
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
