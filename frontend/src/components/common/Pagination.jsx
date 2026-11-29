import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export const Pagination = ({
  currentPage = 1,
  totalPages = 1,
  onPageChange,
  totalItems,
  itemName = 'doanh nghiệp',
  className = '',
}) => {
  if (totalPages <= 1) return null;

  const getPageNumbers = () => {
    const pages = [];
    const delta = 1;

    for (let i = 1; i <= totalPages; i++) {
      if (
        i === 1 ||
        i === totalPages ||
        (i >= currentPage - delta && i <= currentPage + delta)
      ) {
        pages.push(i);
      } else if (pages[pages.length - 1] !== '...') {
        pages.push('...');
      }
    }

    return pages;
  };

  const pages = getPageNumbers();

  const handleSelectPage = (page) => {
    if (page !== currentPage && page >= 1 && page <= totalPages) {
      onPageChange(page);
    }
  };

  return (
    <div
      className={`flex flex-col sm:flex-row items-center justify-between gap-4 pt-5 pb-2 border-t border-[#D5E2E7] font-sans ${className}`}
    >
      <div className="text-[13px] text-[#465860] order-2 sm:order-1 tabular-nums">
        {totalItems !== undefined ? (
          <span>
            Trang <strong className="text-[#152329] font-semibold">{currentPage}</strong> /{' '}
            <strong className="text-[#152329] font-semibold">{totalPages}</strong> ({totalItems}{' '}
            {itemName})
          </span>
        ) : (
          <span>
            Trang <strong className="text-[#152329] font-semibold">{currentPage}</strong> /{' '}
            <strong className="text-[#152329] font-semibold">{totalPages}</strong>
          </span>
        )}
      </div>

      <nav aria-label="Pagination" className="flex items-center gap-1.5 order-1 sm:order-2">
        <button
          type="button"
          disabled={currentPage === 1}
          onClick={() => handleSelectPage(currentPage - 1)}
          className="h-9 px-3 bg-white hover:border-[#005F78] hover:text-[#005F78] border border-[#D5E2E7] text-[#465860] rounded-[4px] inline-flex items-center gap-1 text-[13px] font-medium disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          title="Trang trước"
        >
          <ChevronLeft className="w-4 h-4" />
          <span className="hidden sm:inline">Trước</span>
        </button>

        <div className="flex items-center gap-1 bg-white p-1 rounded-[4px] border border-[#D5E2E7]">
          {pages.map((item, idx) => {
            if (item === '...') {
              return (
                <span
                  key={`ellipsis-${idx}`}
                  className="w-8 h-8 flex items-center justify-center text-[12px] text-[#6A7C85] select-none"
                >
                  ...
                </span>
              );
            }

            const pageNum = item;
            const isActive = currentPage === pageNum;

            return (
              <button
                key={pageNum}
                type="button"
                onClick={() => handleSelectPage(pageNum)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-8 h-8 text-[13px] font-semibold rounded-[4px] transition-colors flex items-center justify-center cursor-pointer tabular-nums ${
                  isActive
                    ? 'bg-[#005F78] text-white'
                    : 'text-[#465860] hover:bg-[#EFF6F8] hover:text-[#005F78]'
                }`}
              >
                {pageNum}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={currentPage === totalPages}
          onClick={() => handleSelectPage(currentPage + 1)}
          className="h-9 px-3 bg-white hover:border-[#005F78] hover:text-[#005F78] border border-[#D5E2E7] text-[#465860] rounded-[4px] inline-flex items-center gap-1 text-[13px] font-medium disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          title="Trang sau"
        >
          <span className="hidden sm:inline">Sau</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </nav>
    </div>
  );
};

export default Pagination;
