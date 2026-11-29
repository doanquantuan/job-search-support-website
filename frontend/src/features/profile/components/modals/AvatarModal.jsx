import React, { useState, useRef } from "react";
import { Modal } from "./Modal";
import { UploadCloud, Trash2, Loader2 } from "lucide-react";
import { getInitials } from "@/lib/utils";

export const AvatarModal = ({
  isOpen,
  onClose,
  currentAvatar,
  fullName = "",
  onUpload,
  onDelete,
}) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  const handleFileSelect = (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Vui lòng chọn định dạng tệp hình ảnh (JPG, PNG, WEBP)");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Dung lượng ảnh tối đa là 5MB");
      return;
    }
    setError(null);
    setSelectedFile(file);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
  };

  const handleClose = () => {
    if (loading) return;
    setSelectedFile(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setError(null);
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setError("Vui lòng chọn một ảnh để tải lên");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await onUpload(selectedFile);
      handleClose();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Không thể tải ảnh lên");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!currentAvatar) return;
    if (!window.confirm("Bạn có chắc chắn muốn gỡ ảnh đại diện?")) return;
    setLoading(true);
    setError(null);
    try {
      await onDelete();
      handleClose();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Không thể xóa ảnh");
    } finally {
      setLoading(false);
    }
  };

  const displayImage = previewUrl || currentAvatar;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Cập nhật ảnh đại diện"
      subtitle="Tải ảnh mới hoặc xóa ảnh hiện tại"
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="flex flex-col items-center">
        <div className="mb-6">
          <div className="w-28 h-28 rounded-full ring-4 ring-[#EFF6F8] border border-[#D5E2E7] overflow-hidden bg-[#003B4C] flex items-center justify-center text-white text-[28px] font-bold">
            {displayImage ? (
              <img
                src={displayImage}
                alt="Preview"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <span>{getInitials(fullName)}</span>
            )}
          </div>
        </div>

        <div
          onClick={() => fileInputRef.current?.click()}
          className="w-full border-2 border-dashed border-[#D5E2E7] hover:border-[#005F78] rounded-[4px] p-5 flex flex-col items-center justify-center cursor-pointer transition-colors bg-[#F7FAFB] hover:bg-[#EFF6F8]/60 mb-4"
        >
          <UploadCloud className="w-8 h-8 text-[#005F78] mb-2" />
          <p className="text-[14px] font-medium text-[#152329] text-center truncate max-w-full">
            {selectedFile ? selectedFile.name : "Nhấn để chọn ảnh mới"}
          </p>
          <p className="text-[12px] text-[#6A7C85] mt-1">PNG, JPG, WEBP tối đa 5MB</p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleFileSelect(e.target.files?.[0])}
          />
        </div>

        {error && (
          <div className="p-2.5 rounded-[4px] bg-red-50 border border-red-200 text-[#C83E2B] w-full mb-4 text-[13px] text-center">
            {error}
          </div>
        )}

        <div className="flex items-center gap-2.5 w-full border-t border-[#E5E9F0] pt-4">
          {currentAvatar && (
            <button
              type="button"
              disabled={loading}
              onClick={handleDelete}
              className="h-10 px-4 rounded-[4px] border border-red-200 bg-white hover:bg-red-50 text-[#C83E2B] text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Xóa ảnh</span>
            </button>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleClose}
            className="flex-1 h-10 px-4 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] hover:text-[#005F78] text-[#465860] text-[14px] font-medium transition-colors cursor-pointer"
          >
            Hủy
          </button>

          <button
            type="submit"
            disabled={loading || !selectedFile}
            className="flex-1 h-10 px-4 rounded-[4px] bg-[#005F78] hover:bg-[#004457] disabled:opacity-45 text-white text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Tải ảnh</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default AvatarModal;
