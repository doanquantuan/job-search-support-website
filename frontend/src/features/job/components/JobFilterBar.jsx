import { useState, useEffect, useMemo } from 'react';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useJobStore } from '@/store/useJobStore';
import { SelectDropdown } from '@/components/common/SelectDropdown';
import {
  SALARY_OPTIONS,
  EXPERIENCE_OPTIONS,
  WORK_TYPE_OPTIONS,
  LEVEL_OPTIONS,
} from '@/constants/jobFilters';
import { INDUSTRY_DROPDOWN_OPTIONS as INDUSTRY_OPTIONS } from '@/constants/categories';
import jobApi from '../services/jobApi';

export const JobFilterBar = ({ onResetFilters }) => {
  const { filters, setFilter, resetFilters } = useJobStore();
  const handleReset = onResetFilters || resetFilters;
  const [adminOccupations, setAdminOccupations] = useState([]);

  useEffect(() => {
    let isMounted = true;
    jobApi
      .getOccupations()
      .then((data) => {
        if (isMounted && Array.isArray(data) && data.length > 0) {
          setAdminOccupations(
            data.filter((occ) => occ?.occupationName && occ.occupationName.trim().length > 2),
          );
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  const hasActiveFilters =
    filters.salary !== 'all' ||
    filters.experience !== 'all' ||
    filters.workType !== 'all' ||
    filters.industry !== 'all' ||
    filters.level !== 'all';

  const industryOptions = useMemo(() => {
    if (adminOccupations && adminOccupations.length > 0) {
      return [
        { value: 'all', label: 'Tất cả chuyên môn' },
        ...adminOccupations.map((occ) => ({
          value: occ.occupationId,
          label: occ.occupationName.replace(/\s*\(.*?\)\s*/g, '').trim(),
        })),
      ];
    }
    return [
      { value: 'all', label: 'Tất cả chuyên môn' },
      ...INDUSTRY_OPTIONS.filter((o) => o.value !== 'all'),
    ];
  }, [adminOccupations]);

  const filterConfigs = [
    { key: 'salary', label: 'Mức lương', options: SALARY_OPTIONS, currentValue: filters.salary, width: 'w-52' },
    { key: 'experience', label: 'Kinh nghiệm', options: EXPERIENCE_OPTIONS, currentValue: filters.experience, width: 'w-52' },
    { key: 'workType', label: 'Hình thức', options: WORK_TYPE_OPTIONS, currentValue: filters.workType, width: 'w-48' },
    { key: 'industry', label: 'Chuyên môn', options: industryOptions, currentValue: filters.industry, width: 'w-72' },
    { key: 'level', label: 'Cấp bậc', options: LEVEL_OPTIONS, currentValue: filters.level, width: 'w-48' },
  ];

  return (
    <div className="mb-5 border-b border-[#D5E2E7] pb-3">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#152329] mr-1">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#005F78]" />
            <span>Bộ lọc</span>
          </span>

          {filterConfigs.map((cfg) => {
            const isSelected = cfg.currentValue !== 'all';
            return (
              <SelectDropdown
                key={cfg.key}
                value={isSelected ? cfg.currentValue : '__placeholder__'}
                onChange={(val) => setFilter(cfg.key, val)}
                options={cfg.options}
                placeholder={cfg.label}
                variant="pill-inline"
                active={isSelected}
                menuWidthClass={cfg.width}
                buttonClassName={isSelected ? 'max-w-[200px] border-b-2 border-[#005F78]' : 'max-w-[200px]'}
                ariaLabel={cfg.label}
              />
            );
          })}
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[4px] text-[13px] font-medium text-[#9A5506] hover:bg-[#F4F7F9] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Xóa bộ lọc</span>
          </button>
        )}
      </div>
    </div>
  );
};
