import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

/**
 * Dropdown chọn giá trị dùng chung cho toàn bộ trang Job Seeker.
 * Đảm bảo 100% đồng bộ font "Be Vietnam Pro", kích thước chữ, bo góc 4px,
 * viền #D5E2E7, trạng thái chọn #EFF6F8 + dấu tick màu #D98218.
 */
export const SelectDropdown = ({
  value,
  onChange,
  options = [],
  placeholder = 'Chọn...',
  prefixLabel = '',
  icon: Icon = null,
  variant = 'default', // 'default' | 'pill-inline'
  active = false,
  align = 'left', // 'left' | 'right'
  menuWidthClass = 'min-w-[180px]',
  buttonClassName = '',
  ariaLabel,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const selectedOption = options.find((opt) => String(opt.value) === String(value));
  const displayLabel = selectedOption ? selectedOption.label : placeholder;

  const isPillInline = variant === 'pill-inline';

  const triggerClasses = isPillInline
    ? `w-full h-10 px-2.5 inline-flex items-center justify-between gap-2 bg-transparent text-[14px] leading-[20px] font-medium text-[#152329] hover:text-[#005F78] transition-colors cursor-pointer ${buttonClassName}`
    : `h-10 px-3.5 rounded-[4px] border inline-flex items-center justify-between gap-2 text-[14px] leading-[20px] transition-colors cursor-pointer ${
        active
          ? 'border-[#005F78] bg-white text-[#005F78] font-semibold'
          : 'border-[#D5E2E7] bg-white text-[#465860] hover:border-[#005F78] hover:text-[#152329] font-medium'
      } ${buttonClassName}`;

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel || prefixLabel || placeholder}
        className={triggerClasses}
      >
        <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
          {Icon && (
            <Icon
              className={`w-4 h-4 shrink-0 ${
                isPillInline ? 'text-[#005F78]' : active ? 'text-[#005F78]' : 'text-[#6A7C85]'
              }`}
            />
          )}
          <span className="truncate">
            {prefixLabel ? (
              <>
                <span className="font-normal text-[#6A7C85]">{prefixLabel} </span>
                <strong className="font-semibold text-[#152329]">{displayLabel}</strong>
              </>
            ) : (
              displayLabel
            )}
          </span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 text-[#6A7C85] transition-transform duration-150 ${
            open ? 'rotate-180 text-[#005F78]' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className={`absolute top-full mt-1.5 bg-white border border-[#D5E2E7] rounded-[4px] shadow-float py-1 z-50 max-h-64 overflow-y-auto font-sans ${
            align === 'right' ? 'right-0' : 'left-0'
          } ${menuWidthClass}`}
        >
          {options.map((opt) => {
            const isSelected = String(opt.value) === String(value);
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange?.(opt.value);
                  setOpen(false);
                }}
                className={`w-full text-left px-3.5 py-2.5 text-[14px] leading-[20px] flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  isSelected
                    ? 'font-semibold text-[#005F78] bg-[#EFF6F8]'
                    : 'font-normal text-[#465860] hover:bg-[#EFF6F8] hover:text-[#152329]'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && <Check className="w-3.5 h-3.5 text-[#D98218] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SelectDropdown;
