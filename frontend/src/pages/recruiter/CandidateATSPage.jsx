import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Users,
  Search,
  LayoutGrid,
  List,
  Calendar,
  FileText,
  Clock,
  Eye,
  Award,
  XCircle,
  ExternalLink,
} from "lucide-react";
import { useRecruiterApplicantStore } from "@/store/useRecruiterApplicantStore";
import { jobApi } from "@/features/job/services/jobApi";
import { StatusBadge } from "@/components/common/StatusBadge";
import { CandidateDrawer } from "@/features/recruiter/components/CandidateDrawer";
import { EmptyState } from "@/components/common/EmptyState";
import { FilterTabs } from "@/components/common/FilterTabs";

const ATS_STAGES = [
  { id: "APPLIED", label: "Mới nộp", dotClass: "bg-sky-500", icon: FileText },
  { id: "VIEWED", label: "Đã xem", dotClass: "bg-indigo-500", icon: Eye },
  { id: "REVIEWING", label: "Đang đánh giá", dotClass: "bg-purple-500", icon: Clock },
  { id: "INTERVIEW", label: "Mời phỏng vấn", dotClass: "bg-amber-500", icon: Calendar },
  { id: "HIRED", label: "Trúng tuyển", dotClass: "bg-emerald-500", icon: Award },
  { id: "REJECTED", label: "Chưa phù hợp", dotClass: "bg-rose-500", icon: XCircle },
];

const formatShortDate = (dateValue) => {
  if (!dateValue) return "Gần đây";
  return new Date(dateValue).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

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
  const [statusFilter, setStatusFilter] = useState("ALL");

  useEffect(() => {
    jobApi
      .getMyJobs({ status: "PUBLISHED", limit: 100 })
      .then((res) => {
        const rawJobs = Array.isArray(res) ? res : res?.data || res?.jobs || [];
        const publishedJobs = rawJobs.filter(
          (j) => !j.status || j.status === "PUBLISHED"
        );
        setJobList(publishedJobs);
      })
      .catch(() => {
        setJobList([]);
      });

    fetchApplications(urlJobId);
  }, [urlJobId]);

  const handleJobSelectChange = (newJobId) => {
    setSearchParams(newJobId === "all" ? {} : { jobId: newJobId });
    setSelectedJobId(newJobId);
  };

  const handleQuickStatusChange = (app, nextStatus) => {
    if (!nextStatus || nextStatus === app.applicationStatus) return;
    const appId = app.id || app.applicationId;
    updateApplicantStatus(appId, nextStatus, app.lastNote || "");
  };

  const keywordFiltered = useMemo(() => {
    if (!searchKeyword.trim()) return applications;
    const q = searchKeyword.trim().toLowerCase();
    return applications.filter(
      (app) =>
        app.candidateName?.toLowerCase().includes(q) ||
        app.candidateEmail?.toLowerCase().includes(q) ||
        app.candidatePhone?.toLowerCase().includes(q) ||
        app.jobTitle?.toLowerCase().includes(q)
    );
  }, [applications, searchKeyword]);

  const visibleApplications = useMemo(() => {
    if (viewMode === "kanban" || statusFilter === "ALL") {
      return keywordFiltered;
    }
    return keywordFiltered.filter((app) => app.applicationStatus === statusFilter);
  }, [keywordFiltered, statusFilter, viewMode]);

  const filterTabs = useMemo(
    () => [
      { id: "ALL", label: "Tất cả", count: metrics.total },
      { id: "APPLIED", label: "Mới nộp", count: metrics.applied },
      { id: "VIEWED", label: "Đã xem", count: metrics.viewed },
      { id: "REVIEWING", label: "Đang đánh giá", count: metrics.reviewing },
      { id: "INTERVIEW", label: "Phỏng vấn", count: metrics.interview },
      { id: "HIRED", label: "Trúng tuyển", count: metrics.hired },
      { id: "REJECTED", label: "Chưa phù hợp", count: metrics.rejected },
    ],
    [metrics]
  );

  return (
    <div className="space-y-4 pb-12">
      {/* Header gọn trực tiếp trên nền trang */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-base-content">
            Quản lý hồ sơ ứng viên
          </h1>
          <p className="text-xs sm:text-sm text-base-content/60 mt-0.5">
            Hiện có <span className="font-semibold text-base-content">{metrics.total}</span> hồ sơ
            {metrics.applied > 0 && (
              <>
                {" · "}
                <span className="font-semibold text-primary">{metrics.applied} hồ sơ mới chưa xem</span>
              </>
            )}
          </p>
        </div>

        <div className="inline-flex items-center gap-1 bg-base-200/80 p-1 rounded-none border border-base-300 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode("table")}
            className={`btn btn-xs rounded-sm gap-1.5 ${
              viewMode === "table"
                ? "bg-base-100 text-base-content shadow-xs font-semibold border-base-300"
                : "btn-ghost text-base-content/70"
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>Danh sách</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("kanban")}
            className={`btn btn-xs rounded-sm gap-1.5 ${
              viewMode === "kanban"
                ? "bg-base-100 text-base-content shadow-xs font-semibold border-base-300"
                : "btn-ghost text-base-content/70"
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Bảng Kanban</span>
          </button>
        </div>
      </div>

      {/* Khối nội dung chính: gộp bộ lọc + bảng dữ liệu */}
      <div className="bg-base-100 rounded-none border border-base-300 overflow-hidden">
        {/* Thanh lọc vị trí + tìm kiếm + tab trạng thái */}
        <div className="p-4 border-b border-base-200 space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="sm:w-72">
              <select
                value={selectedJobId}
                onChange={(e) => handleJobSelectChange(e.target.value)}
                className="select select-bordered select-sm w-full font-medium focus:select-primary"
                aria-label="Lọc theo vị trí tuyển dụng"
              >
                <option value="all">Tất cả tin đang tuyển ({jobList.length})</option>
                {jobList.map((j) => (
                  <option key={j.id || j.jobId} value={j.id || j.jobId}>
                    {j.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-base-content/40" />
              <input
                type="text"
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                placeholder="Tìm theo tên ứng viên, email, SĐT hoặc vị trí..."
                className="input input-bordered input-sm w-full pl-9 focus:input-primary"
              />
            </div>
          </div>

          {viewMode === "table" && (
            <FilterTabs
              tabs={filterTabs}
              activeTab={statusFilter}
              onTabChange={setStatusFilter}
              layoutId="atsStatusTab"
              size="sm"
            />
          )}
        </div>

        {/* Nội dung chính */}
        {loading ? (
          <div className="p-12 text-center flex flex-col items-center justify-center space-y-3">
            <span className="loading loading-spinner loading-md text-primary" />
            <p className="text-xs text-base-content/60">Đang tải danh sách hồ sơ...</p>
          </div>
        ) : visibleApplications.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Users}
              title={
                searchKeyword || statusFilter !== "ALL"
                  ? "Không có hồ sơ phù hợp bộ lọc"
                  : "Chưa có hồ sơ ứng tuyển nào"
              }
              description={
                searchKeyword || statusFilter !== "ALL"
                  ? "Thử thay đổi từ khóa tìm kiếm hoặc chuyển sang trạng thái khác."
                  : "Khi ứng viên nộp hồ sơ vào các tin tuyển dụng của bạn, thông tin sẽ xuất hiện tại đây."
              }
              actionText={
                searchKeyword || statusFilter !== "ALL" ? "Đặt lại bộ lọc" : "Xem tất cả vị trí"
              }
              onAction={() => {
                if (searchKeyword) setSearchKeyword("");
                if (statusFilter !== "ALL") setStatusFilter("ALL");
                if (!searchKeyword && statusFilter === "ALL") handleJobSelectChange("all");
              }}
            />
          </div>
        ) : viewMode === "table" ? (
          /* ── TABLE VIEW ──────────────────────────────────────────────────── */
          <div className="overflow-x-auto">
            <table className="table w-full">
              <thead>
                <tr className="bg-base-200/50 text-base-content/70 border-b border-base-200 text-xs font-semibold">
                  <th className="py-3 px-4 text-left">Ứng viên</th>
                  <th className="py-3 px-4 text-left">Vị trí ứng tuyển</th>
                  <th className="py-3 px-4 text-left">CV đính kèm</th>
                  <th className="py-3 px-4 text-left">Ghi chú / Thư giới thiệu</th>
                  <th className="py-3 px-3 text-center whitespace-nowrap">Ngày nộp</th>
                  <th className="py-3 px-3 text-center whitespace-nowrap">Trạng thái</th>
                  <th className="py-3 px-4 text-center whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-base-200 text-xs">
                {visibleApplications.map((app) => {
                  const appId = app.id || app.applicationId;
                  const summaryText = app.coverLetter || app.lastNote;
                  const stageMeta =
                    ATS_STAGES.find((s) => s.id === app.applicationStatus) || ATS_STAGES[0];

                  return (
                    <tr
                      key={appId}
                      className="hover:bg-base-200/40 transition-colors cursor-pointer"
                      onClick={() => openDrawer(app)}
                    >
                      <td className="py-3 px-4 text-left">
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-base-content truncate max-w-[200px]">
                            {app.candidateName}
                          </p>
                          <p className="text-2xs text-base-content/60 truncate max-w-[220px]">
                            {app.candidateEmail || "Chưa cập nhật email"}
                            {app.candidatePhone ? ` · ${app.candidatePhone}` : ""}
                          </p>
                        </div>
                      </td>

                      <td className="py-3 px-4 text-left max-w-[190px]">
                        <span className="font-medium text-base-content line-clamp-2">
                          {app.jobTitle}
                        </span>
                      </td>

                      <td
                        className="py-3 px-4 text-left whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {app.cvUrl ? (
                          <a
                            href={app.cvUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-primary hover:underline font-medium"
                          >
                            <FileText className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate max-w-[140px]">{app.cvTitle || "Xem CV"}</span>
                            <ExternalLink className="w-3 h-3 shrink-0 opacity-70" />
                          </a>
                        ) : (
                          <span className="text-base-content/40">Không có tệp</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-left max-w-[200px]">
                        {summaryText ? (
                          <p className="text-base-content/75 line-clamp-2">{summaryText}</p>
                        ) : (
                          <span className="text-base-content/40 italic">Chưa có ghi chú</span>
                        )}
                      </td>

                      <td className="py-3 px-3 text-center whitespace-nowrap text-base-content/70">
                        {formatShortDate(app.appliedAt)}
                      </td>

                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 font-medium text-xs text-base-content">
                          <span className={`w-2 h-2 rounded-full shrink-0 ${stageMeta.dotClass}`} />
                          <span>{stageMeta.label}</span>
                        </span>
                      </td>

                      <td
                        className="py-3 px-4 text-center whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center justify-center gap-2">
                          <select
                            value={app.applicationStatus}
                            onChange={(e) => handleQuickStatusChange(app, e.target.value)}
                            className="select select-bordered select-xs font-medium bg-base-100"
                            aria-label="Chuyển trạng thái nhanh"
                          >
                            {ATS_STAGES.map((stage) => (
                              <option key={stage.id} value={stage.id}>
                                {stage.label}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => openDrawer(app)}
                            className="btn btn-xs btn-outline btn-primary"
                          >
                            Chi tiết
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          /* ── KANBAN BOARD VIEW (HORIZONTAL SCROLL, FIXED 270PX COLUMNS) ──── */
          <div className="p-4 flex gap-3 overflow-x-auto items-start bg-base-200/30">
            {ATS_STAGES.map((col) => {
              const colApps = visibleApplications.filter(
                (a) => a.applicationStatus === col.id
              );

              return (
                <div
                  key={col.id}
                  className="w-[270px] shrink-0 bg-base-100 rounded-none border border-base-300 flex flex-col max-h-[calc(100vh-16rem)] overflow-hidden"
                >
                  <div className="px-3 py-2.5 border-b border-base-200 flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${col.dotClass}`} />
                      <h3 className="font-semibold text-xs text-base-content truncate">
                        {col.label}
                      </h3>
                    </div>
                    <span className="text-xs font-semibold text-base-content/60">
                      {colApps.length}
                    </span>
                  </div>

                  <div className="p-2 space-y-2 overflow-y-auto flex-1 min-h-[150px]">
                    {colApps.map((app) => {
                      const appId = app.id || app.applicationId;
                      const noteOrLetter = app.coverLetter || app.lastNote;

                      return (
                        <div
                          key={appId}
                          onClick={() => openDrawer(app)}
                          className="p-3 bg-base-100 rounded-md border border-base-200 hover:border-primary/50 cursor-pointer transition-colors space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h4 className="font-semibold text-xs text-base-content truncate">
                                {app.candidateName}
                              </h4>
                              <p className="text-[11px] text-base-content/50">
                                {formatShortDate(app.appliedAt)}
                              </p>
                            </div>

                            {col.id === "APPLIED" && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-700 shrink-0">
                                Mới
                              </span>
                            )}
                          </div>

                          <p className="text-xs font-medium text-base-content/85 line-clamp-2">
                            {app.jobTitle}
                          </p>

                          {app.cvUrl && (
                            <div
                              className="text-[11px]"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <a
                                href={app.cvUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-primary hover:underline max-w-full"
                              >
                                <FileText className="w-3 h-3 shrink-0" />
                                <span className="truncate">{app.cvTitle || "CV.pdf"}</span>
                              </a>
                            </div>
                          )}

                          {noteOrLetter && (
                            <p className="text-[11px] text-base-content/60 line-clamp-2">
                              {noteOrLetter}
                            </p>
                          )}

                          <div
                            className="pt-2 border-t border-base-200 flex items-center justify-between gap-2"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <select
                              value={app.applicationStatus}
                              onChange={(e) => handleQuickStatusChange(app, e.target.value)}
                              className="select select-bordered select-xs text-[11px] h-7 min-h-7 flex-1 bg-base-100"
                              aria-label="Đổi trạng thái"
                            >
                              {ATS_STAGES.map((stage) => (
                                <option key={stage.id} value={stage.id}>
                                  {stage.label}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => openDrawer(app)}
                              className="btn btn-xs btn-ghost text-primary px-2 h-7 min-h-7"
                            >
                              Xem
                            </button>
                          </div>
                        </div>
                      );
                    })}

                    {colApps.length === 0 && (
                      <div className="h-24 flex items-center justify-center text-xs text-base-content/40">
                        Không có hồ sơ
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Drawer xem chi tiết & cập nhật trạng thái */}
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
