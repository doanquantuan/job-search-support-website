import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  FilePlus2,
  Briefcase,
  Users,
  ShieldCheck,
  Clock,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { companyApi } from "@/features/company/services/companyApi";
import { applicationApi } from "@/features/job/services/applicationApi";
import { useRecruiterJobStore } from "@/store/useRecruiterJobStore";
import { useRecruiterApplicantStore } from "@/store/useRecruiterApplicantStore";
import { StatusBadge } from "@/components/common/StatusBadge";
import { SectionCard } from "@/components/common/SectionCard";
import { CandidateDrawer } from "@/features/recruiter/components/CandidateDrawer";

const parseChartLabel = (label = "") => {
  const parts = label.trim().split(" ");
  const day = parts[0] || "";
  const date = parts[1] ? parts[1].replace(/[()]/g, "") : "";
  return { day, date };
};

const FUNNEL_COLORS = {
  APPLIED: "bg-[#005F78]",
  VIEWED: "bg-[#007694]",
  REVIEWING: "bg-[#465860]",
  INTERVIEW: "bg-[#9A5506]",
  HIRED: "bg-[#1E7B44]",
};

export const RecruiterDashboardOverviewPage = () => {
  const [verification, setVerification] = useState(null);
  const [loadingVerification, setLoadingVerification] = useState(true);

  const [analyticsData, setAnalyticsData] = useState(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);
  const [analyticsError, setAnalyticsError] = useState(null);

  const {
    jobs = [],
    metrics: jobMetrics = {},
    loading: jobsLoading = false,
    fetchMyJobs,
    fetchJobs,
  } = useRecruiterJobStore();

  const {
    applications = [],
    metrics: applicantMetrics = {},
    loading: appsLoading = false,
    fetchApplications,
    selectedApplicant,
    isDrawerOpen,
    updatingStatus,
    openDrawer,
    closeDrawer,
    updateApplicantStatus,
  } = useRecruiterApplicantStore();

  const fetchAnalytics = useCallback(async () => {
    setLoadingAnalytics(true);
    setAnalyticsError(null);
    try {
      const data = await applicationApi.getRecruiterAnalytics({ timeRange: "7d" });
      if (data) {
        setAnalyticsData(data);
      }
    } catch (err) {
      console.warn("[RecruiterDashboardOverviewPage] Lỗi getRecruiterAnalytics:", err);
      setAnalyticsError(
        err.response?.data?.message || err.message || "Không thể tải dữ liệu phân tích lúc này"
      );
    } finally {
      setLoadingAnalytics(false);
    }
  }, []);

  useEffect(() => {
    companyApi
      .getVerificationStatus()
      .then(setVerification)
      .catch(() => {})
      .finally(() => setLoadingVerification(false));
    const loadJobs = fetchMyJobs || fetchJobs;
    if (typeof loadJobs === "function") {
      loadJobs();
    }
    if (typeof fetchApplications === "function") {
      fetchApplications("all");
    }

    fetchAnalytics();
  }, [fetchMyJobs, fetchJobs, fetchApplications, fetchAnalytics]);

  const isVerified = verification?.verificationStatus === "APPROVED";
  const isPending = verification?.verificationStatus === "PENDING";
  const isRejected = verification?.verificationStatus === "REJECTED";

  const appsByJobMap = useMemo(() => {
    const map = {};
    (analyticsData?.jobPerformances || []).forEach((jp) => {
      map[jp.id] = jp.apps || 0;
    });
    return map;
  }, [analyticsData]);

  const jobsList = Array.isArray(jobs) ? jobs : [];
  const publishedJobs = useMemo(
    () => jobsList.filter((j) => !j?.status || j.status === "PUBLISHED"),
    [jobsList]
  );
  const applicationsList = Array.isArray(applications) ? applications : [];

  const totalPublishedJobs =
    jobMetrics?.published ?? publishedJobs.length;
  const totalApplications =
    analyticsData?.kpis?.applications ?? (applicantMetrics?.total ?? applicationsList.length);
  const totalViews = analyticsData?.kpis?.views ?? (jobMetrics?.totalViews ?? 0);
  const pendingReviewCount = (applicantMetrics?.applied || 0) + (applicantMetrics?.reviewing || 0);

  const stats = [
    {
      title: "Tin đang tuyển",
      value: totalPublishedJobs.toLocaleString("vi-VN"),
      sub: jobMetrics?.publishedGrowth || "+0 tin tuần này",
      accent: "text-[#005F78]",
      link: "/recruiter/jobs",
      loading: jobsLoading,
    },
    {
      title: "Hồ sơ đã nhận",
      value: totalApplications.toLocaleString("vi-VN"),
      sub: analyticsData?.kpis?.applicationsGrowth
        ? `${analyticsData.kpis.applicationsGrowth} so với tuần trước`
        : "Tổng hồ sơ trong kỳ",
      accent: "text-[#152329]",
      link: "/recruiter/applications",
      loading: loadingAnalytics,
    },
    {
      title: "Lượt xem tin",
      value: totalViews.toLocaleString("vi-VN"),
      sub: analyticsData?.kpis?.viewsGrowth
        ? `${analyticsData.kpis.viewsGrowth} so với tuần trước`
        : "Tổng lượt xem",
      accent: "text-[#152329]",
      link: "/recruiter/jobs",
      loading: loadingAnalytics,
    },
    {
      title: "Cần xử lý ngay",
      value: pendingReviewCount.toLocaleString("vi-VN"),
      sub: `${applicantMetrics.interview || 0} hồ sơ vòng phỏng vấn`,
      accent: "text-[#9A5506]",
      link: "/recruiter/applications",
      loading: appsLoading,
    },
  ];

  const funnelStages = useMemo(() => {
    if (analyticsData?.funnel && analyticsData.funnel.length > 0) {
      return analyticsData.funnel;
    }
    return [];
  }, [analyticsData]);

  const hiredStage = funnelStages.find((s) => s.stage === "HIRED");
  const hiredSuccessPct = hiredStage ? hiredStage.pct : 0;

  const maxWeeklyCount = useMemo(() => {
    if (!analyticsData?.chart || analyticsData.chart.length === 0) return 1;
    return Math.max(...analyticsData.chart.map((d) => d.apps), 1);
  }, [analyticsData]);

  const recentApplicants = (applications || []).slice(0, 4);
  const recentJobs = publishedJobs.slice(0, 3);

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-semibold tracking-tight text-[#152329]">Tổng quan</h1>
        <Link
          to="/recruiter/jobs/create"
          className="inline-flex h-10 items-center gap-2 rounded bg-[#D98218] px-4 text-sm font-semibold text-[#152329] hover:bg-[#F6B458]"
        >
          <FilePlus2 className="h-4 w-4" />
          Đăng tin mới
        </Link>
      </div>

      {/* Verification Callout (editorial left-accent bar, no pastel wash) */}
      {!loadingVerification && !isVerified && (
        <div
          className={`p-4 rounded-[4px] border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
            isPending
              ? "bg-[#FEF5E7] border-[#F3D19E]"
              : isRejected
              ? "bg-[#FEF2F2] border-[#FECACA]"
              : "bg-[#EFF6F8] border-[#B8D7E2]"
          }`}
        >
          <div className="flex items-start gap-3">
            {isPending ? (
              <Clock className="w-5 h-5 text-[#9A5506] shrink-0 mt-0.5" />
            ) : isRejected ? (
              <ShieldCheck className="w-5 h-5 text-[#C83E2B] shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-[#005F78] shrink-0 mt-0.5" />
            )}
            <div>
              <h4 className="font-semibold text-[14px] text-[#152329]">
                {isPending
                  ? "Hồ sơ xác thực đang chờ duyệt"
                  : isRejected
                  ? "Hồ sơ xác thực bị từ chối"
                  : "Xác thực công ty để đăng tin"}
              </h4>
            </div>
          </div>
          <Link
            to="/recruiter/verification"
            className="h-9 px-3.5 rounded-[4px] border border-[#005F78] bg-white text-[#005F78] hover:bg-[#005F78] hover:text-white text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0 self-end sm:self-center"
          >
            <span>{isPending ? "Xem tiến độ" : isRejected ? "Xem lý do" : "Xác thực ngay"}</span>
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      {/* Editorial Horizontal KPI Metric Strip */}
      <div className="bg-white border border-[#D5E2E7] rounded-[4px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E9F0]">
        {stats.map((item) => (
          <Link
            key={item.title}
            to={item.link}
            className="p-5 hover:bg-[#FAFBFD] transition-colors group block"
          >
            {item.loading ? (
              <div className="space-y-2.5">
                <div className="h-3.5 w-24 bg-[#E5E9F0] rounded-[4px]" />
                <div className="h-7 w-16 bg-[#E5E9F0] rounded-[4px]" />
                <div className="h-3 w-28 bg-[#EFF6F8] rounded-[4px]" />
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-medium text-[#4F616A]">
                    {item.title}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#4F616A] group-hover:text-[#005F78] transition-colors shrink-0" />
                </div>
                <div className="mt-1.5 flex items-baseline gap-2 flex-wrap">
                  <span className={`text-[28px] leading-[34px] font-semibold tabular-nums tracking-tight ${item.accent}`}>
                    {item.value}
                  </span>
                  <span className="text-[12px] text-[#4F616A] truncate">{item.sub}</span>
                </div>
              </>
            )}
          </Link>
        ))}
      </div>

      {/* Recent Applicants & Active Jobs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Danh sách hồ sơ mới nhất (7 cols) */}
        <SectionCard
          title="Hồ sơ mới"
          size="sm"
          className="lg:col-span-7"
          rightAction={
            <Link
              to="/recruiter/applications"
              className="text-[13px] font-semibold text-[#005F78] hover:text-[#9A5506] inline-flex items-center gap-1 transition-colors"
            >
              <span>Xem tất cả ({applications.length})</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          }
          bodyClassName="p-5"
        >
          {appsLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="py-2 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-[#E5E9F0]" />
                    <div className="space-y-1.5">
                      <div className="h-3.5 w-32 bg-[#E5E9F0] rounded-[4px]" />
                      <div className="h-3 w-40 bg-[#EFF6F8] rounded-[4px]" />
                    </div>
                  </div>
                  <div className="h-7 w-16 bg-[#E5E9F0] rounded-[4px]" />
                </div>
              ))}
            </div>
          ) : recentApplicants.length === 0 ? (
            <div className="py-8 text-center space-y-1.5">
              <Users className="w-7 h-7 text-[#4F616A] mx-auto" />
              <p className="text-[14px] font-semibold text-[#152329]">Chưa có hồ sơ ứng tuyển mới</p>
              <p className="text-[13px] text-[#4F616A]">
                Hồ sơ ứng viên nộp vào các vị trí tuyển dụng sẽ hiển thị tại đây.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E5E9F0]">
              {recentApplicants.map((app) => (
                <div
                  key={app.id || app.applicationId}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-[#005F78] text-white text-[13px] font-semibold flex items-center justify-center shrink-0">
                      {app.candidateName ? app.candidateName.charAt(0).toUpperCase() : "U"}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-[#152329] truncate group-hover:text-[#005F78] transition-colors">
                        {app.candidateName}
                      </p>
                      <p className="text-[12px] text-[#4F616A] truncate">{app.jobTitle}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <StatusBadge status={app.status || app.applicationStatus} size="sm" />
                    <button
                      type="button"
                      onClick={() => openDrawer(app)}
                      className="h-8 px-3 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] hover:text-[#005F78] text-[12px] font-semibold text-[#152329] transition-colors cursor-pointer"
                    >
                      Xem CV
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        {/* Tin tuyển dụng đang hoạt động (5 cols) */}
        <SectionCard
          title="Tin đang tuyển"
          size="sm"
          className="lg:col-span-5"
          rightAction={
            <Link
              to="/recruiter/jobs"
              className="text-[13px] font-semibold text-[#005F78] hover:text-[#9A5506] inline-flex items-center gap-1 transition-colors"
            >
              <span>Quản lý ({publishedJobs.length})</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          }
          bodyClassName="p-5"
        >
          {jobsLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="p-3.5 rounded-[4px] border border-[#E5E9F0] space-y-2">
                  <div className="h-3.5 w-40 bg-[#E5E9F0] rounded-[4px]" />
                  <div className="h-3 w-24 bg-[#EFF6F8] rounded-[4px]" />
                </div>
              ))}
            </div>
          ) : recentJobs.length === 0 ? (
            <div className="py-8 text-center space-y-2.5">
              <Briefcase className="w-7 h-7 text-[#4F616A] mx-auto" />
              <p className="text-[14px] font-semibold text-[#152329]">Chưa có tin tuyển dụng đang mở</p>
              <Link
                to="/recruiter/jobs/create"
                className="h-9 px-4 rounded-[4px] bg-[#D98218] hover:bg-[#BF6F0E] text-[#152329] text-[13px] font-semibold inline-flex items-center transition-colors"
              >
                Đăng tin tuyển dụng ngay
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#E5E9F0]">
              {recentJobs.map((job) => {
                const jobId = job.id || job.jobId;
                const appsCount = appsByJobMap[jobId] ?? (job.applicationsCount || 0);
                const viewsCount = job.viewCount || 0;

                return (
                  <div
                    key={jobId}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <h4 className="text-[14px] font-semibold text-[#152329] truncate">
                        {job.title}
                      </h4>
                      <div className="flex items-center gap-2 text-[12px] text-[#4F616A] mt-1 tabular-nums">
                        <span>{viewsCount.toLocaleString("vi-VN")} lượt xem</span>
                        <span className="text-[#4F616A]">·</span>
                        <span className="font-semibold text-[#005F78]">
                          {appsCount} hồ sơ
                        </span>
                      </div>
                    </div>

                    <Link
                      to={`/recruiter/applications?jobId=${jobId}`}
                      className="h-8 px-2.5 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] hover:text-[#005F78] text-[12px] font-semibold text-[#465860] inline-flex items-center gap-1 shrink-0 transition-colors"
                    >
                      <span>Hồ sơ</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Biểu đồ xu hướng hồ sơ 7 ngày (7 cols) */}
        <SectionCard
          title="Xu hướng hồ sơ nộp trong tuần"
          size="sm"
          className="lg:col-span-7"
          rightAction={
            analyticsData?.kpis?.applicationsGrowth ? (
              <span className="text-[12px] font-semibold tabular-nums text-[#1E7B44]">
                {analyticsData.kpis.applicationsGrowth}
              </span>
            ) : null
          }
          bodyClassName="p-5"
        >
          {loadingAnalytics ? (
            <div className="pt-4 pb-2">
              <div className="h-44 flex items-end justify-between gap-3 px-2">
                {[45, 65, 30, 85, 70, 40, 55].map((h, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-2">
                    <div className="w-full flex items-end justify-center h-32">
                      <div style={{ height: `${h}%` }} className="w-full max-w-[36px] bg-[#E5E9F0] rounded-t-[4px]" />
                    </div>
                    <div className="h-3 w-6 bg-[#E5E9F0] rounded-[4px]" />
                  </div>
                ))}
              </div>
            </div>
          ) : analyticsError ? (
            <div className="py-10 text-center space-y-3">
              <AlertTriangle className="w-6 h-6 text-[#9A5506] mx-auto" />
              <p className="text-[13px] font-medium text-[#465860]">Không thể tải biểu đồ phân tích</p>
              <button
                type="button"
                onClick={fetchAnalytics}
                className="h-8 px-3 rounded-[4px] border border-[#005F78] bg-white text-[#005F78] hover:bg-[#005F78] hover:text-white text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Thử lại</span>
              </button>
            </div>
          ) : (
            <div className="pt-5 pb-1">
              <div className="h-44 flex items-end justify-between gap-2 sm:gap-4 px-2 border-b border-[#E5E9F0] pb-2">
                {(analyticsData?.chart || []).map((item, idx) => {
                  const { day, date } = parseChartLabel(item.label);
                  const heightPercent =
                    maxWeeklyCount > 0 ? Math.round((item.apps / maxWeeklyCount) * 100) : 0;
                  return (
                    <div key={idx} className="flex-1 flex flex-col items-center gap-2 group relative">
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-8 px-2 py-0.5 rounded-[4px] bg-[#003B4C] text-white text-[11px] font-medium whitespace-nowrap z-20 pointer-events-none tabular-nums">
                        {item.apps} hồ sơ · {item.views || 0} lượt xem
                      </div>

                      <div className="w-full flex items-end justify-center h-32">
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${Math.max(heightPercent, item.apps > 0 ? 8 : 3)}%` }}
                          transition={{ duration: 0.45, delay: idx * 0.04 }}
                          className={`w-full max-w-[36px] rounded-t-[4px] transition-colors ${
                            item.apps > 0
                              ? "bg-[#005F78] group-hover:bg-[#BF6F0E]"
                              : "bg-[#E5E9F0]"
                          }`}
                        />
                      </div>
                      <div className="text-center">
                        <span className="block text-[12px] font-semibold text-[#152329]">
                          {day || `N${idx + 1}`}
                        </span>
                        <span className="block text-[11px] text-[#4F616A] tabular-nums">
                          {date || ""}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </SectionCard>

        {/* Phễu chuyển đổi tuyển dụng (5 cols) */}
        <SectionCard
          title="Phễu chuyển đổi tuyển dụng"
          size="sm"
          className="lg:col-span-5"
          bodyClassName="p-5 flex flex-col justify-between gap-4"
        >
          {loadingAnalytics ? (
            <div className="space-y-4">
              {[100, 75, 50, 30, 15].map((w, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="flex justify-between">
                    <div className="h-3 w-36 bg-[#E5E9F0] rounded-[4px]" />
                    <div className="h-3 w-12 bg-[#E5E9F0] rounded-[4px]" />
                  </div>
                  <div className="h-2 w-full bg-[#EFF6F8] rounded-[4px] overflow-hidden">
                    <div style={{ width: `${w}%` }} className="h-full bg-[#E5E9F0]" />
                  </div>
                </div>
              ))}
            </div>
          ) : analyticsError ? (
            <div className="py-10 text-center space-y-3">
              <AlertTriangle className="w-6 h-6 text-[#9A5506] mx-auto" />
              <p className="text-[13px] font-medium text-[#465860]">Chưa tải được dữ liệu phễu</p>
              <button
                type="button"
                onClick={fetchAnalytics}
                className="h-8 px-3 rounded-[4px] border border-[#005F78] bg-white text-[#005F78] hover:bg-[#005F78] hover:text-white text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Thử lại</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {funnelStages.map((stage) => (
                <div key={stage.stage || stage.id} className="space-y-1">
                  <div className="flex justify-between items-center text-[13px]">
                    <span className="font-medium text-[#465860] truncate max-w-[200px]">
                      {stage.label || stage.name}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
                      <span className="font-semibold text-[#152329]">{stage.count}</span>
                      <span className="text-[12px] text-[#4F616A]">({stage.pct}%)</span>
                    </div>
                  </div>
                  <div className="h-2 w-full bg-[#EFF6F8] rounded-[4px] overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${stage.pct}%` }}
                      transition={{ duration: 0.5 }}
                      className={`h-full rounded-[4px] ${FUNNEL_COLORS[stage.stage] || "bg-[#005F78]"}`}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="pt-3 border-t border-[#E5E9F0] flex items-center justify-between text-[13px] text-[#4F616A]">
            <span>Tỷ lệ trúng tuyển:</span>
            <span className="font-semibold text-[#1E7B44] tabular-nums">{hiredSuccessPct}%</span>
          </div>
        </SectionCard>
      </div>

      {/* Candidate Drawer */}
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

export default RecruiterDashboardOverviewPage;
