import { RotateCcw } from 'lucide-react';
import { COMPANY_SIZES as SIZES } from '@/constants/jobFilters';

export const CompanyFilterSidebar = ({
  industries = [],
  sizes = [],
  filtersError,
  onRetryFilters,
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

  const sizeOptions = SIZES.filter(({ value }) => sizes.includes(value));

  return (
    <section aria-label="Bộ lọc công ty" className="space-y-5">
      <div className="flex min-h-9 items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-[#152329]">Bộ lọc công ty</h2>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#9A5506] hover:underline cursor-pointer"
          >
            <RotateCcw className="size-3" aria-hidden="true" />
            Xóa lọc
          </button>
        )}
      </div>

      {filtersError && (
        <div role="alert" className="text-sm text-[#465860]">
          {filtersError}{' '}
          <button type="button" onClick={onRetryFilters} className="font-semibold text-[#005F78] hover:underline">
            Thử lại
          </button>
        </div>
      )}

      {industries.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-[12px] font-semibold text-[#4F616A]">
            Lĩnh vực hoạt động
          </h3>
          <div className="space-y-2.5">
            {industries.map((label) => {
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
                    className="size-4 shrink-0 accent-[#005F78] rounded-[2px] cursor-pointer"
                  />
                  <span className={isChecked ? 'font-semibold text-[#005F78]' : ''}>
                    {label}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {sizeOptions.length > 0 && (
        <div className="space-y-3 pt-4 border-t border-[#E5E9F0]">
          <h3 className="text-[12px] font-semibold text-[#4F616A]">
            Quy mô nhân sự
          </h3>
          <div className="space-y-2.5">
            {sizeOptions.map(({ value, label }) => {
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
                    className="size-4 shrink-0 accent-[#005F78] rounded-[2px] cursor-pointer"
                  />
                  <span className={isChecked ? 'font-semibold text-[#005F78]' : ''}>
                    {label}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};

export default CompanyFilterSidebar;
