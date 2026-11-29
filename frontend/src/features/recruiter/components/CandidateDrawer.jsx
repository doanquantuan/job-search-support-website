import React, { useState, useEffect, useRef } from "react";
import { X, Copy, Check, Download, ExternalLink, FileText } from "lucide-react";
import { Button, StatusTrack, Tabs, Tag } from "@/components/ui";
import { toast } from "@/store/useToastStore";
import { formatShortTimestamp } from "@/lib/format";

const STAGE_ORDER = ["APPLIED", "VIEWED", "REVIEWING", "INTERVIEW", "HIRED", "REJECTED"];

const STAGE_LABELS = {
  APPLIED: "Đã nộp",
  VIEWED: "Đã xem",
  REVIEWING: "Đang xét",
  INTERVIEW: "Phỏng vấn",
  HIRED: "Trúng tuyển",
  REJECTED: "Không phù hợp",
};

const getValidNextStages = (currentStatus) => {
  const cur = String(currentStatus || "APPLIED").toUpperCase();
  switch (cur) {
    case "APPLIED":
      return ["VIEWED", "REVIEWING", "INTERVIEW", "REJECTED"];
    case "VIEWED":
      return ["REVIEWING", "INTERVIEW", "REJECTED"];
    case "REVIEWING":
      return ["INTERVIEW", "HIRED", "REJECTED"];
    case "INTERVIEW":
      return ["HIRED", "REJECTED"];
    default:
      return STAGE_ORDER.filter((s) => s !== cur);
  }
};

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
  const [interviewLocation, setInterviewLocation] = useState("Google Meet");
  const [interviewer, setInterviewer] = useState("Tech Lead & HR");

  const closeBtnRef = useRef(null);
  const previousFocusRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      previousFocusRef.current = document.activeElement;
      setTimeout(() => closeBtnRef.current?.focus(), 20);
    } else if (previousFocusRef.current && typeof previousFocusRef.current.focus === "function") {
      previousFocusRef.current.focus();
      previousFocusRef.current = null;
    }
  }, [isOpen]);

  useEffect(() => {
    if (applicant) {
      const nextList = getValidNextStages(applicant.applicationStatus);
      setTargetStatus(nextList[0] || applicant.applicationStatus || "REVIEWING");
      setNote(applicant.lastNote || "");
      if (applicant.interviewDetails) {
        setInterviewDate(
          applicant.interviewDetails.date
            ? applicant.interviewDetails.date.slice(0, 16)
            : "",
        );
        setInterviewLocation(applicant.interviewDetails.location || "Google Meet");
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
    navigator.clipboard?.writeText(text);
    setCopiedField(field);
    toast.info("Đã sao chép", text);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleSubmitStatus = (e) => {
    e.preventDefault();
    if (!applicant) return;
    const interviewPayload =
      targetStatus === "INTERVIEW"
        ? { date: interviewDate, location: interviewLocation, interviewer }
        : null;
    onUpdateStatus?.(
      applicant.id || applicant.applicationId,
      targetStatus,
      note,
      interviewPayload,
    );
  };

  if (!isOpen || !applicant) return null;

  const validNextStages = getValidNextStages(applicant.applicationStatus);
  const historyList = Array.isArray(applicant.statusHistories)
    ? applicant.statusHistories.map((h) => ({
        status: h.status || h.applicationStatus,
        timestamp: formatShortTimestamp(h.changedAt || h.createdAt),
        note: h.note,
      }))
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`Hồ sơ ứng viên ${applicant.candidateName || ""}`}
    >
      {/* Nền mờ phẳng, không backdrop-blur */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-ink/30 transition-opacity duration-150"
      />

      {/* Drawer rộng ~560px trượt từ phải (150ms ease-out) */}
      <div className="relative w-full max-w-[560px] bg-surface border-l border-line shadow-pop flex flex-col h-full z-10 overflow-hidden transition-transform duration-150 ease-out">
        {/* Đầu drawer */}
        <div className="px-6 py-5 border-b border-line flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[18px] font-semibold text-ink truncate">
                {applicant.candidateName}
              </h2>
              <StatusTrack status={applicant.applicationStatus} variant="compact" />
            </div>
            <p className="text-[14px] text-ink-soft truncate">{applicant.jobTitle}</p>
            <p className="font-mono text-[12px] text-ink-faint tabular-nums">
              Nộp lúc {formatShortTimestamp(applicant.appliedAt)}
            </p>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Đóng hồ sơ ứng viên"
            className="w-9 h-9 rounded-control hover:bg-mist text-ink-soft hover:text-ink flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Thông tin liên hệ */}
        <div className="px-6 py-3 bg-mist border-b border-line flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-ink-soft shrink-0">
          {applicant.candidateEmail && (
            <span className="inline-flex items-center gap-1.5">
              <span>{applicant.candidateEmail}</span>
              <button
                type="button"
                onClick={() => handleCopy(applicant.candidateEmail, "email")}
                aria-label="Sao chép email"
                className="text-ink-faint hover:text-petrol-700 cursor-pointer"
              >
                {copiedField === "email" ? (
                  <Check className="w-3.5 h-3.5 text-petrol-700" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            </span>
          )}
          {applicant.candidatePhone && (
            <span className="inline-flex items-center gap-1.5">
              <span className="tabular-nums">{applicant.candidatePhone}</span>
              <button
                type="button"
                onClick={() => handleCopy(applicant.candidatePhone, "phone")}
                aria-label="Sao chép số điện thoại"
                className="text-ink-faint hover:text-petrol-700 cursor-pointer"
              >
                {copiedField === "phone" ? (
                  <Check className="w-3.5 h-3.5 text-petrol-700" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            </span>
          )}
        </div>

        {/* Tiến độ StatusTrack đầy đủ */}
        <div className="px-6 py-4 border-b border-line bg-surface shrink-0">
          <StatusTrack
            status={applicant.applicationStatus}
            history={historyList}
            variant="full"
          />
        </div>

        {/* Tabs nội dung */}
        <div className="px-6 pt-2 shrink-0">
          <Tabs
            value={activeTab}
            onChange={setActiveTab}
            items={[
              { value: "cv", label: "Snapshot CV" },
              { value: "review", label: "Cập nhật trạng thái" },
              { value: "history", label: "Lịch sử" },
            ]}
          />
        </div>

        {/* Thân drawer cuộn */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {activeTab === "cv" && (
            <div className="space-y-5">
              {/* Snapshot CV độc lập */}
              <div className="p-4 rounded-surface bg-mist border border-line flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className="w-5 h-5 text-petrol-700 shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-ink truncate">
                      {applicant.cvTitle || "CV_UngVien.pdf"}
                    </p>
                    <p className="text-[12px] text-ink-faint">Bản chụp CV tại thời điểm nộp</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {applicant.cvUrl && (
                    <>
                      <a
                        href={applicant.cvUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="h-9 px-3 rounded-control border border-line-strong bg-surface text-[13px] font-medium text-ink hover:border-petrol-600 inline-flex items-center gap-1"
                      >
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Mở</span>
                      </a>
                      <a
                        href={applicant.cvUrl}
                        download
                        className="h-9 px-3 rounded-control bg-petrol-700 hover:bg-petrol-800 text-white text-[13px] font-medium inline-flex items-center gap-1"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Tải</span>
                      </a>
                    </>
                  )}
                </div>
              </div>

              {Array.isArray(applicant.skills) && applicant.skills.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-[14px] font-semibold text-ink">Kỹ năng</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {applicant.skills.map((s) => (
                      <Tag key={s}>{s}</Tag>
                    ))}
                  </div>
                </div>
              )}

              {applicant.coverLetter && (
                <div className="space-y-2">
                  <h3 className="text-[14px] font-semibold text-ink">Thư giới thiệu</h3>
                  <div className="p-4 rounded-surface bg-mist border border-line text-[14px] text-ink-soft whitespace-pre-line leading-[1.6]">
                    {applicant.coverLetter}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "review" && (
            <form onSubmit={handleSubmitStatus} className="space-y-5">
              <div className="space-y-2">
                <label className="block text-[14px] font-semibold text-ink">
                  Bước tiếp theo
                </label>
                <div className="flex flex-wrap gap-2">
                  {validNextStages.map((stg) => {
                    const isSelected = targetStatus === stg;
                    return (
                      <button
                        key={stg}
                        type="button"
                        onClick={() => setTargetStatus(stg)}
                        className={`h-9 px-3.5 rounded-control border text-[13px] font-medium transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-petrol-700 text-white border-petrol-700"
                            : "bg-surface text-ink border-line-strong hover:border-petrol-600"
                        }`}
                      >
                        {STAGE_LABELS[stg] || stg}
                      </button>
                    );
                  })}
                </div>
              </div>

              {targetStatus === "INTERVIEW" && (
                <div className="p-4 rounded-surface bg-petrol-50 border border-line space-y-3">
                  <p className="text-[14px] font-semibold text-ink">Thông tin phỏng vấn</p>
                  <div className="space-y-1">
                    <label className="text-[13px] text-ink-soft">Thời gian</label>
                    <input
                      type="datetime-local"
                      value={interviewDate}
                      onChange={(e) => setInterviewDate(e.target.value)}
                      className="w-full h-10 px-3 rounded-control border border-line-strong bg-surface text-[14px] text-ink"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[13px] text-ink-soft">Địa điểm / liên kết họp</label>
                    <input
                      type="text"
                      value={interviewLocation}
                      onChange={(e) => setInterviewLocation(e.target.value)}
                      className="w-full h-10 px-3 rounded-control border border-line-strong bg-surface text-[14px] text-ink"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[13px] text-ink-soft">Người phỏng vấn</label>
                    <input
                      type="text"
                      value={interviewer}
                      onChange={(e) => setInterviewer(e.target.value)}
                      className="w-full h-10 px-3 rounded-control border border-line-strong bg-surface text-[14px] text-ink"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-[14px] font-semibold text-ink">
                  Ghi chú nội bộ
                </label>
                <textarea
                  rows={4}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Ghi lại nhận xét hoặc lưu ý cho vòng tiếp theo..."
                  className="w-full p-3 rounded-control border border-line-strong bg-surface text-[14px] text-ink placeholder:text-ink-faint focus:outline-none focus:border-petrol-600"
                />
              </div>

              <Button type="submit" variant="primary" loading={updating} className="w-full">
                Lưu thay đổi trạng thái
              </Button>
            </form>
          )}

          {activeTab === "history" && (
            <div className="space-y-3">
              {Array.isArray(applicant.statusHistories) && applicant.statusHistories.length > 0 ? (
                <div className="divide-y divide-line border border-line rounded-surface bg-surface">
                  {applicant.statusHistories.map((hist, idx) => (
                    <div key={idx} className="p-3.5 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <StatusTrack
                          status={hist.status || hist.applicationStatus}
                          variant="compact"
                        />
                        <span className="font-mono text-[12px] text-ink-faint tabular-nums">
                          {formatShortTimestamp(hist.changedAt)}
                        </span>
                      </div>
                      {hist.note && (
                        <p className="text-[13px] text-ink-soft">{hist.note}</p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[14px] text-ink-soft">
                  Chưa có ghi nhận thay đổi trạng thái.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CandidateDrawer;
