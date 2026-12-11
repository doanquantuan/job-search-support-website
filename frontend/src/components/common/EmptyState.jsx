import React from "react";
import { Inbox, Plus } from "lucide-react";

export const EmptyState = ({
  icon: Icon = Inbox,
  title = "Không tìm thấy dữ liệu",
  description = "Hiện tại chưa có mục nào phù hợp với tiêu chí của bạn.",
  actionText,
  onAction,
  actionIcon: ActionIcon = Plus,
  className = "",
}) => {
  return (
    <div
      className={`bg-white rounded-[4px] border border-[#D5E2E7] p-8 sm:p-12 text-center flex flex-col items-center justify-center space-y-3 ${className}`}
    >
      <Icon className="w-8 h-8 text-[#4F616A]" />

      <div className="max-w-md space-y-1">
        <h3 className="font-semibold text-[16px] text-[#152329]">{title}</h3>
        {description && (
          <p className="text-[13px] text-[#4F616A] leading-relaxed">
            {description}
          </p>
        )}
      </div>

      {actionText && onAction && (
        <div className="pt-2">
          <button
            type="button"
            onClick={onAction}
            className="h-9 px-4 rounded-[4px] bg-[#005F78] hover:bg-[#004457] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {ActionIcon && <ActionIcon className="w-4 h-4" />}
            <span>{actionText}</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default EmptyState;
