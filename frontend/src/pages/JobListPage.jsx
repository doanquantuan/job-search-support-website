import React, { useEffect, useState, useRef, useMemo, useCallback } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ChevronDown, Check, Bookmark, ExternalLink } from "lucide-react";
import { AppHeader } from "@/components/common/AppHeader";
import { AppFooter } from "@/components/common/AppFooter";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { JobSearchBar } from "@/features/job/components/JobSearchBar";
import { JobFilterBar } from "@/features/job/components/JobFilterBar";
import { JobPagination } from "@/features/job/components/JobPagination";
import { JobDetailModal } from "@/features/company/components/JobDetailModal";
import {
  Button,
  EmptyState,
  JobRow,
  JobRowSkeleton,
  Panel,
  Salary,
  StatusTrack,
  Tabs,
  Tag,
  ResponseSignal,
} from "@/components/ui";
import { useJobStore } from "@/store/useJobStore";
import { useAuthStore } from "@/store/useAuthStore";
import { jobApi } from "@/features/job/services/jobApi";
import { applicationApi } from "@/features/job/services/applicationApi";
import { toast } from "@/store/useToastStore";
import { JOB_SORT_OPTIONS as SORT_OPTIONS } from "@/constants/jobFilters";
import {
  formatDateVi,
  formatLocationCompact,
  getCompanyDisplayName,
  getDeadlineDaysLeft,
  parseSalaryRangeMillions,
} from "@/lib/format";

const WORK_MODE_LABEL = {
  ONSITE: "Tại văn phòng",
  HYBRID: "Hybrid",
  REMOTE: "Từ xa",
};

const LEVEL_LABEL = {
  INTERN: "Thực tập",
  FRESHER: "Fresher",
  JUNIOR: "Junior",
  MIDDLE: "Middle",
  SENIOR: "Senior",
  LEAD: "Lead",
  MANAGER: "Manager",
};

const LIST_TABS = [
  { value: "latest", label: "Mới nhất" },
  { value: "high_salary", label: "Lương cao" },
  { value: "fresher", label: "Thực tập / Fresher" },
  { value: "remote", label: "Từ xa" },
];

const renderProseLines = (content) => {
  if (!content) return null;
  if (Array.isArray(content)) {
    return (
      <ul className="space-y-2 text-[14px] leading-[1.6] text-ink-soft max-w-prose">
        {content.filter(Boolean).map((item, idx) => (
          <li key={idx} className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-ink-faint mt-2 shrink-0" aria-hidden="true" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    );
  }
  const str = String(content).trim();
  if (!str) return null;
  const lines = str
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length <= 1) {
    return (
      <p className="text-[14px] leading-[1.6] text-ink-soft max-w-prose whitespace-pre-line">
        {str}
      </p>
    );
  }
  return (
    <ul className="space-y-2 text-[14px] leading-[1.6] text-ink-soft max-w-prose">
      {lines.map((line, idx) => (
        <li key={idx} className="flex items-start gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-ink-faint mt-2 shrink-0" aria-hidden="true" />
          <span>{line.replace(/^[-•*]\s*/, "")}</span>
        </li>
      ))}
    </ul>
  );
};

export const JobListPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuthStore();
  const {
    jobs,
    loading,
    error,
    sortBy,
    setKeyword,
    setLocation,
    setSortBy,
    fetchJobs,
    resetFilters,
    savedJobIds,
    toggleSaveJob,
    selectedJob,
    setSelectedJob,
  } = useJobStore();

  const [activeTab, setActiveTab] = useState(searchParams.get("tab") || "latest");
  const [activeJobId, setActiveJobId] = useState(searchParams.get("job") || null);
  const [activeJobDetail, setActiveJobDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [myApplications, setMyApplications] = useState([]);

  const [sortOpen, setSortOpen] = useState(false);
  const sortMenuRef = useRef(null);

  // Đồng bộ URL query ban đầu khi vào từ Trang chủ hoặc Header
  useEffect(() => {
    const qKeyword = searchParams.get("keyword") || "";
    const qLocation = searchParams.get("location") || "";
    const qTab = searchParams.get("tab");
    if (qKeyword) setKeyword(qKeyword);
    if (qLocation) setLocation(qLocation);
    if (qTab && LIST_TABS.some((t) => t.value === qTab)) {
      setActiveTab(qTab);
    }
    fetchJobs();
  }, []);

  // Lấy đơn ứng tuyển của user để hiện StatusTrack thay nút Ứng tuyển
  useEffect(() => {
    let isMounted = true;
    if (user?.role === "JOB_SEEKER") {
      applicationApi
        .getMyApplications({ limit: 50 })
        .then((res) => {
          if (!isMounted || !res) return;
          const items = Array.isArray(res)
            ? res
            : res.applications || res.data || res.items || [];
          setMyApplications(items);
        })
        .catch(() => {});
    } else {
      setMyApplications([]);
    }
    return () => {
      isMounted = false;
    };
  }, [user?.id, user?.role]);

  const appliedStatusByJobId = useMemo(() => {
    const map = {};
    myApplications.forEach((app) => {
      if (app.status === "WITHDRAWN" || app.applicationStatus === "WITHDRAWN") return;
      const jid = app.jobId || app.job?.jobId || app.job?.id;
      if (jid && !map[jid]) {
        map[jid] = app.status || app.applicationStatus || "APPLIED";
      }
    });
    return map;
  }, [myApplications]);

  // Lọc theo Tab trên cùng danh sách (không lặp tin)
  const tabbedJobs = useMemo(() => {
    if (!jobs.length) return [];
    if (activeTab === "high_salary") {
      return jobs.filter((job) => {
        const range = parseSalaryRangeMillions(job.salary ?? job);
        return range ? range.max >= 25 : false;
      });
    }
    if (activeTab === "fresher") {
      return jobs.filter((job) => {
        const lv = String(job.jobLevel || job.level || "").toUpperCase();
        const title = String(job.title || "").toLowerCase();
        return (
          lv === "INTERN" ||
          lv === "FRESHER" ||
          title.includes("intern") ||
          title.includes("fresher") ||
          title.includes("thực tập")
        );
      });
    }
    if (activeTab === "remote") {
      return jobs.filter((job) => {
        const wm = String(job.workMode || job.workplaceType || "").toUpperCase();
        const loc = String(job.province || job.location || "").toLowerCase();
        return wm.includes("REMOTE") || loc.includes("remote") || loc.includes("từ xa");
      });
    }
    return jobs;
  }, [jobs, activeTab]);

  // Chọn tin đầu tiên cho khung phải nếu chưa có hoặc tin đang chọn không còn trong danh sách
  useEffect(() => {
    if (!tabbedJobs.length) {
      setActiveJobId(null);
      setActiveJobDetail(null);
      return;
    }
    const stillExists = tabbedJobs.some((j) => (j.id || j.jobId) === activeJobId);
    if (!activeJobId || !stillExists) {
      setActiveJobId(tabbedJobs[0].id || tabbedJobs[0].jobId);
    }
  }, [tabbedJobs, activeJobId]);

  // Tải chi tiết cho khung phải khi đổi tin được chọn
  useEffect(() => {
    let isMounted = true;
    if (!activeJobId) {
      setActiveJobDetail(null);
      return;
    }

    const baseJob = tabbedJobs.find((j) => (j.id || j.jobId) === activeJobId) || null;
    setActiveJobDetail(baseJob);
    setLoadingDetail(true);

    jobApi
      .getJobById(activeJobId)
      .then((res) => {
        if (!isMounted || !res) return;
        const full = res.job || res.data || res;
        setActiveJobDetail((prev) => ({ ...(prev || {}), ...full }));
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setLoadingDetail(false);
      });

    return () => {
      isMounted = false;
    };
  }, [activeJobId]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (sortMenuRef.current && !sortMenuRef.current.contains(event.target)) {
        setSortOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setSortOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const currentSortLabel =
    SORT_OPTIONS.find((o) => o.value === sortBy)?.label || "Mới nhất";

  const handleSelectRow = useCallback(
    (job) => {
      const jid = job.id || job.jobId;
      if (window.innerWidth < 1024) {
        navigate(`/jobs/${jid}`);
        return;
      }
      setActiveJobId(jid);
      const next = new URLSearchParams(searchParams);
      next.set("job", jid);
      setSearchParams(next, { replace: true });
    },
    [navigate, searchParams, setSearchParams],
  );

  const handleTabChange = (nextTab) => {
    setActiveTab(nextTab);
    const next = new URLSearchParams(searchParams);
    if (nextTab === "latest") next.delete("tab");
    else next.set("tab", nextTab);
    setSearchParams(next, { replace: true });
  };

  const handleApplySuccess = (jobTitle) => {
    toast.success(
      "Đã nộp đơn",
      `Đã nộp đơn vị trí "${jobTitle}". Theo dõi tiến độ tại Đơn của tôi.`,
    );
    if (detailId) {
      setMyApplications((prev) => [
        { jobId: detailId, status: "APPLIED" },
        ...prev,
      ]);
    }
  };

  const detail = activeJobDetail;
  const detailId = detail?.id || detail?.jobId;
  const detailCompanyName = getCompanyDisplayName(detail);
  const detailCompanyLogo =
    detail?.logo || detail?.companyLogo || detail?.company?.logo;
  const detailCompanyId =
    detail?.companyId || detail?.company?.companyId || detail?.company?.id;
  const detailLocation = formatLocationCompact(detail?.province || detail?.location);
  const detailWorkMode =
    WORK_MODE_LABEL[detail?.workMode] || detail?.workplaceType || "Chưa cập nhật";
  const detailLevel =
    LEVEL_LABEL[detail?.jobLevel] || detail?.level || "Chưa cập nhật";
  const detailSkills = Array.isArray(detail?.skills) ? detail.skills.filter(Boolean) : [];
  const detailDeadlineDays = getDeadlineDaysLeft(detail?.deadline);
  const isDeadlineSoon =
    detailDeadlineDays !== null && detailDeadlineDays >= 0 && detailDeadlineDays <= 3;
  const detailAppliedStatus = detailId ? appliedStatusByJobId[detailId] || null : null;
  const isDetailSaved = detailId ? savedJobIds.includes(detailId) : false;

  return (
    <div className="min-h-screen flex flex-col bg-mist text-ink font-sans">
      <AppHeader />

      <JobSearchBar />

      <main className="flex-1 max-w-page w-full mx-auto px-4 md:px-6 xl:px-8 py-7">
        <JobFilterBar />

        {/* Tabs chủ đề + Sắp xếp */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <Tabs
            value={activeTab}
            onChange={handleTabChange}
            items={LIST_TABS}
            className="flex-1"
          />

          <div className="relative self-end sm:self-auto shrink-0" ref={sortMenuRef}>
            <button
              type="button"
              onClick={() => setSortOpen((prev) => !prev)}
              aria-expanded={sortOpen}
              className="inline-flex items-center gap-2 h-9 px-3 rounded-control border border-line-strong bg-surface text-[13px] text-ink-soft hover:border-petrol-600 hover:text-ink transition-colors cursor-pointer"
            >
              <span>
                Sắp xếp: <strong className="font-semibold text-ink">{currentSortLabel}</strong>
              </span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-150 ${
                  sortOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            {sortOpen && (
              <div className="absolute right-0 top-full mt-1.5 w-48 bg-surface border border-line rounded-surface shadow-pop py-1 z-30">
                {SORT_OPTIONS.map((opt) => {
                  const isOptionActive = sortBy === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setSortBy(opt.value);
                        setSortOpen(false);
                      }}
                      className={`w-full text-left px-3.5 py-2 text-[13px] flex items-center justify-between transition-colors cursor-pointer ${
                        isOptionActive
                          ? "font-semibold text-petrol-700 bg-petrol-50"
                          : "text-ink-soft hover:bg-mist hover:text-ink"
                      }`}
                    >
                      <span>{opt.label}</span>
                      {isOptionActive && (
                        <Check className="w-4 h-4 text-petrol-700 shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Nội dung chính: 4 trạng thái (Đang tải / Lỗi / Rỗng / Hai khung) */}
        {loading ? (
          <div className="flex flex-col lg:flex-row gap-6">
            <Panel className="w-full lg:w-[440px] shrink-0 overflow-hidden">
              <JobRowSkeleton count={6} />
            </Panel>
            <Panel className="hidden lg:block flex-1 p-6 h-[560px] animate-pulse" />
          </div>
        ) : error ? (
          <EmptyState
            title="Không tải được danh sách việc làm."
            description="Kết nối máy chủ bị gián đoạn. Thử tải lại."
            actionLabel="Thử lại"
            onAction={fetchJobs}
          />
        ) : tabbedJobs.length === 0 ? (
          <EmptyState
            title="Chưa có việc nào khớp bộ lọc này."
            description="Thử bỏ bớt bộ lọc hiện tại hoặc chuyển sang mục Mới nhất."
            actionLabel="Xóa bộ lọc"
            onAction={() => {
              setActiveTab("latest");
              resetFilters();
            }}
          />
        ) : (
          <div className="flex flex-col lg:flex-row gap-6 items-start">
            {/* Khung trái: Danh sách hàng việc làm (440px trên desktop) */}
            <Panel className="w-full lg:w-[440px] shrink-0 overflow-hidden lg:max-h-[calc(100vh-140px)] lg:overflow-y-auto">
              {tabbedJobs.map((job) => {
                const jid = job.id || job.jobId;
                return (
                  <JobRow
                    key={jid}
                    job={job}
                    compact
                    selected={activeJobId === jid}
                    isSaved={savedJobIds.includes(jid)}
                    applicationStatus={appliedStatusByJobId[jid] || null}
                    onToggleSave={toggleSaveJob}
                    onSelect={handleSelectRow}
                  />
                );
              })}
            </Panel>

            {/* Khung phải: Chi tiết việc làm cuộn riêng (chỉ hiện >= 1024px) */}
            <div className="hidden lg:block flex-1 min-w-0 sticky top-[76px]">
              {detail ? (
                <Panel className="overflow-hidden max-h-[calc(100vh-100px)] flex flex-col">
                  {/* Phần đầu cố định trong khung phải */}
                  <div className="p-6 border-b border-line bg-surface shrink-0 space-y-4">
                    <div className="flex items-start gap-3.5">
                      <CompanyLogo
                        src={detailCompanyLogo}
                        name={detailCompanyName}
                        size={48}
                      />
                      <div className="min-w-0 flex-1">
                        <h2 className="text-[20px] leading-[1.3] font-semibold text-ink line-clamp-2">
                          {detail.title}
                        </h2>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[14px] text-ink-soft">
                          {detailCompanyId ? (
                            <Link
                              to={`/companies/${detailCompanyId}`}
                              className="font-medium text-petrol-700 hover:underline"
                            >
                              {detailCompanyName}
                            </Link>
                          ) : (
                            <span className="font-medium text-ink">
                              {detailCompanyName}
                            </span>
                          )}
                          <span className="text-ink-faint">·</span>
                          <span>{detailLocation}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <Salary value={detail.salary ?? detail} size="lg" />

                      <div className="flex items-center gap-2">
                        {detailAppliedStatus ? (
                          <StatusTrack
                            status={detailAppliedStatus}
                            variant="compact"
                          />
                        ) : (
                          <Button
                            variant="accent"
                            size="sm"
                            onClick={() => setSelectedJob(detail)}
                          >
                            Ứng tuyển
                          </Button>
                        )}
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => detailId && toggleSaveJob(detailId)}
                        >
                          <Bookmark
                            className={`w-4 h-4 ${isDetailSaved ? "fill-current text-petrol-700" : ""}`}
                            aria-hidden="true"
                          />
                          <span>{isDetailSaved ? "Đã lưu" : "Lưu"}</span>
                        </Button>
                        <Link
                          to={`/jobs/${detailId}`}
                          aria-label="Mở trang chi tiết"
                          className="h-9 px-2.5 rounded-control border border-line-strong bg-surface text-ink-soft hover:border-petrol-600 hover:text-ink inline-flex items-center justify-center transition-colors"
                        >
                          <ExternalLink className="w-4 h-4" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </div>

                  {/* Nội dung cuộn của tin tuyển dụng */}
                  <div className="p-6 overflow-y-auto space-y-6 transition-opacity duration-150">
                    <ResponseSignal
                      replyDays={detail.company?.avgReplyDays}
                      viewRate={detail.company?.applicationViewRate}
                    />

                    {/* dl hai cột không dùng icon cho từng dòng */}
                    <dl className="grid grid-cols-2 gap-x-6 gap-y-3 p-4 rounded-control bg-mist border border-line text-[13px]">
                      <div>
                        <dt className="text-ink-faint">Cấp bậc</dt>
                        <dd className="font-medium text-ink mt-0.5">{detailLevel}</dd>
                      </div>
                      <div>
                        <dt className="text-ink-faint">Hình thức</dt>
                        <dd className="font-medium text-ink mt-0.5">{detailWorkMode}</dd>
                      </div>
                      <div>
                        <dt className="text-ink-faint">Địa điểm</dt>
                        <dd className="font-medium text-ink mt-0.5">{detailLocation}</dd>
                      </div>
                      <div>
                        <dt className="text-ink-faint">Kinh nghiệm</dt>
                        <dd className="font-medium text-ink mt-0.5">
                          {detail.experience || "Không yêu cầu"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-ink-faint">Hạn nộp</dt>
                        <dd
                          className={`font-medium mt-0.5 tabular-nums ${
                            isDeadlineSoon ? "text-danger" : "text-ink"
                          }`}
                        >
                          {detail.deadline ? formatDateVi(detail.deadline) : "Không giới hạn"}
                        </dd>
                      </div>
                      {detail.vacancies && (
                        <div>
                          <dt className="text-ink-faint">Số lượng</dt>
                          <dd className="font-medium text-ink mt-0.5">
                            {detail.vacancies} người
                          </dd>
                        </div>
                      )}
                    </dl>

                    {detailSkills.length > 0 && (
                      <div className="space-y-2">
                        <h3 className="text-[14px] font-semibold text-ink">Công nghệ</h3>
                        <div className="flex flex-wrap gap-1.5">
                          {detailSkills.map((sk) => (
                            <Tag key={sk}>{sk}</Tag>
                          ))}
                        </div>
                      </div>
                    )}

                    {loadingDetail && !detail.description ? (
                      <div className="space-y-2.5 animate-pulse">
                        <div className="h-4 bg-line/80 rounded-tag w-1/3" />
                        <div className="h-3.5 bg-line/60 rounded-tag w-full" />
                        <div className="h-3.5 bg-line/60 rounded-tag w-5/6" />
                      </div>
                    ) : (
                      <>
                        {detail.description && (
                          <div className="space-y-2">
                            <h3 className="text-[16px] font-semibold text-ink">
                              Mô tả công việc
                            </h3>
                            {renderProseLines(detail.description)}
                          </div>
                        )}
                        {detail.requirements && (
                          <div className="space-y-2">
                            <h3 className="text-[16px] font-semibold text-ink">
                              Yêu cầu
                            </h3>
                            {renderProseLines(detail.requirements)}
                          </div>
                        )}
                        {detail.benefits && (
                          <div className="space-y-2">
                            <h3 className="text-[16px] font-semibold text-ink">
                              Quyền lợi
                            </h3>
                            {renderProseLines(detail.benefits)}
                          </div>
                        )}
                      </>
                    )}

                    <div className="pt-4 border-t border-line">
                      <Link
                        to={`/jobs/${detailId}`}
                        className="text-[13px] font-semibold text-petrol-700 hover:underline inline-flex items-center gap-1.5"
                      >
                        <span>Xem toàn bộ trang chi tiết</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </Panel>
              ) : null}
            </div>
          </div>
        )}

        {!loading && tabbedJobs.length > 0 && <JobPagination />}
      </main>

      {selectedJob && (
        <JobDetailModal
          job={selectedJob}
          company={selectedJob.company}
          isOpen={Boolean(selectedJob)}
          onClose={() => setSelectedJob(null)}
          onApplySuccess={handleApplySuccess}
        />
      )}

      <AppFooter />
    </div>
  );
};

export default JobListPage;
