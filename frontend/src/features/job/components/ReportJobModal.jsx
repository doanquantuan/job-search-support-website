import { Loader2 } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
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

  const handleClose = () => {
    if (!submitting) closeReportModal();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await submitReport();
  };

  const subtitle = selectedJob
    ? [selectedJob.title, selectedJob.companyName].filter(Boolean).join(' · ')
    : '';

  return (
    <Modal
      isOpen={isReportModalOpen && Boolean(selectedJob)}
      onClose={handleClose}
      title="Báo cáo tin tuyển dụng"
      subtitle={subtitle}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-[12px] font-semibold text-[#152329] block">
            Lý do báo cáo <span className="text-[#C83E2B]">*</span>
          </label>

          <div className="space-y-1.5">
            {REPORT_REASONS.map((item) => {
              const isChecked = reason === item.id;
              return (
                <label
                  key={item.id}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-[4px] border cursor-pointer transition-colors ${
                    isChecked
                      ? 'border-[#C83E2B] bg-[#F7FAFB] text-[#152329]'
                      : 'border-[#D5E2E7] hover:border-[#005F78] text-[#465860]'
                  }`}
                >
                  <input
                    type="radio"
                    name="reportReason"
                    value={item.id}
                    checked={isChecked}
                    onChange={() => setReason(item.id)}
                    className="accent-[#C83E2B] shrink-0"
                  />
                  <span className="text-[13px] font-medium leading-snug">
                    {item.label}
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-[12px] font-semibold text-[#152329]">
            Mô tả thêm (tùy chọn)
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ví dụ: Công ty này nhắn tin yêu cầu nộp phí..."
            className="w-full p-2.5 rounded-[4px] border border-[#D5E2E7] bg-white text-[13px] text-[#152329] placeholder:text-[#94A3B8] leading-relaxed focus:outline-none focus:border-[#C83E2B]"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E5E9F0]">
          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            className="h-9 px-4 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] hover:text-[#005F78] text-[13px] font-medium text-[#465860] transition-colors cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="h-9 px-4 rounded-[4px] bg-[#C83E2B] hover:bg-[#A83222] disabled:opacity-50 text-white text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{submitting ? 'Đang gửi...' : 'Gửi báo cáo vi phạm'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default ReportJobModal;
