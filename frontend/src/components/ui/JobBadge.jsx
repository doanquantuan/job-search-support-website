import React from "react";

const BADGE_STYLES = {
  hot: "bg-saffron-100 text-[#7A4E00]",
  urgent: "bg-danger-bg text-danger",
  new: "bg-petrol-100 text-petrol-700",
};

export const JobBadge = ({ badge, className = "" }) => {
  if (!badge || !badge.label) return null;
  const style = BADGE_STYLES[badge.type] || BADGE_STYLES.new;
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-tag text-[12px] leading-[1.2] font-semibold shrink-0 ${style} ${className}`}
    >
      {badge.label}
    </span>
  );
};

export default JobBadge;
