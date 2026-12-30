import { Loader2 } from "lucide-react";
import { Modal } from "./Modal";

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
      <div className="space-y-5">
        <div className="space-y-1">
          <p className="text-[14px] text-[#152329] leading-relaxed">
            Bạn có chắc muốn xóa{" "}
            <span className="font-semibold">
              {itemTitle ? `"${itemTitle}"` : "mục này"}
            </span>
            ?
          </p>
          <p className="text-[13px] text-[#6A7C85]">
            Hành động này không thể hoàn tác.
          </p>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E5E9F0]">
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="h-9 px-4 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] hover:text-[#005F78] text-[#465860] text-[13px] font-medium transition-colors cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="h-9 px-4 rounded-[4px] bg-[#C83E2B] hover:bg-[#A83222] disabled:opacity-50 text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Xóa</span>
          </button>
        </div>
      </div>
    </Modal>
  );
};
