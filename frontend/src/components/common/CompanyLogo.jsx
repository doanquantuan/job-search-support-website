import React, { useState, useEffect } from "react";
import { Building2 } from "lucide-react";
import { getInitials } from "@/lib/utils";

const SIZE_MAP = {
  xs: "w-8 h-8 text-[11px] rounded-[4px]",
  sm: "w-10 h-10 text-[12px] rounded-[4px]",
  md: "w-14 h-14 text-[15px] rounded-[4px]",
  lg: "w-20 h-20 text-[20px] rounded-[4px]",
  xl: "w-24 h-24 text-[24px] rounded-[4px]",
  "2xl": "w-32 h-32 text-[30px] rounded-[4px]",
};

// Bảng màu monogram hài hòa với Xanh Than Chì & Đỏ Gạch (chỉ dùng khi chưa có logo thật)
const MONOGRAM_PALETTES = [
  { bg: "#EBF3F6", fg: "#005F78" },
  { bg: "#FEF5E7", fg: "#B53D24" },
  { bg: "#ECF3F0", fg: "#1F5A4A" },
  { bg: "#F5F0E6", fg: "#7D5618" },
  { bg: "#EFF1F6", fg: "#374151" },
  { bg: "#EDF4F7", fg: "#23526E" },
  { bg: "#F6ECEC", fg: "#8C2F2F" },
];

const isPlaceholderStockUrl = (url) => {
  if (!url || typeof url !== "string") return true;
  const trimmed = url.trim().toLowerCase();
  if (!trimmed) return true;
  return (
    trimmed.includes("images.unsplash.com") ||
    trimmed.includes("unsplash.com/photo") ||
    trimmed.includes("picsum.photos") ||
    trimmed.includes("placeholder.com")
  );
};

const getPaletteForName = (name) => {
  const str = String(name || "Doanh nghiệp").trim();
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return MONOGRAM_PALETTES[hash % MONOGRAM_PALETTES.length];
};

/**
 * Hiển thị logo công ty không viền, nền trong suốt để hòa trộn tự nhiên với nền thẻ bên dưới.
 */
export const CompanyLogo = ({
  src,
  name = "Doanh nghiệp",
  size = "md",
  className = "",
  imgClassName = "object-contain",
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const sizeClass = SIZE_MAP[size] || SIZE_MAP.md;
  const initials = getInitials(name);
  const showRealImage = Boolean(src) && !isPlaceholderStockUrl(src) && !hasError;
  const palette = getPaletteForName(name);

  return (
    <div
      className={`relative overflow-hidden bg-transparent flex items-center justify-center shrink-0 select-none ${sizeClass} ${className}`}
    >
      {showRealImage ? (
        <img
          src={src}
          alt={name}
          className={`w-full h-full ${imgClassName}`}
          onError={() => setHasError(true)}
          loading="lazy"
        />
      ) : (
        <div
          className="w-full h-full rounded-[4px] flex items-center justify-center font-sans font-bold tracking-tight"
          style={{ backgroundColor: palette.bg, color: palette.fg }}
          aria-label={name}
        >
          {initials || <Building2 className="w-1/2 h-1/2 opacity-70" />}
        </div>
      )}
    </div>
  );
};

export default CompanyLogo;
