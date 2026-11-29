import React, { useState, useEffect } from "react";
import { monogram, isPlaceholderStockUrl, getCompanyDisplayName } from "@/lib/format";

const SIZE_PRESETS = {
  xs: { px: 32, cls: "w-8 h-8 text-[11px]" },
  sm: { px: 40, cls: "w-10 h-10 text-[13px]" },
  md: { px: 48, cls: "w-12 h-12 text-[14px]" },
  lg: { px: 64, cls: "w-16 h-16 text-[18px]" },
  xl: { px: 80, cls: "w-20 h-20 text-[20px]" },
  40: { px: 40, cls: "w-10 h-10 text-[13px]" },
  48: { px: 48, cls: "w-12 h-12 text-[14px]" },
  56: { px: 56, cls: "w-14 h-14 text-[16px]" },
  64: { px: 64, cls: "w-16 h-16 text-[18px]" },
};

export const CompanyLogo = ({
  src,
  name,
  size = 48,
  className = "",
  imgClassName = "object-contain p-1",
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const displayName = getCompanyDisplayName(name);
  const preset = SIZE_PRESETS[size] || SIZE_PRESETS[48];
  const showRealImage = Boolean(src) && !isPlaceholderStockUrl(src) && !hasError;
  const { initials, bg, fg } = monogram(displayName);

  return (
    <div
      className={`relative overflow-hidden bg-surface border border-line rounded-tile flex items-center justify-center shrink-0 select-none ${preset.cls} ${className}`}
    >
      {showRealImage ? (
        <img
          src={src}
          alt={displayName}
          width={preset.px}
          height={preset.px}
          className={`w-full h-full ${imgClassName}`}
          onError={() => setHasError(true)}
          loading="lazy"
        />
      ) : (
        <div
          className="w-full h-full flex items-center justify-center font-sans font-semibold tracking-tight"
          style={{ backgroundColor: bg, color: fg }}
          aria-label={displayName}
        >
          {initials}
        </div>
      )}
    </div>
  );
};

export default CompanyLogo;
