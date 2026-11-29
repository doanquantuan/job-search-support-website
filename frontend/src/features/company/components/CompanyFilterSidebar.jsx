import React from 'react';
import { RotateCcw } from 'lucide-react';
import { COMPANY_SIDEBAR_INDUSTRIES as INDUSTRIES } from '@/constants/categories';
import { COMPANY_SIZES as SIZES } from '@/constants/jobFilters';
import { Panel } from '@/components/ui';

export const CompanyFilterSidebar = ({
  selectedIndustries = [],
  onIndustryChange,
  selectedSizes = [],
  onSizeChange,
  onResetFilters,
}) => {
  const handleToggleIndustry = (ind) => {
    if (selectedIndustries.includes(ind)) {
      onIndustryChange(selectedIndustries.filter((i) => i !== ind));
    } else {
      onIndustryChange([...selectedIndustries, ind]);
    }
  };

  const handleToggleSize = (sizeVal) => {
    if (selectedSizes.includes(sizeVal)) {
      onSizeChange(selectedSizes.filter((s) => s !== sizeVal));
    } else {
      onSizeChange([...selectedSizes, sizeVal]);
    }
  };

  const hasActiveFilters =
    selectedIndustries.length > 0 || selectedSizes.length > 0;

  return (
    <Panel className="p-4 space-y-5 sticky top-20">
      <div className="flex items-center justify-between pb-3 border-b border-line">
        <h3 className="font-mono text-[12px] font-medium uppercase tracking-wider text-ink">
          Bộ lọc
        </h3>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="text-[12px] text-status-rejected hover:underline font-medium inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Xóa</span>
          </button>
        )}
      </div>

      <div className="space-y-2.5">
        <h4 className="font-mono text-[11px] font-medium text-ink-faint uppercase tracking-wider">
          Lĩnh vực
        </h4>
        <div className="space-y-2">
          {INDUSTRIES.map(({ label }) => {
            const isChecked = selectedIndustries.includes(label);
            return (
              <label
                key={label}
                className="flex items-center gap-2.5 text-[13px] text-ink-soft hover:text-ink cursor-pointer select-none"
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => handleToggleIndustry(label)}
                  className="w-3.5 h-3.5 accent-[#15140F] rounded-[3px] cursor-pointer"
                />
                <span className={isChecked ? 'font-semibold text-ink' : ''}>
                  {label}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="space-y-2.5 pt-4 border-t border-line">
        <h4 className="font-mono text-[11px] font-medium text-ink-faint uppercase tracking-wider">
          Quy mô
        </h4>
        <div className="space-y-2">
          {SIZES.map(({ value, label }) => {
            const isChecked = selectedSizes.includes(value);
            return (
              <label
                key={value}
                className="flex items-center gap-2.5 text-[13px] text-ink-soft hover:text-ink cursor-pointer select-none"
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => handleToggleSize(value)}
                  className="w-3.5 h-3.5 accent-[#15140F] rounded-[3px] cursor-pointer"
                />
                <span className={isChecked ? 'font-semibold text-ink' : ''}>
                  {label}
                </span>
              </label>
            );
          })}
        </div>
      </div>
    </Panel>
  );
};

export default CompanyFilterSidebar;
