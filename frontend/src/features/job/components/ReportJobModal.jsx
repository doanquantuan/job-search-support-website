import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  X,
  Send,
  Building2,
  Briefcase,
  Loader2,
} from 'lucide-react';
import { useJobReportStore, REPORT_REASONS } from '@/store/useJobReportStore';

export const ReportJobModal = () => {
  const {
    isReportModalOpen,
    selectedJob,
    reason,
    description,
    submitting,
    closeReportModal,
    setReason,
    setDescription,
    submitReport,
  } = useJobReportStore();

  if (!isReportModalOpen || !selectedJob) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    await submitReport();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 font-sans">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={closeReportModal}
          className="fixed inset-0 bg-[#00222C]/55 backdrop-blur-xs"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.97, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: 10 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className="relative w-full max-w-lg bg-white rounded-[4px] shadow-float border border-[#D5E2E7] overflow-hidden z-10"
        >
          {/* Header */}
          <div className="px-6 py-4 border-b border-[#D5E2E7] bg-[#EFF6F8] flex items-start justify-between gap-4">
            <div>
              <h3 className="font-semibold text-[18px] leading-[24px] text-[#152329]">
                Báo cáo tin tuyển dụng
              </h3>
              <p className="text-[13px] text-[#465860] mt-0.5">
                Góp phần xây dựng môi trường việc làm minh bạch, uy tín
              </p>
            </div>

            <button
              type="button"
              onClick={closeReportModal}
              disabled={submitting}
              aria-label="Đóng"
              className="p-1.5 rounded-[4px] text-[#6A7C85] hover:text-[#152329] hover:bg-white border border-transparent hover:border-[#D5E2E7] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {/* Tóm tắt tin tuyển dụng */}
            <div className="p-3.5 rounded-[4px] bg-[#F7FAFB] border border-[#D5E2E7] space-y-1">
              <div className="flex items-center gap-2 text-[14px] font-semibold text-[#152329]">
                <Briefcase className="w-4 h-4 text-[#005F78] shrink-0" />
                <span className="line-clamp-1">{selectedJob.title}</span>
              </div>
              <div className="flex items-center gap-2 text-[13px] text-[#465860]">
                <Building2 className="w-3.5 h-3.5 text-[#6A7C85] shrink-0" />
                <span>{selectedJob.companyName}</span>
              </div>
            </div>

            {/* Chọn lý do vi phạm */}
            <div className="space-y-2">
              <label className="text-[12px] font-semibold text-[#152329] uppercase tracking-wide flex items-center gap-1">
                <span>Lý do báo cáo vi phạm</span>
                <span className="text-[#C83E2B]">*</span>
              </label>

              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {REPORT_REASONS.map((item) => {
                  const isChecked = reason === item.id;
                  return (
                    <label
                      key={item.id}
                      className={`flex items-start gap-3 p-3 rounded-[4px] border cursor-pointer transition-colors ${
                        isChecked
                          ? 'border-[#C83E2B] bg-[#F7FAFB] text-[#152329]'
                          : 'border-[#D5E2E7] hover:border-[#005F78] hover:bg-[#F7FAFB] text-[#465860]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="reportReason"
                        value={item.id}
                        checked={isChecked}
                        onChange={() => setReason(item.id)}
                        className="mt-1 accent-[#C83E2B] shrink-0"
                      />
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-[13px] font-semibold text-[#152329] leading-snug">
                          {item.label}
                        </p>
                        <p className="text-[12px] text-[#6A7C85] leading-relaxed">
                          {item.desc}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Mô tả chi tiết */}
            <div className="space-y-1.5">
              <label className="block text-[12px] font-semibold text-[#152329] uppercase tracking-wide">
                Mô tả chi tiết bằng chứng (tùy chọn)
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ví dụ: Công ty này nhắn tin yêu cầu nộp phí mở tài khoản..."
                className="w-full p-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[13px] text-[#152329] placeholder:text-[#6A7C85] leading-relaxed focus:outline-none focus:border-[#C83E2B]"
              />
              <p className="text-[12px] text-[#6A7C85]">
                Cung cấp chi tiết sẽ giúp Ban quản trị xử lý và gỡ tin vi phạm nhanh hơn.
              </p>
            </div>

            {/* Cảnh báo quy định */}
            <div className="flex items-start gap-2.5 p-3 rounded-[4px] bg-[#FEF5E7] border border-[#F3D19E]">
              <AlertTriangle className="w-4 h-4 text-[#D98218] shrink-0 mt-0.5" />
              <p className="text-[12px] leading-relaxed text-[#465860]">
                Hệ thống chỉ tiếp nhận các phản ánh có thật. Các hành vi cố ý báo cáo sai sự thật
                nhằm phá hoại có thể bị khóa tài khoản vĩnh viễn.
              </p>
            </div>

            {/* Nút hành động */}
            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#E5E9F0]">
              <button
                type="button"
                onClick={closeReportModal}
                disabled={submitting}
                className="h-9 px-4 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] hover:text-[#005F78] text-[13px] font-medium text-[#465860] transition-colors cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="h-9 px-5 rounded-[4px] bg-[#C83E2B] hover:bg-[#A83222] disabled:opacity-50 text-white text-[13px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>{submitting ? 'Đang gửi...' : 'Gửi báo cáo vi phạm'}</span>
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default ReportJobModal;
