import React from "react";
import { formatSalary } from "@/lib/format";

export const Salary = ({
  value,
  size = "md",
  className = "",
}) => {
  const formatted = formatSalary(value);
  const isNegotiable = formatted === "Thỏa thuận";

  const sizeClass =
    size === "lg"
      ? "text-[18px]"
      : size === "sm"
        ? "text-[13px]"
        : "text-[15px]";

  if (isNegotiable) {
    return (
      <span
        className={`font-sans tabular-nums font-medium text-ink-soft ${sizeClass} ${className}`}
      >
        Thỏa thuận
      </span>
    );
  }

  return (
    <span
      className={`font-sans tabular-nums font-semibold text-petrol-700 ${sizeClass} ${className}`}
    >
      {formatted}
    </span>
  );
};

export default Salary;
