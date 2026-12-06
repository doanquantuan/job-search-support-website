import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

/**
 * Breadcrumb đồng bộ cho các trang chi tiết Việc làm & Công ty.
 * items: Array<{ label: string, to?: string }>
 */
export const PageBreadcrumb = ({ items = [], className = '' }) => {
  if (!items.length) return null;

  return (
    <nav
      aria-label="Breadcrumb"
      className={`flex items-center gap-1.5 text-[13px] text-[#6A7C85] overflow-hidden ${className}`}
    >
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <React.Fragment key={`${item.label}-${idx}`}>
            {idx > 0 && <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-300" />}
            {isLast || !item.to ? (
              <span className="font-semibold text-[#152329] truncate">{item.label}</span>
            ) : (
              <Link
                to={item.to}
                className="hover:text-[#005F78] transition-colors shrink-0 font-medium"
              >
                {item.label}
              </Link>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
};

export default PageBreadcrumb;
