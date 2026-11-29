import React from "react";

export const Salary = ({ value, size = "md", className = "" }) => {
  const text = value && String(value).trim() ? String(value).trim() : "Thỏa thuận";
  const isNegotiable =
    text.toLowerCase().includes("thỏa thuận") ||
    text.toLowerCase().includes("thoả thuận") ||
    text.toLowerCase().includes("thương lượng") ||
    text.toLowerCase() === "negotiable";

  const sizeClass =
    size === "lg"
      ? "text-[16px] font-semibold"
      : size === "sm"
        ? "text-[14px] font-medium"
        : "text-[14px] font-medium";

  if (isNegotiable) {
    return (
      <span className={`tabular-nums text-[#465860] ${sizeClass} ${className}`}>
        Thỏa thuận
      </span>
    );
  }

  return (
    <span className={`tabular-nums text-[#D98218] ${sizeClass} ${className}`}>
      {text}
    </span>
  );
};

export default Salary;
