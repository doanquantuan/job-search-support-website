import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Mail,
  Phone,
  FileText,
  Download,
  ExternalLink,
  CheckCircle2,
  Clock,
  Award,
  Copy,
  Check,
  Briefcase,
  Video,
  Loader2,
} from "lucide-react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { toast } from "@/store/useToastStore";
import cvPdfIcon from "@/assets/cv-pdf-icon.svg";

const STAGES = [
  { id: "APPLIED", label: "Mới nộp", dot: "bg-[#005F78]" },
  { id: "VIEWED", label: "Đã xem", dot: "bg-[#007694]" },
  { id: "REVIEWING", label: "Đang đánh giá", dot: "bg-[#465860]" },
  { id: "INTERVIEW", label: "Mời phỏng vấn", dot: "bg-[#D98218]" },
  { id: "HIRED", label: "Trúng tuyển", dot: "bg-[#1E7B44]" },
  { id: "REJECTED", label: "Chưa phù hợp", dot: "bg-[#C83E2B]" },
];

const inputClass =
  "w-full h-10 px-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[13px] text-[#152329] placeholder:text-[#6A7C85] focus:outline-none focus:border-[#005F78]";

export const CandidateDrawer = ({
  isOpen,
  onClose,
  applicant,
  onUpdateStatus,
  updating = false,
}) => {
  const [activeTab, setActiveTab] = useState("cv");
  const [targetStatus, setTargetStatus] = useState("REVIEWING");
  const [note, setNote] = useState("");
  const [copiedField, setCopiedField] = useState(null);

  const [interviewDate, setInterviewDate] = useState("");
  const [interviewLocation, setInterviewLocation] = useState(
    "Google Meet (Sẽ gửi link qua email)"
  );
  const [interviewer, setInterviewer] = useState("Tech Lead & HR Team");

  useEffect(() => {
    if (applicant) {
      setTargetStatus(applicant.applicationStatus || "REVIEWING");
      setNote(applicant.lastNote || "");
      if (applicant.interviewDetails) {
        setInterviewDate(
          applicant.interviewDetails.date
            ? applicant.interviewDetails.date.split("T")[0]
            : ""
        );
        setInterviewLocation(
          applicant.interviewDetails.location || "Google Meet"
        );
        setInterviewer(applicant.interviewDetails.interviewer || "Tech Lead");
      }
    }
  }, [applicant]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isOpen) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const handleCopy = (text, field) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    toast.info("Đã sao chép", text);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleSubmitStatus = (e) => {
    e.preventDefault();
    if (!applicant) return;

    const interviewPayload =
      targetStatus === "INTERVIEW"
        ? {
            date: interviewDate,
            location: interviewLocation,
            interviewer,
          }
        : null;

    onUpdateStatus?.(
      applicant.id || applicant.applicationId,
      targetStatus,
      note,
      interviewPayload
    );
  };

  if (!applicant) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden flex justify-end font-sans">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#00222C]/50"
          />

          {/* Drawer Panel */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 420, damping: 36 }}
            className="relative w-full max-w-2xl bg-white shadow-float border-l border-[#D5E2E7] flex flex-col h-full z-10 overflow-hidden"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-[#D5E2E7] bg-[#EFF6F8] flex items-start justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3.5 min-w-0">
                {applicant.avatar ? (
                  <img
                    src={applicant.avatar}
                    alt={applicant.candidateName}
                    className="w-12 h-12 rounded-full object-cover border border-[#D5E2E7] shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-[#005F78] text-white font-bold text-[16px] flex items-center justify-center shrink-0">
                    {(applicant.candidateName || "U").charAt(0).toUpperCase()}
                  </div>
                )}

                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-[18px] leading-[24px] font-semibold text-[#152329] truncate">
                      {applicant.candidateName}
                    </h2>
                    <StatusBadge status={applicant.applicationStatus} size="sm" />
                  </div>
                  <p className="text-[13px] text-[#465860] flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5 text-[#005F78] shrink-0" />
                    <span className="font-medium truncate">{applicant.jobTitle}</span>
                  </p>
                  <p className="text-[12px] text-[#6A7C85] tabular-nums">
                    Nộp đơn:{" "}
                    {applicant.appliedAt
                      ? new Date(applicant.appliedAt).toLocaleString("vi-VN")
                      : "Gần đây"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-[4px] text-[#6A7C85] hover:text-[#152329] hover:bg-white border border-transparent hover:border-[#D5E2E7] transition-colors cursor-pointer shrink-0"
                title="Đóng bảng"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Inline Contact Bar */}
            <div className="px-6 py-2.5 bg-[#FAFBFD] border-b border-[#E5E9F0] flex flex-wrap items-center justify-between gap-3 text-[13px]">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
                {applicant.candidateEmail && (
                  <div className="inline-flex items-center gap-1.5 text-[#465860]">
                    <Mail className="w-3.5 h-3.5 text-[#6A7C85] shrink-0" />
                    <span>{applicant.candidateEmail}</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(applicant.candidateEmail, "email")}
                      className="text-[#6A7C85] hover:text-[#005F78] transition-colors cursor-pointer"
                      title="Sao chép email"
                    >
                      {copiedField === "email" ? (
                        <Check className="w-3.5 h-3.5 text-[#1E7B44]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                )}

                {applicant.candidatePhone && (
                  <div className="inline-flex items-center gap-1.5 text-[#465860] tabular-nums">
                    <Phone className="w-3.5 h-3.5 text-[#6A7C85] shrink-0" />
                    <span>{applicant.candidatePhone}</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(applicant.candidatePhone, "phone")}
                      className="text-[#6A7C85] hover:text-[#005F78] transition-colors cursor-pointer"
                      title="Sao chép SĐT"
                    >
                      {copiedField === "phone" ? (
                        <Check className="w-3.5 h-3.5 text-[#1E7B44]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                )}
              </div>

              {applicant.matchScore && (
                <span className="text-[12px] font-semibold text-[#1E7B44] tabular-nums">
                  Độ phù hợp: {applicant.matchScore}%
                </span>
              )}
            </div>

            {/* Tab Navigation */}
            <div className="px-6 border-b border-[#E5E9F0] flex gap-6 shrink-0 bg-white overflow-x-auto">
              {[
                { id: "cv", label: "Hồ sơ & CV đính kèm", icon: FileText },
                { id: "review", label: "Đánh giá & Vòng tuyển dụng", icon: Award },
                { id: "history", label: "Lịch sử trạng thái", icon: Clock },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-1.5 py-3 text-[13px] font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                      isActive
                        ? "text-[#005F78] border-[#005F78]"
                        : "text-[#6A7C85] border-transparent hover:text-[#152329]"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {activeTab === "cv" && (
                <div className="space-y-6">
                  {/* CV File Card — dùng cv-pdf-icon.svg cắt sát viền không khung ngoài */}
                  <div className="p-4 rounded-[4px] bg-[#FAFBFD] border border-[#D5E2E7] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <img
                        src={cvPdfIcon}
                        alt=""
                        className="w-10 h-12 object-contain shrink-0"
                      />
                      <div className="min-w-0">
                        <h4 className="font-semibold text-[14px] text-[#152329] truncate">
                          {applicant.cvTitle || "CV_UngVien.pdf"}
                        </h4>
                        <p className="text-[12px] text-[#6A7C85] mt-0.5">
                          Hồ sơ PDF đính kèm trực tiếp từ ứng viên
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      <a
                        href={applicant.cvUrl || "#"}
                        target="_blank"
                        rel="noreferrer"
                        className="h-8 px-3 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] hover:text-[#005F78] text-[12px] font-semibold text-[#152329] inline-flex items-center gap-1 transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Mở file</span>
                      </a>
                      <a
                        href={applicant.cvUrl || "#"}
                        download
                        className="h-8 px-3 rounded-[4px] bg-[#005F78] hover:bg-[#004457] text-white text-[12px] font-semibold inline-flex items-center gap-1 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Tải về</span>
                      </a>
                    </div>
                  </div>

                  {/* Metadata thật nếu có */}
                  {applicant.experience && (
                    <div className="py-3 border-y border-[#E5E9F0] flex items-center justify-between text-[13px]">
                      <span className="text-[#6A7C85]">Kinh nghiệm khai báo</span>
                      <span className="font-semibold text-[#152329]">{applicant.experience}</span>
                    </div>
                  )}

                  {/* Skills */}
                  {applicant.skills && applicant.skills.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-[13px] font-semibold text-[#152329]">
                        Kỹ năng chuyên môn
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {applicant.skills.map((s) => (
                          <span
                            key={s}
                            className="px-2.5 py-0.5 rounded-[4px] text-[12px] font-semibold bg-[#E5F2F6] text-[#005F78] border border-[#B8D7E2]"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Cover Letter */}
                  {applicant.coverLetter && (
                    <div className="space-y-2">
                      <h4 className="text-[13px] font-semibold text-[#152329]">
                        Thư giới thiệu bản thân (Cover Letter)
                      </h4>
                      <div className="p-4 rounded-[4px] bg-[#F7FAFB] border border-[#E5E9F0] text-[13px] text-[#465860] whitespace-pre-line leading-relaxed">
                        {applicant.coverLetter}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === "review" && (
                <form onSubmit={handleSubmitStatus} className="space-y-5">
                  <div className="space-y-2">
                    <label className="text-[13px] font-semibold text-[#152329] block">
                      Chuyển vòng tuyển dụng
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {STAGES.map((stg) => {
                        const isSelected = targetStatus === stg.id;
                        return (
                          <button
                            key={stg.id}
                            type="button"
                            onClick={() => setTargetStatus(stg.id)}
                            className={`h-9 px-3 rounded-[4px] border text-[13px] font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                              isSelected
                                ? "bg-[#005F78] border-[#005F78] text-white font-semibold"
                                : "bg-white border-[#D5E2E7] text-[#152329] hover:border-[#005F78]"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                isSelected ? "bg-white" : stg.dot
                              }`}
                            />
                            <span className="truncate">{stg.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {targetStatus === "INTERVIEW" && (
                    <div className="p-4 rounded-[4px] bg-[#F7FAFB] border border-[#E5E9F0] border-l-[3px] border-l-[#D98218] space-y-3.5">
                      <div className="flex items-center gap-2 text-[#152329] font-semibold text-[13px]">
                        <Video className="w-4 h-4 text-[#D98218]" />
                        <span>Thiết lập lịch hẹn phỏng vấn</span>
                      </div>

                      <div className="space-y-3">
                        <div className="space-y-1">
                          <label className="text-[12px] font-semibold text-[#152329] block">
                            Thời gian phỏng vấn
                          </label>
                          <input
                            type="datetime-local"
                            value={interviewDate}
                            onChange={(e) => setInterviewDate(e.target.value)}
                            className={`${inputClass} tabular-nums`}
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[12px] font-semibold text-[#152329] block">
                            Hình thức / Địa điểm họp
                          </label>
                          <input
                            type="text"
                            value={interviewLocation}
                            onChange={(e) => setInterviewLocation(e.target.value)}
                            placeholder="Google Meet link hoặc phòng họp trụ sở"
                            className={inputClass}
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[12px] font-semibold text-[#152329] block">
                            Người phụ trách phỏng vấn
                          </label>
                          <input
                            type="text"
                            value={interviewer}
                            onChange={(e) => setInterviewer(e.target.value)}
                            placeholder="Ví dụ: Tech Lead & HR Manager"
                            className={inputClass}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="text-[13px] font-semibold text-[#152329] block">
                      Ghi chú đánh giá nội bộ
                    </label>
                    <textarea
                      rows={4}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Ghi lại nhận xét về ứng viên, điểm mạnh, mức lương kỳ vọng hoặc kết quả phỏng vấn..."
                      className="w-full p-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[13px] text-[#152329] placeholder:text-[#6A7C85] leading-relaxed focus:outline-none focus:border-[#005F78]"
                    />
                    <p className="text-[12px] text-[#6A7C85]">
                      Ghi chú này chỉ hiển thị nội bộ trong phòng tuyển dụng của công ty.
                    </p>
                  </div>

                  <div className="pt-1">
                    <button
                      type="submit"
                      disabled={updating}
                      className="w-full h-10 px-5 rounded-[4px] bg-[#005F78] hover:bg-[#004457] disabled:opacity-60 text-white text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      {updating ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4" />
                      )}
                      <span>{updating ? "Đang lưu..." : "Cập nhật vòng tuyển dụng"}</span>
                    </button>
                  </div>
                </form>
              )}

              {activeTab === "history" && (
                <div className="space-y-4">
                  <h4 className="text-[13px] font-semibold text-[#152329]">
                    Dòng thời gian chuyển đổi trạng thái
                  </h4>

                  {applicant.statusHistories && applicant.statusHistories.length > 0 ? (
                    <div className="space-y-4 relative pl-5 border-l border-[#D5E2E7] ml-2">
                      {applicant.statusHistories.map((hist, idx) => (
                        <div key={idx} className="relative space-y-1">
                          <span className="absolute -left-[25px] top-1.5 w-2.5 h-2.5 rounded-full bg-[#005F78] ring-4 ring-white" />
                          <div className="flex items-center gap-2 flex-wrap">
                            <StatusBadge
                              status={hist.status || hist.applicationStatus}
                              size="sm"
                            />
                            <span className="text-[12px] text-[#6A7C85] tabular-nums">
                              {new Date(hist.changedAt).toLocaleString("vi-VN")}
                            </span>
                          </div>
                          <p className="text-[13px] text-[#152329]">
                            {hist.note || "Thay đổi trạng thái hồ sơ"}
                          </p>
                          <p className="text-[12px] text-[#6A7C85]">
                            Bởi:{" "}
                            {hist.changedBy === applicant.jobSeekerId ||
                            hist.changedBy === applicant.userId
                              ? "Ứng viên"
                              : hist.changedBy &&
                                typeof hist.changedBy === "string" &&
                                hist.changedBy.length > 25 &&
                                hist.changedBy.includes("-")
                              ? "Nhà tuyển dụng"
                              : hist.changedBy || "Hệ thống"}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[13px] text-[#6A7C85]">
                      Chưa có lịch sử thay đổi trạng thái nào.
                    </p>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default CandidateDrawer;
