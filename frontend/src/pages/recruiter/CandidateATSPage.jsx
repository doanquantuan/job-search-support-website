import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, LayoutGrid, List, ExternalLink } from "lucide-react";
import { useRecruiterApplicantStore } from "@/store/useRecruiterApplicantStore";
import { jobApi } from "@/features/job/services/jobApi";
import { CandidateDrawer } from "@/features/recruiter/components/CandidateDrawer";
import {
  Button,
  EmptyState,
  Panel,
  STATUS_META,
  StatusTrack,
} from "@/components/ui";
import { formatDateVi } from "@/lib/format";

const PIPELINE_COLUMNS = [
  { id: "APPLIED", label: "Đã nộp", color: STATUS_META.APPLIED.color },
  { id: "VIEWED", label: "Đã xem", color: STATUS_META.VIEWED.color },
  { id: "REVIEWING", label: "Đang xét", color: STATUS_META.REVIEWING.color },
  { id: "INTERVIEW", label: "Phỏng vấn", color: STATUS_META.INTERVIEW.color },
  { id: "HIRED", label: "Trúng tuyển", color: STATUS_META.HIRED.color },
  { id: "REJECTED", label: "Không phù hợp", color: STATUS_META.REJECTED.color },
];

export const CandidateATSPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlJobId = searchParams.get("jobId") || "all";

  const {
    applications,
    selectedJobId,
    viewMode,
    searchKeyword,
    metrics,
    loading,
    updatingStatus,
    selectedApplicant,
    isDrawerOpen,
    fetchApplications,
    setSelectedJobId,
    setViewMode,
    setSearchKeyword,
    openDrawer,
    closeDrawer,
    updateApplicantStatus,
  } = useRecruiterApplicantStore();

  const [jobList, setJobList] = useState([]);

  useEffect(() => {
    jobApi
      .getMyJobs({ limit: 100 })
      .then((res) => setJobList(res.data || []))
      .catch(() => {});

    fetchApplications(urlJobId);
  }, [urlJobId]);

  const handleJobSelectChange = (newJobId) => {
    setSearchParams(newJobId === "all" ? {} : { jobId: newJobId });
    setSelectedJobId(newJobId);
  };

  const filteredApplications = applications.filter((app) => {
    if (!searchKeyword.trim()) return true;
    const q = searchKeyword.trim().toLowerCase();
    return (
      (app.candidateName || "").toLowerCase().includes(q) ||
      (app.candidateEmail || "").toLowerCase().includes(q) ||
      (app.jobTitle || "").toLowerCase().includes(q) ||
      (app.skills && app.skills.some((s) => s.toLowerCase().includes(q)))
    );
  });

  return (
    <div className="space-y-6 pb-16">
      {/* Đầu trang pipeline */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-[26px] leading-[1.25] font-bold text-ink">
            Hồ sơ ứng viên
          </h1>
          <p className="text-[14px] text-ink-soft">
            Quản lý ứng viên theo từng vòng xét duyệt và xem bản chụp CV độc lập.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[13px] text-ink-soft">
          <span>
            Tổng:{" "}
            <strong className="font-mono text-ink tabular-nums">
              {metrics.total || 0}
            </strong>
          </span>
          <span>
            Đang xét:{" "}
            <strong className="font-mono text-ink tabular-nums">
              {metrics.reviewing || 0}
            </strong>
          </span>
          <span>
            Phỏng vấn:{" "}
            <strong className="font-mono text-ink tabular-nums">
              {metrics.interview || 0}
            </strong>
          </span>
          <span>
            Trúng tuyển:{" "}
            <strong className="font-mono text-ink tabular-nums">
              {metrics.hired || 0}
            </strong>
          </span>
        </div>
      </div>

      {/* Thanh lọc + chọn chế độ xem */}
      <Panel className="p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          <select
            value={selectedJobId}
            onChange={(e) => handleJobSelectChange(e.target.value)}
            aria-label="Lọc theo vị trí tuyển dụng"
            className="h-10 px-3 rounded-control border border-line-strong bg-surface text-[13px] font-medium text-ink min-w-[220px]"
          >
            <option value="all">Tất cả vị trí ({jobList.length})</option>
            {jobList.map((j) => (
              <option key={j.id || j.jobId} value={j.id || j.jobId}>
                {j.title}
              </option>
            ))}
          </select>

          <div className="relative flex-1 max-w-sm">
            <Search
              className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              placeholder="Tìm ứng viên theo tên, email, kỹ năng..."
              className="w-full h-10 pl-9 pr-3 rounded-control border border-line-strong bg-surface text-[13px] text-ink placeholder:text-ink-faint"
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 self-end sm:self-auto">
          <Button
            variant={viewMode === "kanban" ? "primary" : "secondary"}
            size="sm"
            onClick={() => setViewMode("kanban")}
          >
            <LayoutGrid className="w-4 h-4" aria-hidden="true" />
            <span>Pipeline</span>
          </Button>
          <Button
            variant={viewMode === "table" ? "primary" : "secondary"}
            size="sm"
            onClick={() => setViewMode("table")}
          >
            <List className="w-4 h-4" aria-hidden="true" />
            <span>Bảng</span>
          </Button>
        </div>
      </Panel>

      {/* Nội dung chính */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-4">
          {PIPELINE_COLUMNS.map((col) => (
            <Panel key={col.id} className="h-64 animate-pulse" />
          ))}
        </div>
      ) : filteredApplications.length === 0 ? (
        <EmptyState
          title={
            searchKeyword
              ? "Không có ứng viên nào khớp từ khóa."
              : "Chưa có hồ sơ ứng tuyển nào."
          }
          description={
            searchKeyword
              ? "Thử xóa từ khóa hoặc chọn vị trí khác."
              : "Hồ sơ mới nộp sẽ hiển thị tại đây theo từng cột trạng thái."
          }
          actionLabel={searchKeyword ? "Xóa tìm kiếm" : "Xem tất cả vị trí"}
          onAction={() => {
            if (searchKeyword) setSearchKeyword("");
            else handleJobSelectChange("all");
          }}
        />
      ) : viewMode === "kanban" ? (
        /* Các cột pipeline: tên cột + số lượng + chấm màu; thẻ ứng viên dạng hàng nhỏ */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5 items-start">
          {PIPELINE_COLUMNS.map((col) => {
            const colApps = filteredApplications.filter(
              (a) => a.applicationStatus === col.id,
            );
            return (
              <Panel
                key={col.id}
                className="flex flex-col max-h-[calc(100vh-14rem)] overflow-hidden"
              >
                <div className="px-3.5 py-3 border-b border-line flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: col.color }}
                      aria-hidden="true"
                    />
                    <h2 className="text-[13px] font-semibold text-ink truncate">
                      {col.label}
                    </h2>
                  </div>
                  <span className="font-mono text-[12px] text-ink-soft tabular-nums shrink-0">
                    {colApps.length}
                  </span>
                </div>

                <div className="p-2 space-y-2 overflow-y-auto flex-1 min-h-[120px] bg-mist/60">
                  {colApps.map((app) => (
                    <button
                      key={app.id || app.applicationId}
                      type="button"
                      onClick={() => openDrawer(app)}
                      className="w-full text-left p-3 rounded-control bg-surface border border-line hover:border-petrol-600 transition-colors cursor-pointer space-y-1"
                    >
                      <p className="text-[13px] font-semibold text-ink truncate">
                        {app.candidateName}
                      </p>
                      <p className="text-[12px] text-ink-soft truncate">
                        {app.jobTitle}
                      </p>
                      <p className="font-mono text-[11px] text-ink-faint tabular-nums pt-1">
                        {app.appliedAt ? formatDateVi(app.appliedAt) : "Gần đây"}
                      </p>
                    </button>
                  ))}

                  {colApps.length === 0 && (
                    <p className="py-6 text-center text-[12px] text-ink-faint">
                      Trống
                    </p>
                  )}
                </div>
              </Panel>
            );
          })}
        </div>
      ) : (
        <Panel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[840px] text-left border-collapse">
              <thead>
                <tr className="border-b border-line bg-mist text-[13px] font-semibold text-ink-soft">
                  <th className="py-3 px-4">Ứng viên</th>
                  <th className="py-3 px-4">Vị trí</th>
                  <th className="py-3 px-4">Ngày nộp</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4">CV</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-[14px]">
                {filteredApplications.map((app) => (
                  <tr
                    key={app.id || app.applicationId}
                    onClick={() => openDrawer(app)}
                    className="hover:bg-mist cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-ink">{app.candidateName}</p>
                      <p className="text-[12px] text-ink-faint">{app.candidateEmail}</p>
                    </td>
                    <td className="py-3.5 px-4 text-ink-soft">{app.jobTitle}</td>
                    <td className="py-3.5 px-4 font-mono text-[13px] text-ink-soft tabular-nums">
                      {app.appliedAt ? formatDateVi(app.appliedAt) : "—"}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusTrack status={app.applicationStatus} variant="compact" />
                    </td>
                    <td
                      className="py-3.5 px-4"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {app.cvUrl ? (
                        <a
                          href={app.cvUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[13px] font-medium text-petrol-700 hover:underline"
                        >
                          <span className="truncate max-w-[140px]">
                            {app.cvTitle || "CV.pdf"}
                          </span>
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="text-[13px] text-ink-faint">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <span className="text-[13px] font-medium text-petrol-700">
                        Xem hồ sơ
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <CandidateDrawer
        isOpen={isDrawerOpen}
        onClose={closeDrawer}
        applicant={selectedApplicant}
        onUpdateStatus={updateApplicantStatus}
        updating={updatingStatus}
      />
    </div>
  );
};

export default CandidateATSPage;
