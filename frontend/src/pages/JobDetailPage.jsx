import React, { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Bookmark, Share2, ShieldAlert } from "lucide-react";
import { AppHeader } from "@/components/common/AppHeader";
import { AppFooter } from "@/components/common/AppFooter";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { JobDetailModal } from "@/features/company/components/JobDetailModal";
import { ReportJobModal } from "@/features/job/components/ReportJobModal";
import {
  Button,
  EmptyState,
  JobBadge,
  JobRow,
  Panel,
  ResponseSignal,
  Salary,
  StatusTrack,
  Tag,
} from "@/components/ui";
import { useJobStore } from "@/store/useJobStore";
import { useAuthStore } from "@/store/useAuthStore";
import { useJobReportStore } from "@/store/useJobReportStore";
import { toast } from "@/store/useToastStore";
import { jobApi } from "@/features/job/services/jobApi";
import { applicationApi } from "@/features/job/services/applicationApi";
import {
  formatDateVi,
  formatLocationCompact,
  formatShortTimestamp,
  getCompanyDisplayName,
  getDeadlineDaysLeft,
  getJobBadge,
} from "@/lib/format";

const renderSectionText = (content) => {
  if (!content) return null;
  if (typeof content === "string" && content.includes("\n")) {
    const lines = content
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    return (
      <ul className="space-y-2 text-[15px] leading-[1.6] text-ink-soft max-w-prose">
        {lines.map((line, idx) => (
          <li key={idx} className="flex items-start gap-2.5">
            <span
              className="w-1.5 h-1.5 rounded-full bg-petrol-700 mt-2.5 shrink-0"
              aria-hidden="true"
            />
            <span>{line.replace(/^[-•*]\s*/, "")}</span>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div className="text-[15px] leading-[1.6] text-ink-soft max-w-prose whitespace-pre-line">
      {content}
    </div>
  );
};

export const JobDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const {
    currentJob: job,
    similarJobs,
    detailLoading: loading,
    detailError: error,
    fetchJobDetail,
    fetchSavedJobs,
    savedJobIds,
    toggleSaveJob,
  } = useJobStore();

  const { user, isAuthenticated } = useAuthStore();
  const openReportModal = useJobReportStore((state) => state.openReportModal);
  const isJobReported = useJobReportStore((state) => state.isJobReported);

  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [appliedRecord, setAppliedRecord] = useState(null);
  const [checkingApplied, setCheckingApplied] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (id) {
      fetchJobDetail(id);
      jobApi.recordJobView(id);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    if (isAuthenticated && user?.role !== "RECRUITER") {
      fetchSavedJobs();
    }
  }, [id, fetchJobDetail, isAuthenticated, user?.role, fetchSavedJobs]);

  useEffect(() => {
    let isMounted = true;
    const targetJobId = job?.id || id;

    if (targetJobId && isAuthenticated && user?.role !== "RECRUITER") {
      setCheckingApplied(true);
      const checkPromise = applicationApi.checkJobApplied(targetJobId).catch(() => null);
      const myAppsPromise = applicationApi.getMyApplications({ limit: 100 }).catch(() => null);

      Promise.all([checkPromise, myAppsPromise])
        .then(([checkRes, myAppsRes]) => {
          if (!isMounted) return;
          const appList = Array.isArray(myAppsRes)
            ? myAppsRes
            : Array.isArray(myAppsRes?.applications)
              ? myAppsRes.applications
              : Array.isArray(myAppsRes?.data)
                ? myAppsRes.data
                : Array.isArray(myAppsRes?.items)
                  ? myAppsRes.items
                  : [];

          const matched = appList.find((app) => {
            if (app.applicationStatus === "WITHDRAWN" || app.status === "WITHDRAWN") {
              return false;
            }
            const appJobId = String(
              app.jobId || app.job?.id || app.jobPost?.jobId || "",
            ).toLowerCase();
            return (
              appJobId &&
              (appJobId === String(targetJobId).toLowerCase() ||
                appJobId === String(id || "").toLowerCase())
            );
          });

          if (matched) {
            setAppliedRecord(matched);
          } else if (checkRes?.hasApplied) {
            setAppliedRecord({ status: checkRes.status || "APPLIED" });
          } else {
            setAppliedRecord(null);
          }
        })
        .catch(() => {
          if (isMounted) setAppliedRecord(null);
        })
        .finally(() => {
          if (isMounted) setCheckingApplied(false);
        });
    } else {
      setAppliedRecord(null);
    }

    return () => {
      isMounted = false;
    };
  }, [id, job?.id, isAuthenticated, user?.role]);

  const targetJobId = job?.id || job?.jobId || id;
  const isSaved = targetJobId
    ? savedJobIds.some((sid) => String(sid).toLowerCase() === String(targetJobId).toLowerCase())
    : false;
  const isReported = job ? isJobReported(job.id) : false;

  useEffect(() => {
    if (targetJobId && isAuthenticated && user?.role !== "RECRUITER") {
      jobApi
        .checkIsJobSaved(targetJobId)
        .then((res) => {
          if (res?.isSaved) {
            useJobStore.setState((state) => ({
              savedJobIds: [...new Set([...state.savedJobIds, targetJobId])],
            }));
          }
        })
        .catch(() => {});
    }
  }, [targetJobId, isAuthenticated, user?.role]);

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
    toast.info("Đã sao chép liên kết", "Bạn có thể chia sẻ tin tuyển dụng này.");
    setTimeout(() => setCopied(false), 2500);
  };

  const handleApplySuccess = (jobTitle) => {
    setAppliedRecord({
      status: "APPLIED",
      appliedAt: new Date().toISOString(),
    });
    toast.success(
      "Đã nộp đơn",
      `Đã nộp đơn vị trí "${jobTitle}". Theo dõi tiến độ tại Đơn của tôi.`,
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-mist text-ink">
        <AppHeader />
        <main className="flex-1 max-w-page w-full mx-auto px-4 md:px-6 xl:px-8 py-8">
          <div className="h-4 w-36 bg-line rounded-tag mb-6 animate-pulse" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Panel className="lg:col-span-8 p-6 space-y-5 animate-pulse">
              <div className="h-8 bg-line rounded-tag w-3/4" />
              <div className="h-6 bg-line/70 rounded-tag w-1/3" />
              <div className="h-32 bg-line/60 rounded-control w-full" />
              <div className="h-48 bg-line/50 rounded-control w-full" />
            </Panel>
            <Panel className="lg:col-span-4 p-6 h-72 animate-pulse" />
          </div>
        </main>
        <AppFooter />
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="min-h-screen flex flex-col bg-mist text-ink">
        <AppHeader />
        <main className="flex-1 max-w-page w-full mx-auto px-4 md:px-6 xl:px-8 py-14">
          <EmptyState
            title="Không tìm thấy tin tuyển dụng."
            description="Tin tuyển dụng này có thể đã hết hạn hoặc tạm dừng nhận hồ sơ."
            actionLabel="Xem việc làm khác"
            onAction={() => navigate("/jobs")}
          />
        </main>
        <AppFooter />
      </div>
    );
  }

  const company = job.company || {};
  const companyName = getCompanyDisplayName(job);
  const isDraft = job.status === "DRAFT";
  const isClosed = ["CLOSED", "EXPIRED", "AUTO_HIDDEN", "BANNED"].includes(job.status);
  const badge = getJobBadge(job);
  const deadlineDays = getDeadlineDaysLeft(job.deadline);
  const isDeadlineSoon = deadlineDays !== null && deadlineDays >= 0 && deadlineDays <= 3;
  const formattedDeadline = job.deadline
    ? formatDateVi(job.deadline) || String(job.deadline)
    : "Không giới hạn";
  const locationText = formatLocationCompact(job.province || job.location);
  const skills = Array.isArray(job.skills) ? job.skills.filter(Boolean) : [];
  const hasApplied = Boolean(appliedRecord);

  const appliedHistory = Array.isArray(appliedRecord?.statusHistory)
    ? appliedRecord.statusHistory.map((h) => ({
        status: h.status || h.newStatus,
        timestamp: formatShortTimestamp(h.changedAt || h.createdAt),
        note: h.note,
      }))
    : appliedRecord
      ? [
          {
            status: appliedRecord.status || "APPLIED",
            timestamp: formatShortTimestamp(
              appliedRecord.appliedAt || appliedRecord.createdAt,
            ),
          },
        ]
      : [];

  return (
    <div className="min-h-screen flex flex-col bg-mist text-ink font-sans">
      <AppHeader />

      <main className="flex-1 max-w-page w-full mx-auto px-4 md:px-6 xl:px-8 py-7 pb-24 lg:pb-12">
        {/* Breadcrumb */}
        <nav
          aria-label="Đường dẫn"
          className="flex items-center gap-2 text-[13px] text-ink-soft mb-5"
        >
          <button
            type="button"
            onClick={() => navigate("/jobs")}
            className="inline-flex items-center gap-1 font-medium hover:text-petrol-700 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Việc làm</span>
          </button>
          <span className="text-ink-faint">/</span>
          <span className="truncate text-ink font-medium">{job.title}</span>
        </nav>

        {isDraft && (
          <div className="mb-6 rounded-control border border-line bg-saffron-100 text-[#7A4E00] px-4 py-3 text-[14px]">
            <strong>Bản nháp:</strong> Tin tuyển dụng này chưa được công khai nên tạm đóng chức năng nộp đơn.
          </div>
        )}

        {isClosed && (
          <div className="mb-6 rounded-control border border-danger/30 bg-danger-bg text-danger px-4 py-3 text-[14px]">
            <strong>Đã đóng tuyển dụng:</strong> Vị trí này đã hết hạn hoặc tạm dừng nhận hồ sơ.
          </div>
        )}

        {/* Bố cục 2 cột: 8/12 chính + 4/12 cột phải sticky */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* CỘT CHÍNH (8/12) */}
          <div className="lg:col-span-8 space-y-6">
            <Panel className="p-6 space-y-6">
              {/* Tiêu đề, Lương, Tag công nghệ */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  {badge && <JobBadge badge={badge} />}
                  {job.industry && (
                    <span className="text-[13px] text-ink-soft">{job.industry}</span>
                  )}
                </div>

                <h1 className="text-[26px] sm:text-[30px] leading-[1.25] font-bold text-ink line-clamp-2">
                  {job.title}
                </h1>

                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2 pt-1">
                  <Salary value={job.salary ?? job} size="lg" />
                  <span className="text-[14px] text-ink-soft">{locationText}</span>
                </div>

                {skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {skills.map((skill) => (
                      <Tag key={skill}>{skill}</Tag>
                    ))}
                  </div>
                )}
              </div>

              {/* Thông số hai cột dạng dl — không dùng icon cho từng dòng */}
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3.5 p-4 rounded-control bg-mist border border-line text-[14px]">
                <div>
                  <dt className="text-[13px] text-ink-faint">Cấp bậc</dt>
                  <dd className="font-medium text-ink mt-0.5">
                    {job.level || "Chưa cập nhật"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[13px] text-ink-faint">Hình thức làm việc</dt>
                  <dd className="font-medium text-ink mt-0.5">
                    {job.workplaceType || "Tại văn phòng"}
                    {job.employmentType ? ` · ${job.employmentType}` : ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-[13px] text-ink-faint">Kinh nghiệm</dt>
                  <dd className="font-medium text-ink mt-0.5">
                    {job.experience || "Không yêu cầu"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[13px] text-ink-faint">Hạn nộp hồ sơ</dt>
                  <dd
                    className={`font-medium mt-0.5 tabular-nums ${
                      isDeadlineSoon ? "text-danger" : "text-ink"
                    }`}
                  >
                    {formattedDeadline}
                    {isDeadlineSoon
                      ? deadlineDays === 0
                        ? " (hôm nay)"
                        : ` (còn ${deadlineDays} ngày)`
                      : ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-[13px] text-ink-faint">Số lượng tuyển</dt>
                  <dd className="font-medium text-ink mt-0.5">
                    {job.vacancies ? `${job.vacancies} người` : "Không giới hạn"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[13px] text-ink-faint">Địa điểm làm việc</dt>
                  <dd className="font-medium text-ink mt-0.5">
                    {job.address || job.province || "Việt Nam"}
                  </dd>
                </div>
              </dl>

              {/* Nội dung chi tiết */}
              <div className="space-y-6 pt-2">
                {job.description && (
                  <section className="space-y-2.5">
                    <h2 className="text-[17px] font-semibold text-ink">
                      Mô tả công việc
                    </h2>
                    {renderSectionText(job.description)}
                  </section>
                )}

                {job.requirements && (
                  <section className="space-y-2.5 pt-4 border-t border-line">
                    <h2 className="text-[17px] font-semibold text-ink">Yêu cầu</h2>
                    {renderSectionText(job.requirements)}
                  </section>
                )}

                {job.benefits && (
                  <section className="space-y-2.5 pt-4 border-t border-line">
                    <h2 className="text-[17px] font-semibold text-ink">Quyền lợi</h2>
                    {renderSectionText(job.benefits)}
                  </section>
                )}
              </div>
            </Panel>
          </div>

          {/* CỘT PHẢI STICKY (4/12) */}
          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-[76px]">
            <Panel className="p-6 space-y-5">
              {/* Thông tin công ty */}
              <div className="flex items-start gap-3.5">
                <CompanyLogo src={company.logo} name={companyName} size={64} />
                <div className="min-w-0 flex-1">
                  <h2 className="text-[16px] font-semibold text-ink line-clamp-2">
                    {companyName}
                  </h2>
                  {company.industry && (
                    <p className="text-[13px] text-ink-soft truncate mt-0.5">
                      {company.industry}
                    </p>
                  )}
                  {job.companyId && (
                    <Link
                      to={`/companies/${job.companyId}`}
                      className="inline-block mt-1.5 text-[13px] font-medium text-petrol-700 hover:underline"
                    >
                      Xem trang công ty
                    </Link>
                  )}
                </div>
              </div>

              <ResponseSignal
                replyDays={company.avgReplyDays}
                viewRate={company.applicationViewRate}
              />

              {/* Hành động chính: Nút accent Ứng tuyển HOẶC StatusTrack full nếu đã nộp */}
              <div className="space-y-3 pt-2 border-t border-line">
                {checkingApplied ? (
                  <Button variant="primary" loading className="w-full">
                    Đang kiểm tra trạng thái
                  </Button>
                ) : hasApplied ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-semibold text-ink">
                        Trạng thái đơn của bạn
                      </span>
                      <Link
                        to="/my-applications"
                        className="text-[13px] font-medium text-petrol-700 hover:underline"
                      >
                        Chi tiết đơn
                      </Link>
                    </div>
                    <StatusTrack
                      status={appliedRecord.status || appliedRecord.applicationStatus}
                      history={appliedHistory}
                      variant="full"
                    />
                  </div>
                ) : isDraft || isClosed ? (
                  <Button variant="secondary" disabled className="w-full">
                    {isDraft ? "Bản nháp" : "Đã đóng tuyển dụng"}
                  </Button>
                ) : (
                  <Button
                    variant="accent"
                    size="lg"
                    onClick={() => setIsApplyModalOpen(true)}
                    className="w-full"
                  >
                    Ứng tuyển
                  </Button>
                )}

                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => toggleSaveJob(targetJobId)}
                    className="flex-1"
                  >
                    <Bookmark
                      className={`w-4 h-4 ${isSaved ? "fill-current text-petrol-700" : ""}`}
                      aria-hidden="true"
                    />
                    <span>{isSaved ? "Đã lưu" : "Lưu"}</span>
                  </Button>
                  <Button variant="secondary" size="sm" onClick={handleShare}>
                    <Share2 className="w-4 h-4" aria-hidden="true" />
                    <span>{copied ? "Đã chép" : "Chia sẻ"}</span>
                  </Button>
                </div>

                <div className="pt-1 flex items-center justify-between text-[13px]">
                  <span className="text-ink-faint">Không thu phí ứng viên</span>
                  <button
                    type="button"
                    disabled={isReported}
                    onClick={() =>
                      openReportModal({
                        id: job.id,
                        title: job.title,
                        companyName,
                      })
                    }
                    className="inline-flex items-center gap-1 text-danger hover:underline disabled:opacity-50 disabled:no-underline cursor-pointer"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isReported ? "Đã báo cáo" : "Báo cáo tin"}</span>
                  </button>
                </div>
              </div>
            </Panel>

            {/* Việc làm tương tự (3 dòng JobRow) */}
            {similarJobs && similarJobs.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-[16px] font-semibold text-ink">
                  Việc làm tương tự
                </h3>
                <Panel className="overflow-hidden">
                  {similarJobs.slice(0, 3).map((simJob) => (
                    <JobRow key={simJob.id || simJob.jobId} job={simJob} compact />
                  ))}
                </Panel>
              </div>
            )}
          </aside>
        </div>
      </main>

      {/* Thanh ứng tuyển cố định ở đáy màn hình trên mobile */}
      {!isDraft && !isClosed && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-surface border-t border-line px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex items-center gap-3">
          {hasApplied ? (
            <Link to="/my-applications" className="flex-1">
              <Button variant="primary" className="w-full">
                Xem tiến độ đơn
              </Button>
            </Link>
          ) : (
            <Button
              variant="accent"
              onClick={() => setIsApplyModalOpen(true)}
              className="flex-1"
            >
              Ứng tuyển
            </Button>
          )}
          <Button
            variant="secondary"
            onClick={() => toggleSaveJob(targetJobId)}
            aria-label={isSaved ? "Bỏ lưu tin" : "Lưu tin"}
          >
            <Bookmark
              className={`w-4 h-4 ${isSaved ? "fill-current text-petrol-700" : ""}`}
              aria-hidden="true"
            />
          </Button>
        </div>
      )}

      {isApplyModalOpen && !isDraft && !isClosed && (
        <JobDetailModal
          job={job}
          company={company}
          isOpen={isApplyModalOpen}
          onClose={() => setIsApplyModalOpen(false)}
          onApplySuccess={handleApplySuccess}
        />
      )}

      <ReportJobModal />
      <AppFooter />
    </div>
  );
};

export default JobDetailPage;
