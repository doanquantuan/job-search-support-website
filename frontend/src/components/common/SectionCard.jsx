import React from 'react';

const TITLE_SIZE = {
  sm: 'text-[16px] leading-[22px] font-semibold',
  md: 'text-[19px] leading-[24px] font-semibold',
  lg: 'text-[22px] leading-[26.4px] font-semibold',
};

const HEADER_PAD = {
  sm: 'px-5 py-3.5',
  md: 'px-6 py-4',
  lg: 'min-h-[66px] px-6 py-4',
};

/**
 * Khung thẻ chuẩn phong cách HomePage: bo góc sắc 4px, viền #D5E2E7,
 * thanh tiêu đề nền #EFF6F8 kèm thanh nhấn chéo hai màu (#D98218 / #005F78).
 */
export const SectionCard = ({
  title,
  subtitle,
  rightAction,
  size = 'md',
  headerClassName = '',
  bodyClassName = 'p-5',
  className = '',
  children,
}) => {
  return (
    <section
      className={`rounded-[4px] border border-[#D5E2E7] bg-white overflow-hidden ${className}`}
    >
      {title && (
        <div
          className={`bg-[#EFF6F8] border-b border-[#D5E2E7] flex items-center justify-between gap-3 ${HEADER_PAD[size] || HEADER_PAD.md} ${headerClassName}`}
        >
          <div className="min-w-0">
            <h2 className={`${TITLE_SIZE[size] || TITLE_SIZE.md} text-[#152329] truncate`}>
              {title}
            </h2>
            {subtitle && (
              <p className="text-[13px] text-[#6A7C85] mt-0.5 truncate">{subtitle}</p>
            )}
          </div>

          {rightAction && <div className="shrink-0">{rightAction}</div>}
        </div>
      )}

      <div className={bodyClassName}>{children}</div>
    </section>
  );
};

export default SectionCard;
