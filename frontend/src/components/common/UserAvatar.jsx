import { useState, useEffect } from "react";
import { getInitials } from "@/lib/utils";

const SIZE_CLASSES = {
  sm: "w-7 h-7 text-[11px]",
  md: "w-8 h-8 text-[12px]",
  lg: "w-9 h-9 text-[13px]",
};

export const UserAvatar = ({
  src,
  name = "",
  size = "sm",
  surface = "dark",
  className = "",
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [src]);

  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.sm;
  const initials = getInitials(name);
  const showImage = Boolean(src) && !imgError;

  const imgBorderClass =
    surface === "light" ? "border border-[#E5E7EB]" : "border border-white/25";
  const fallbackClass =
    surface === "light"
      ? "bg-[#003B4C] text-white border border-[#E5E7EB]"
      : "bg-[#003B4C] text-white border border-white/25";

  if (showImage) {
    return (
      <img
        src={src}
        alt={name || "Ảnh đại diện"}
        referrerPolicy="no-referrer"
        className={`${sizeClass} rounded-full object-cover shrink-0 ${imgBorderClass} ${className}`}
        onError={() => setImgError(true)}
      />
    );
  }

  return (
    <span
      aria-label={name || "Ảnh đại diện"}
      className={`${sizeClass} rounded-full font-semibold inline-flex items-center justify-center shrink-0 select-none ${fallbackClass} ${className}`}
    >
      {initials}
    </span>
  );
};

export default UserAvatar;
