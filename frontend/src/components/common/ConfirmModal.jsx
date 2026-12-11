import React from "react";
import { Modal } from "./Modal";
import { AlertTriangle, Loader2 } from "lucide-react";

export const ConfirmModal = ({
  isOpen,
  onClose,
  onConfirm,
  title = "Xác nhận hành động",
  message = "Bạn có chắc chắn muốn thực hiện hành động này? Thao tác này có thể không thể hoàn tác.",
  confirmText = "Xác nhận",
  cancelText = "Hủy bỏ",
  confirmColor = "bg-[#C83E2B] hover:bg-[#A83222]",
  loading = false,
  icon: Icon = AlertTriangle,
}) => {
  const normalizedConfirmColor = confirmColor.includes("btn-primary")
    ? "bg-[#005F78] hover:bg-[#004457]"
    : confirmColor.includes("btn-error") || !confirmColor.includes("bg-")
    ? "bg-[#C83E2B] hover:bg-[#A83222]"
    : confirmColor;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="max-w-md">
      <div className="space-y-4">
        <div className="flex items-start gap-3.5">
          <div className="p-3 rounded-[4px] bg-[#FEF2F2] border border-[#FECACA] text-[#C83E2B] shrink-0">
            <Icon className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <p className="text-[14px] text-[#465860] leading-relaxed">{message}</p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-[#E5E9F0]">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="h-9 px-4 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] hover:text-[#005F78] text-[#465860] text-[13px] font-medium transition-colors cursor-pointer"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`h-9 px-4 rounded-[4px] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer ${normalizedConfirmColor}`}
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{confirmText}</span>
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default ConfirmModal;
