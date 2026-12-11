import React, { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileText,
  UploadCloud,
  Pencil,
  Trash2,
  Check,
  X,
  Plus,
  AlertCircle,
  ExternalLink,
} from "lucide-react";

import {
  fadeIn,
  fadeInUp,
  fadeInDown,
  slideInLeft,
  staggerContainer,
  listItemEnter,
  scaleInBounce,
  shakeIn,
} from "@/lib/motionVariants";
import { useCvManagement } from "../features/profile/hooks/useCvManagement";
import { Toast } from "../components/common/Toast";
import { ConfirmDeleteModal } from "../features/profile/components/modals/ConfirmDeleteModal";
import { JobSeekerAccountLayout } from "@/components/common/JobSeekerAccountLayout";
import { SectionCard } from "@/components/common/SectionCard";
import cvPdfIcon from "@/assets/cv-pdf-icon.svg";
import { Button } from "@/components/ui";

export const CvManagementPage = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const {
    cvs,
    loading,
    toast,
    setToast,
    uploadingFile,
    uploadProgress,
    uploadError,
    cancelUpload,
    handleUpload,
    handleRename,
    handleDelete,
  } = useCvManagement();

  // Rename state
  const [editingCvId, setEditingCvId] = useState(null);
  const [editTitle, setEditTitle] = useState("");

  // Delete modal state
  const [cvToDelete, setCvToDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const formatFileSize = (bytes) => {
    if (!bytes) return "1.2MB";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "15/10/2026";
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      const day = String(d.getDate()).padStart(2, "0");
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const year = d.getFullYear();
      return `${day}/${month}/${year}`;
    } catch {
      return dateStr;
    }
  };

  const startRename = (cv) => {
    setEditingCvId(cv.cvId || cv.id);
    setEditTitle(cv.title || cv.name || "");
  };

  const saveRename = async (cvId) => {
    if (editTitle.trim()) {
      await handleRename(cvId, editTitle.trim());
    }
    setEditingCvId(null);
  };

  const confirmDelete = async () => {
    if (!cvToDelete) return;
    setDeleteLoading(true);
    try {
      await handleDelete(cvToDelete.cvId || cvToDelete.id);
      setCvToDelete(null);
    } finally {
      setDeleteLoading(false);
    }
  };

  const isMaxReached = cvs.length >= 5;

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleUpload(file);
          e.target.value = "";
        }}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />

      <JobSeekerAccountLayout cvCount={cvs.length}>
        <SectionCard
          title="Quản lý CV của tôi"
          subtitle={`Còn ${Math.max(0, 5 - cvs.length)}/5 CV có thể tải lên (PDF, DOC, DOCX tối đa 10MB)`}
          size="md"
          bodyClassName="p-5 space-y-4"
          rightAction={
            <Button
              variant="cta"
              size="sm"
              disabled={isMaxReached}
              onClick={() => fileInputRef.current?.click()}
              title={isMaxReached ? "Đã đạt giới hạn tối đa 5 CV" : "Chọn file CV từ máy tính"}
              className="h-9 px-4"
            >
              <Plus className="w-4 h-4" />
              <span>Tải lên CV mới</span>
            </Button>
          }
        >
          {/* Active Upload Item & Progress */}
          <AnimatePresence>
            {uploadingFile && (
              <motion.div
                key="upload-progress"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="overflow-hidden"
              >
                <div className="bg-[#EFF6F8] p-4 rounded-[4px] border border-[#B8D7E2] flex items-center gap-3">
                  <div className="p-2 bg-white text-[#005F78] rounded-[4px] border border-[#D5E2E7]">
                    <UploadCloud className="w-5 h-5" />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <p className="text-[13px] font-semibold text-[#152329] truncate">
                      {uploadingFile.name}
                    </p>
                    <div className="w-full h-1.5 bg-white rounded-full overflow-hidden">
                      <motion.div
                        className="h-full bg-[#005F78] rounded-full"
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, Math.max(0, uploadProgress))}%` }}
                        transition={{ duration: 0.25, ease: "easeOut" }}
                      />
                    </div>
                    <p className="text-[12px] text-[#465860]">
                      Đang tải · {uploadProgress}%
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={cancelUpload}
                    className="p-1.5 rounded-[4px] text-[#4F616A] hover:text-[#152329] hover:bg-white transition-colors cursor-pointer"
                    title="Hủy"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Inline Error Banner */}
          <AnimatePresence>
            {uploadError && (
              <motion.div
                key="upload-error"
                variants={shakeIn}
                initial="hidden"
                animate="visible"
                exit={{ opacity: 0, y: -8, transition: { duration: 0.2 } }}
                className="rounded-[4px] border border-red-200 bg-red-50 text-[#C83E2B] text-[13px] flex items-center gap-2 py-3 px-4"
              >
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{uploadError}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Loading Skeleton */}
          {loading && (
            <div className="space-y-3">
              <div className="h-24 w-full rounded-[4px] bg-[#F4F7F9]" />
              <div className="h-24 w-full rounded-[4px] bg-[#F4F7F9]" />
            </div>
          )}

          {/* Loaded CV Content */}
          {!loading && (
            <>
              {cvs.length > 0 ? (
                <div className="divide-y divide-[#E5E9F0]">
                  <AnimatePresence mode="popLayout">
                    {cvs.map((cv) => {
                      const id = cv.cvId || cv.id;
                      const isEditing = editingCvId === id;

                      return (
                        <motion.div
                          key={id}
                          layout
                          variants={listItemEnter}
                          exit="exit"
                          className="py-4 first:pt-1 last:pb-1 px-2 -mx-2 rounded-[4px] hover:bg-[#FAFBFD] flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors"
                        >
                          <div className="flex items-center gap-4 min-w-0 flex-1">
                            <img src={cvPdfIcon} alt="" className="w-11 h-14 object-contain shrink-0" />

                            <div className="min-w-0 flex-1">
                              <AnimatePresence mode="wait" initial={false}>
                                {isEditing ? (
                                  <motion.div
                                    key="editing"
                                    variants={fadeIn}
                                    initial="hidden"
                                    animate="visible"
                                    exit="hidden"
                                    transition={{ duration: 0.16 }}
                                    className="flex items-center gap-2 max-w-md"
                                  >
                                    <input
                                      type="text"
                                      value={editTitle}
                                      autoFocus
                                      onChange={(e) => setEditTitle(e.target.value)}
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter") saveRename(id);
                                        if (e.key === "Escape") setEditingCvId(null);
                                      }}
                                      className="h-9 px-3 rounded-[4px] border border-[#005F78] bg-white text-[13px] font-semibold text-[#152329] flex-1 focus:outline-none"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => saveRename(id)}
                                      className="h-9 w-9 rounded-[4px] bg-[#005F78] hover:bg-[#004457] text-white inline-flex items-center justify-center cursor-pointer"
                                      title="Lưu"
                                    >
                                      <Check className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingCvId(null)}
                                      className="h-9 w-9 rounded-[4px] border border-[#D5E2E7] bg-white text-[#465860] hover:bg-slate-50 inline-flex items-center justify-center cursor-pointer"
                                      title="Hủy"
                                    >
                                      <X className="w-4 h-4" />
                                    </button>
                                  </motion.div>
                                ) : (
                                  <motion.div
                                    key="display"
                                    variants={fadeIn}
                                    initial="hidden"
                                    animate="visible"
                                    exit="hidden"
                                    transition={{ duration: 0.16 }}
                                    className="flex items-center gap-2 flex-wrap"
                                  >
                                    <h3 className="font-semibold text-[#152329] text-[15px] truncate">
                                      {cv.title || cv.name || "CV Không có tên"}
                                    </h3>

                                    {cv.isDefault && (
                                      <span className="px-2 py-0.5 rounded-[4px] text-[11px] font-semibold bg-[#E5F2F6] text-[#005F78] border border-[#B8D7E2]">
                                        Mặc định
                                      </span>
                                    )}
                                  </motion.div>
                                )}
                              </AnimatePresence>

                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-[12px] text-[#4F616A]">
                                <span>Định dạng: <strong className="font-medium text-[#465860]">PDF</strong></span>
                                <span className="text-[#4F616A]" aria-hidden="true">·</span>
                                <span>Dung lượng: <strong className="font-medium text-[#465860]">{formatFileSize(cv.fileSize)}</strong></span>
                                <span className="text-[#4F616A]" aria-hidden="true">·</span>
                                <span>Ngày tải: <strong className="font-medium text-[#465860]">{formatDate(cv.createdAt)}</strong></span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 self-end sm:self-center flex-shrink-0">
                            {cv.fileUrl && cv.fileUrl !== "#" && (
                              <a
                                href={cv.fileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="h-8 px-3 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] hover:text-[#005F78] text-[12px] font-semibold text-[#465860] inline-flex items-center gap-1 transition-colors"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>Xem</span>
                              </a>
                            )}

                            {!isEditing && (
                              <button
                                type="button"
                                onClick={() => startRename(cv)}
                                className="h-8 px-3 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] hover:text-[#005F78] text-[12px] font-semibold text-[#465860] inline-flex items-center gap-1 transition-colors cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>Đổi tên</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => setCvToDelete(cv)}
                              className="h-8 px-3 rounded-[4px] border border-red-200 bg-white hover:bg-red-50 text-[12px] font-semibold text-[#C83E2B] inline-flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Xóa</span>
                            </button>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              ) : (
                <div className="py-10 px-4 text-center flex flex-col items-center">
                  <img src={cvPdfIcon} alt="" className="w-12 h-[60px] object-contain mb-3" />
                  <h3 className="font-semibold text-[#152329] text-[16px] mb-1">
                    Bạn chưa có CV nào
                  </h3>
                  <p className="text-[13px] text-[#4F616A] max-w-sm mb-4">
                    Tải CV đầu tiên để hồ sơ của bạn được hoàn thiện hơn khi ứng tuyển.
                  </p>
                  <Button
                    variant="cta"
                    size="md"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tải lên CV mới</span>
                  </Button>
                </div>
              )}
            </>
          )}
        </SectionCard>
      </JobSeekerAccountLayout>

      <ConfirmDeleteModal
        isOpen={Boolean(cvToDelete)}
        onClose={() => setCvToDelete(null)}
        itemTitle={cvToDelete?.title || cvToDelete?.name || "CV này"}
        loading={deleteLoading}
        onConfirm={confirmDelete}
      />
    </>
  );
};

export default CvManagementPage;
