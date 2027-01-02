import React, { useEffect, useState, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Users,
  Search,
  LayoutGrid,
  List,
  Calendar,
  FileText,
  Clock,
  ChevronRight,
  Eye,
  Award,
  XCircle,
  ExternalLink,
  Loader2,
} from "lucide-react";
import { useRecruiterApplicantStore } from "@/store/useRecruiterApplicantStore";
import { jobApi } from "@/features/job/services/jobApi";
import { StatusBadge } from "@/components/common/StatusBadge";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { CandidateDrawer } from "@/features/recruiter/components/CandidateDrawer";
import { EmptyState } from "@/components/common/EmptyState";

const KANBAN_COLUMNS = [
  {
    id: "APPLIED",
    label: "Mới nộp",
    borderTop: "border-t-[#005F78]",
    dot: "bg-[#005F78]",
    icon: FileText,
  },
  {
    id: "VIEWED",
    label: "Đã xem",
    borderTop: "border-t-[#007694]",
    dot: "bg-[#007694]",
    icon: Eye,
  },
  {
    id: "REVIEWING",
    label: "Đang đánh giá",
    borderTop: "border-t-[#465860]",
    dot: "bg-[#465860]",
    icon: Clock,
  },
  {
    id: "INTERVIEW",
    label: "Mời phỏng vấn",
    borderTop: "border-t-[#9A5506]",
    dot: "bg-[#9A5506]",
    icon: Calendar,
  },
  {
    id: "HIRED",
    label: "Trúng tuyển",
    borderTop: "border-t-[#1E7B44]",
    dot: "bg-[#1E7B44]",
    icon: Award,
  },
  {
    id: "REJECTED",
    label: "Chưa phù hợp",
    borderTop: "border-t-[#C83E2B]",
    dot: "bg-[#C83E2B]",
    icon: XCircle,
  },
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
      .getMyJobs({ status: "PUBLISHED", limit: 100 })
      .then((res) => {
        const raw = res.data || [];
        setJobList(raw.filter((j) => !j?.status || j.status === "PUBLISHED"));
      })
      .catch(() => {});

    fetchApplications(urlJobId);
  }, [urlJobId]);

  const handleJobSelectChange = (newJobId) => {
    setSearchParams(newJobId === "all" ? {} : { jobId: newJobId });
    setSelectedJobId(newJobId);
  };

  const jobOptions = useMemo(
    () => [
      { value: "all", label: `Tất cả tin đang tuyển (${jobList.length} tin)` },
      ...jobList.map((j) => ({
        value: String(j.id || j.jobId),
        label: j.title,
      })),
    ],
    [jobList]
  );

  const filteredApplications = applications.filter((app) => {
    if (!searchKeyword.trim()) return true;
    const q = searchKeyword.trim().toLowerCase();
    return (
      (app.candidateName || "").toLowerCase().includes(q) ||
      (app.candidateEmail || "").toLowerCase().includes(q) ||
      (app.jobTitle && app.jobTitle.toLowerCase().includes(q)) ||
      (app.skills && app.skills.some((s) => s.toLowerCase().includes(q)))
    );
  });

  return (
    <div className="space-y-5 pb-12">
      {/* Header Bar (trực tiếp trên nền trang, không bọc khung viền riêng) */}
      <div>
        <h1 className="text-[22px] leading-[28px] font-semibold text-[#152329] tracking-tight">
          Hồ sơ ứng viên
        </h1>
      </div>

      {/* KPI Metric Strip (tách riêng khối số liệu tổng quan) */}
      <div className="bg-white border border-[#D5E2E7] rounded-[4px] grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E9F0]">
        <div className="p-4 sm:p-5">
          <p className="text-[13px] font-medium text-[#4F616A]">Tổng hồ sơ</p>
          <p className="text-[26px] leading-[32px] font-semibold text-[#152329] tabular-nums mt-1">
            {metrics.total ?? 0}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-[13px] font-medium text-[#4F616A]">Đang đánh giá</p>
          <p className="text-[26px] leading-[32px] font-semibold text-[#005F78] tabular-nums mt-1">
            {metrics.reviewing ?? 0}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-[13px] font-medium text-[#4F616A]">Mời phỏng vấn</p>
          <p className="text-[26px] leading-[32px] font-semibold text-[#9A5506] tabular-nums mt-1">
            {metrics.interview ?? 0}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-[13px] font-medium text-[#4F616A]">Trúng tuyển</p>
          <p className="text-[26px] leading-[32px] font-semibold text-[#1E7B44] tabular-nums mt-1">
            {metrics.hired ?? 0}
          </p>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3.5">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          <div className="min-w-[240px] sm:max-w-xs">
            <SelectDropdown
              value={String(selectedJobId || "all")}
              onChange={(val) => handleJobSelectChange(val)}
              options={jobOptions}
              placeholder="Lọc theo vị trí tuyển dụng"
              active={selectedJobId && selectedJobId !== "all"}
              buttonClassName="w-full"
              menuWidthClass="w-full min-w-[260px]"
              ariaLabel="Lọc theo vị trí tuyển dụng"
            />
          </div>

          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#4F616A]" />
            <input
              type="text"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              placeholder="Tìm ứng viên theo tên, email, kỹ năng..."
              className="w-full h-10 pl-9 pr-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[14px] text-[#152329] placeholder:text-[#4F616A] focus:outline-none focus:border-[#005F78]"
            />
          </div>
        </div>

        {/* View Mode Switch */}
        <div className="inline-flex items-center gap-1 p-1 rounded-[4px] bg-[#F4F7F9] border border-[#E5E9F0] self-end lg:self-auto">
          <button
            type="button"
            onClick={() => setViewMode("kanban")}
            className={`h-8 px-3 rounded-[4px] text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              viewMode === "kanban"
                ? "bg-[#005F78] text-white"
                : "text-[#465860] hover:text-[#152329]"
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Kanban</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("table")}
            className={`h-8 px-3 rounded-[4px] text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              viewMode === "table"
                ? "bg-[#005F78] text-white"
                : "text-[#465860] hover:text-[#152329]"
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>Danh sách</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-[4px] border border-[#D5E2E7]">
        {/* Main Content inside Workspace */}
        {loading ? (
          <div className="p-12 text-center flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-6 h-6 text-[#005F78] animate-spin" />
            <p className="text-[13px] text-[#4F616A]">Đang tải hồ sơ ứng viên...</p>
          </div>
        ) : filteredApplications.length === 0 ? (
          <EmptyState
            icon={Users}
            className="border-0 rounded-none"
            title={
              searchKeyword
                ? "Không tìm thấy ứng viên phù hợp"
                : "Chưa có hồ sơ ứng tuyển nào"
            }
            actionText={searchKeyword ? "Xóa tìm kiếm" : "Xem tất cả vị trí"}
            onAction={() => {
              if (searchKeyword) setSearchKeyword("");
              else handleJobSelectChange("all");
            }}
          />
        ) : viewMode === "kanban" ? (
          // KANBAN BOARD (6 COLUMNS)
          <div className="p-3.5 bg-[#FAFBFD] rounded-b-[4px] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 items-start">
            {KANBAN_COLUMNS.map((col) => {
              const colApps = filteredApplications.filter(
                (a) => a.applicationStatus === col.id
              );

              return (
                <div
                  key={col.id}
                  className="bg-white rounded-[4px] border border-[#D5E2E7] flex flex-col max-h-[calc(100vh-14rem)] overflow-hidden"
                >
                  {/* Column Header */}
                  <div
                    className={`px-3 py-2.5 border-t-[3px] border-b border-[#E5E9F0] bg-[#FAFBFD] flex items-center justify-between gap-2 ${col.borderTop}`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${col.dot}`} />
                      <h3 className="font-semibold text-[13px] text-[#152329] truncate">
                        {col.label}
                      </h3>
                    </div>
                    <span className="px-2 py-0.5 rounded-[4px] bg-[#EFF6F8] text-[12px] font-semibold text-[#005F78] tabular-nums shrink-0">
                      {colApps.length}
                    </span>
                  </div>

                  {/* Cards */}
                  <div className="p-2 space-y-2 overflow-y-auto flex-1 min-h-[140px] bg-[#FAFBFD]">
                    {colApps.map((app) => (
                      <div
                        key={app.id || app.applicationId}
                        onClick={() => openDrawer(app)}
                        className="p-3 bg-white rounded-[4px] border border-[#D5E2E7] hover:border-[#005F78] cursor-pointer transition-colors space-y-2.5 group"
                      >
                        <div className="flex items-center gap-2.5">
                          {app.avatar ? (
                            <img
                              src={app.avatar}
                              alt={app.candidateName}
                              className="w-8 h-8 rounded-full object-cover border border-[#D5E2E7] shrink-0"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-[#005F78] text-white font-semibold text-[12px] flex items-center justify-center shrink-0">
                              {(app.candidateName || "U").charAt(0).toUpperCase()}
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <h4 className="font-semibold text-[13px] text-[#152329] group-hover:text-[#005F78] transition-colors truncate">
                              {app.candidateName}
                            </h4>
                            <p className="text-[12px] text-[#4F616A] truncate">
                              {app.jobTitle}
                            </p>
                            {(app.jobStatus === "BANNED" ||
                              app.jobStatus === "AUTO_HIDDEN" ||
                              app.jobPost?.status === "BANNED" ||
                              app.jobPost?.status === "AUTO_HIDDEN") && (
                              <span className="mt-1 inline-block text-[11px] font-medium text-[#C83E2B]">
                                Tin đã khóa · Chỉ xem
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-1 text-[12px] text-[#465860]">
                          <span className="flex items-center gap-1 truncate max-w-[130px]">
                            <FileText className="w-3.5 h-3.5 shrink-0 text-[#005F78]" />
                            <span className="truncate">{app.cvTitle || "CV.pdf"}</span>
                          </span>
                          {app.matchScore && (
                            <span className="text-[12px] font-semibold text-[#1E7B44] tabular-nums shrink-0">
                              {app.matchScore}%
                            </span>
                          )}
                        </div>

                        {app.skills && app.skills.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {app.skills.slice(0, 2).map((s) => (
                              <span
                                key={s}
                                className="text-[12px] px-1.5 py-0.5 rounded-[4px] bg-[#F4F7F9] text-[#465860] font-medium"
                              >
                                {s}
                              </span>
                            ))}
                            {app.skills.length > 2 && (
                              <span className="text-[12px] px-1 py-0.5 text-[#4F616A]">
                                +{app.skills.length - 2}
                              </span>
                            )}
                          </div>
                        )}

                        {col.id === "INTERVIEW" && app.interviewDetails?.date && (
                          <div className="text-[12px] px-2 py-1 rounded-[4px] bg-[#FEF5E7] text-[#9A5506] font-medium flex items-center gap-1.5 tabular-nums">
                            <Calendar className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">
                              {new Date(app.interviewDetails.date).toLocaleString("vi-VN", {
                                day: "2-digit",
                                month: "2-digit",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>
                        )}

                        <div className="flex items-center justify-between text-[12px] text-[#4F616A] pt-1.5 border-t border-[#E5E9F0] tabular-nums">
                          <span>
                            {app.appliedAt
                              ? new Date(app.appliedAt).toLocaleDateString("vi-VN")
                              : "Gần đây"}
                          </span>
                          <span className="text-[#005F78] font-semibold inline-flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                            <span>Chi tiết</span>
                            <ChevronRight className="w-3 h-3" />
                          </span>
                        </div>
                      </div>
                    ))}

                    {colApps.length === 0 && (
                      <div className="h-24 flex items-center justify-center text-[12px] text-[#4F616A]">
                        Trống
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          // TABLE VIEW
          <div className="overflow-x-auto rounded-b-[4px]">
            <table className="w-full min-w-[980px] text-left border-collapse">
              <thead>
                <tr className="bg-[#FAFBFD] text-[#4F616A] border-b border-[#E5E9F0] text-[12px] font-semibold">
                  <th className="py-3 px-5 font-semibold">Ứng viên</th>
                  <th className="py-3 px-4 font-semibold">Vị trí ứng tuyển</th>
                  <th className="py-3 px-4 font-semibold">Ngày nộp</th>
                  <th className="py-3 px-4 font-semibold">CV đính kèm</th>
                  <th className="py-3 px-4 font-semibold">Vòng tuyển dụng</th>
                  <th className="py-3 px-4 font-semibold">Ghi chú gần nhất</th>
                  <th className="py-3 px-5 font-semibold text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E9F0] text-[13px]">
                {filteredApplications.map((app) => (
                  <tr
                    key={app.id || app.applicationId}
                    className="hover:bg-[#FAFBFD] transition-colors group cursor-pointer"
                    onClick={() => openDrawer(app)}
                  >
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3 max-w-[240px]">
                        {app.avatar ? (
                          <img
                            src={app.avatar}
                            alt={app.candidateName}
                            className="w-8 h-8 rounded-full object-cover border border-[#D5E2E7] shrink-0"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-[#005F78] text-white font-semibold text-[12px] flex items-center justify-center shrink-0">
                            {(app.candidateName || "U").charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold text-[14px] text-[#152329] group-hover:text-[#005F78] transition-colors truncate">
                            {app.candidateName}
                          </p>
                          <p className="text-[12px] text-[#4F616A] truncate">
                            {app.candidateEmail}
                            {app.candidatePhone ? ` · ${app.candidatePhone}` : ""}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-medium text-[#465860] max-w-[220px]">
                      <span className="truncate block">{app.jobTitle}</span>
                      {(app.jobStatus === "BANNED" ||
                        app.jobStatus === "AUTO_HIDDEN" ||
                        app.jobPost?.status === "BANNED" ||
                        app.jobPost?.status === "AUTO_HIDDEN") && (
                        <span className="text-[11px] font-medium text-[#C83E2B]">
                          Tin đã khóa · Chỉ xem
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-[#465860] whitespace-nowrap tabular-nums">
                      {app.appliedAt
                        ? new Date(app.appliedAt).toLocaleDateString("vi-VN")
                        : "Gần đây"}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <a
                        href={app.cvUrl || "#"}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-[#005F78] hover:text-[#9A5506] hover:underline font-medium text-[13px]"
                      >
                        <FileText className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate max-w-[150px]">{app.cvTitle || "CV.pdf"}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge status={app.applicationStatus} size="sm" />
                    </td>

                    <td className="py-3.5 px-4 text-[#465860] max-w-[220px]">
                      <span className="truncate block">
                        {app.coverLetter || app.lastNote || (
                          <span className="text-[#4F616A]">Chưa có ghi chú</span>
                        )}
                      </span>
                    </td>

                    <td className="py-3.5 px-5 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => openDrawer(app)}
                        className="h-8 px-3 rounded-[4px] bg-[#EFF6F8] hover:bg-[#E1EEF2] text-[12px] font-semibold text-[#005F78] transition-colors cursor-pointer"
                      >
                        Xem hồ sơ
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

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
