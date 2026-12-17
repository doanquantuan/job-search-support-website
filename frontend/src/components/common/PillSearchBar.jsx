import React from 'react';
import { Search, MapPin, X } from 'lucide-react';
import { SelectDropdown } from '@/components/common/SelectDropdown';

/**
 * Thanh tìm kiếm dạng Pill đồng bộ phong cách HomePage (nền trắng rounded-[32px],
 * nút tìm kiếm màu vàng cam #D98218 rounded-[48px], dropdown địa điểm dùng chung SelectDropdown).
 */
export const PillSearchBar = ({
  keyword = '',
  onKeywordChange,
  placeholder = 'Tìm kiếm việc làm, kỹ năng, công ty...',
  location = '',
  onLocationChange,
  locationOptions = null,
  locationPlaceholder = 'Địa điểm (Hà Nội, TP. HCM...)',
  submitLabel = 'Tìm kiếm',
  onSubmit,
  inputContainerRef = null,
  onKeywordFocus,
  suggestionsSlot = null,
  className = '',
}) => {
  return (
    <form
      onSubmit={onSubmit}
      className={`bg-white rounded-[32px] shadow-md p-1 pl-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 min-h-[44px] ${className}`}
    >
      <div className="relative flex-1 flex items-center" ref={inputContainerRef}>
        <Search className="w-5 h-5 text-[#6A7C85] shrink-0 mr-2.5" />
        <input
          type="text"
          value={keyword}
          onChange={(e) => onKeywordChange?.(e.target.value)}
          onFocus={onKeywordFocus}
          placeholder={placeholder}
          className="w-full h-9 pr-8 text-[14px] sm:text-[15px] leading-[22px] text-[#152329] placeholder:text-[#4F616A] bg-transparent focus:outline-none"
        />
        {keyword && (
          <button
            type="button"
            onClick={() => onKeywordChange?.('')}
            aria-label="Xóa từ khóa"
            className="absolute right-2 text-slate-400 hover:text-[#152329] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        {suggestionsSlot}
      </div>

      <div className="hidden sm:block w-px h-6 bg-[#D5E2E7] mx-1" />

      <div className="sm:w-52 shrink-0">
        {Array.isArray(locationOptions) ? (
          <SelectDropdown
            value={location}
            onChange={onLocationChange}
            options={locationOptions}
            placeholder="Tất cả địa điểm"
            icon={MapPin}
            variant="pill-inline"
            align="right"
            menuWidthClass="w-56"
            ariaLabel="Địa điểm"
          />
        ) : (
          <div className="relative flex items-center px-2">
            <MapPin className="w-4 h-4 text-[#005F78] shrink-0 mr-1.5" />
            <input
              type="text"
              value={location}
              onChange={(e) => onLocationChange?.(e.target.value)}
              placeholder={locationPlaceholder}
              aria-label="Địa điểm"
              className="w-full h-9 bg-transparent text-[#152329] placeholder:text-[#4F616A] text-[14px] focus:outline-none"
            />
          </div>
        )}
      </div>

      <button
        type="submit"
        className="h-9 px-6 rounded-[48px] bg-[#D98218] hover:bg-[#BF6F0E] text-[#152329] font-semibold text-[14px] leading-[20px] transition-colors shrink-0 cursor-pointer"
      >
        {submitLabel}
      </button>
    </form>
  );
};

export default PillSearchBar;
