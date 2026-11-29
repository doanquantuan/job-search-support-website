import React from "react";
import { Modal } from "./Modal";
import { AlertTriangle, Loader2 } from "lucide-react";

export const ConfirmDeleteModal = ({
  isOpen,
  onClose,
  onConfirm,
  itemTitle = "mục đã chọn",
  loading = false,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={loading ? () => {} : onClose}
      title="Xác nhận xóa"
      maxWidth="max-w-md"
    >
      <div className="flex flex-col items-center text-center">
        <div className="w-12 h-12 rounded-[4px] bg-red-50 border border-red-200 flex items-center justify-center text-[#C83E2B] mb-4">
          <AlertTriangle className="w-6 h-6" />
        </div>

        <h4 className="text-[16px] font-semibold text-[#152329] mb-1.5">
          Bạn có chắc muốn xóa {itemTitle ? `"${itemTitle}"` : "mục này"}?
        </h4>
        <p className="text-[13px] text-[#6A7C85] max-w-xs mb-6 leading-relaxed">
          Mục này sẽ bị gỡ khỏi hồ sơ của bạn và hành động này không thể hoàn tác.
        </p>

        <div className="flex items-center justify-end gap-2.5 w-full border-t border-[#E5E9F0] pt-4">
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="flex-1 h-10 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] hover:text-[#005F78] text-[#465860] text-[14px] font-medium transition-colors cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="flex-1 h-10 rounded-[4px] bg-[#C83E2B] hover:bg-[#A83222] disabled:opacity-50 text-white text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Xóa</span>
          </button>
        </div>
      </div>
    </Modal>
  );
};
