import React from "react";

const STATUS_CONFIGS = {
  // Job Post Statuses
  PUBLISHED: { label: "Đang tuyển", dotColor: "bg-[#1E7B44]" },
  OPEN: { label: "Đang tuyển", dotColor: "bg-[#1E7B44]" },
  DRAFT: { label: "Bản nháp", dotColor: "bg-[#9A5506]" },
  CLOSED: { label: "Đã đóng nhận đơn", dotColor: "bg-[#4F616A]" },
  EXPIRED: { label: "Hết hạn tuyển", dotColor: "bg-[#C83E2B]" },
  AUTO_HIDDEN: { label: "Tạm ẩn", dotColor: "bg-[#4F616A]" },
  BANNED: { label: "Đã khóa", dotColor: "bg-[#C83E2B]" },

  // Verification Statuses
  APPROVED: { label: "Đã xác thực", dotColor: "bg-[#1E7B44]" },
  PENDING: { label: "Đang chờ duyệt", dotColor: "bg-[#9A5506]" },
  REJECTED: { label: "Bị từ chối", dotColor: "bg-[#C83E2B]" },
  ADDITIONAL_INFO_REQUIRED: { label: "Cần bổ sung", dotColor: "bg-[#9A5506]" },

  // ATS Application Statuses
  APPLIED: { label: "Mới nộp", dotColor: "bg-[#005F78]" },
  VIEWED: { label: "Đã xem", dotColor: "bg-[#007694]" },
  REVIEWING: { label: "Đang đánh giá", dotColor: "bg-[#465860]" },
  INTERVIEW: { label: "Mời phỏng vấn", dotColor: "bg-[#9A5506]" },
  HIRED: { label: "Trúng tuyển", dotColor: "bg-[#1E7B44]" },
  WITHDRAWN: { label: "Đã rút đơn", dotColor: "bg-[#4F616A]" },
};

export const StatusBadge = ({
  status = "DRAFT",
  size = "md", // "sm" | "md" | "lg"
  withDot = true,
  className = "",
  customLabel,
}) => {
  const normKey = (status || "").toUpperCase();
  const config = STATUS_CONFIGS[normKey] || {
    label: status || "Không rõ",
    dotColor: "bg-[#4F616A]",
  };

  const label = customLabel || config.label;

  const sizeStyles = {
    sm: "px-2 py-0.5 text-[11px] gap-1.5",
    md: "px-2.5 py-1 text-[12px] gap-1.5",
    lg: "px-3 py-1.5 text-[13px] gap-2",
  };

  return (
    <span
      className={`inline-flex items-center font-medium rounded-[4px] bg-[#F7FAFB] border border-[#D5E2E7] text-[#152329] select-none whitespace-nowrap ${
        sizeStyles[size] || sizeStyles.md
      } ${className}`}
    >
      {withDot && (
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${config.dotColor}`} />
      )}
      <span className="truncate">{label}</span>
    </span>
  );
};

export default StatusBadge;
