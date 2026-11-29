import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export const Pagination = ({
  page = 1,
  totalPages = 1,
  totalItems = 0,
  pageSize = 12,
  itemLabel = "việc",
  onPageChange,
  className = "",
}) => {
  if (totalPages <= 1 && totalItems === 0) return null;

  const start = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);

  const pages = [];
  const maxVisible = 5;
  let from = Math.max(1, page - 2);
  let to = Math.min(totalPages, from + maxVisible - 1);
  if (to - from < maxVisible - 1) {
    from = Math.max(1, to - maxVisible + 1);
  }
  for (let i = from; i <= to; i += 1) pages.push(i);

  return (
    <div
      className={`flex flex-col sm:flex-row items-center justify-between gap-3 pt-6 ${className}`}
    >
      <p className="text-[13px] text-ink-soft tabular-nums">
        {totalItems > 0
          ? `Hiển thị ${start}–${end} trong ${totalItems.toLocaleString("vi-VN")} ${itemLabel}`
          : ""}
      </p>

      {totalPages > 1 && (
        <nav aria-label="Phân trang" className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onPageChange?.(page - 1)}
            disabled={page <= 1}
            className="h-10 sm:h-9 px-3 rounded-control border border-line-strong bg-surface text-[13px] font-medium text-ink hover:border-petrol-600 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            <span>Trước</span>
          </button>

          {from > 1 && (
            <>
              <button
                type="button"
                onClick={() => onPageChange?.(1)}
                className="w-9 h-9 rounded-control border border-line bg-surface text-[13px] font-medium text-ink hover:border-petrol-600 cursor-pointer tabular-nums"
              >
                1
              </button>
              {from > 2 && <span className="px-1 text-ink-faint">…</span>}
            </>
          )}

          {pages.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange?.(p)}
              aria-current={p === page ? "page" : undefined}
              className={`w-9 h-9 rounded-control text-[13px] font-medium transition-colors cursor-pointer tabular-nums ${
                p === page
                  ? "bg-petrol-700 text-white border border-petrol-700"
                  : "bg-surface text-ink border border-line hover:border-petrol-600"
              }`}
            >
              {p}
            </button>
          ))}

          {to < totalPages && (
            <>
              {to < totalPages - 1 && <span className="px-1 text-ink-faint">…</span>}
              <button
                type="button"
                onClick={() => onPageChange?.(totalPages)}
                className="w-9 h-9 rounded-control border border-line bg-surface text-[13px] font-medium text-ink hover:border-petrol-600 cursor-pointer tabular-nums"
              >
                {totalPages}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => onPageChange?.(page + 1)}
            disabled={page >= totalPages}
            className="h-10 sm:h-9 px-3 rounded-control border border-line-strong bg-surface text-[13px] font-medium text-ink hover:border-petrol-600 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <span>Sau</span>
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
  );
};

export default Pagination;
