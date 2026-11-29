import React from 'react';
import { RotateCcw } from 'lucide-react';
import { SectionCard } from '@/components/common/SectionCard';
import { COMPANY_SIDEBAR_INDUSTRIES as INDUSTRIES } from '@/constants/categories';
import { COMPANY_SIZES as SIZES } from '@/constants/jobFilters';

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
    <SectionCard
      title="Bộ lọc công ty"
      size="sm"
      className="sticky top-20"
      bodyClassName="p-4 space-y-5"
      rightAction={
        hasActiveFilters ? (
          <button
            type="button"
            onClick={onResetFilters}
            className="text-[12px] text-[#D98218] hover:underline font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Xóa lọc</span>
          </button>
        ) : null
      }
    >
      <div className="space-y-3">
        <h4 className="text-[12px] font-semibold text-[#6A7C85] uppercase tracking-wide">
          Lĩnh vực hoạt động
        </h4>
        <div className="space-y-2.5">
          {INDUSTRIES.map(({ label }) => {
            const isChecked = selectedIndustries.includes(label);
            return (
              <label
                key={label}
                className="flex items-center gap-2.5 text-[14px] text-[#465860] hover:text-[#005F78] cursor-pointer select-none"
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => handleToggleIndustry(label)}
                  className="w-4 h-4 accent-[#005F78] rounded-[2px] cursor-pointer"
                />
                <span className={isChecked ? 'font-semibold text-[#005F78]' : ''}>
                  {label}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="space-y-3 pt-4 border-t border-[#E5E9F0]">
        <h4 className="text-[12px] font-semibold text-[#6A7C85] uppercase tracking-wide">
          Quy mô nhân sự
        </h4>
        <div className="space-y-2.5">
          {SIZES.map(({ value, label }) => {
            const isChecked = selectedSizes.includes(value);
            return (
              <label
                key={value}
                className="flex items-center gap-2.5 text-[14px] text-[#465860] hover:text-[#005F78] cursor-pointer select-none"
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => handleToggleSize(value)}
                  className="w-4 h-4 accent-[#005F78] rounded-[2px] cursor-pointer"
                />
                <span className={isChecked ? 'font-semibold text-[#005F78]' : ''}>
                  {label}
                </span>
              </label>
            );
          })}
        </div>
      </div>
    </SectionCard>
  );
};

export default CompanyFilterSidebar;
