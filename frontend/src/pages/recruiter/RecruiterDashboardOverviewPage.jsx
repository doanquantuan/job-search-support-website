import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  FilePlus2,
  Briefcase,
  Users,
  Building2,
  ShieldCheck,
  TrendingUp,
  Clock,
  ArrowUpRight,
  Eye,
  CheckCircle2,
  ChevronRight,
  BarChart3,
  AlertTriangle,
  RefreshCw,
  Home,
} from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { companyApi } from "@/features/company/services/companyApi";
import { applicationApi } from "@/features/job/services/applicationApi";
import { useRecruiterJobStore } from "@/store/useRecruiterJobStore";
import { useRecruiterApplicantStore } from "@/store/useRecruiterApplicantStore";
import { CandidateDrawer } from "@/features/recruiter/components/CandidateDrawer";

// Helper tách thứ và ngày từ label backend trả về ("T2 (31/10)" hoặc "CN (06/11)")
const parseChartLabel = (label = "") => {
  const parts = label.trim().split(" ");
  const day = parts[0] || "";
  const date = parts[1] ? parts[1].replace(/[()]/g, "") : "";
  return { day, date };
};

const APPLICANT_STATUS_META = {
  APPLIED: { label: "Mới nộp", dotClass: "bg-sky-500" },
  VIEWED: { label: "Đã xem", dotClass: "bg-indigo-500" },
  REVIEWING: { label: "Đang đánh giá", dotClass: "bg-purple-500" },
  INTERVIEW: { label: "Mời phỏng vấn", dotClass: "bg-amber-500" },
  HIRED: { label: "Trúng tuyển", dotClass: "bg-emerald-500" },
  REJECTED: { label: "Chưa phù hợp", dotClass: "bg-rose-500" },
};

export const RecruiterDashboardOverviewPage = () => {
  const { user } = useAuthStore();
  const [verification, setVerification] = useState(null);
  const [company, setCompany] = useState(null);
  const [loadingVerification, setLoadingVerification] = useState(true);
  const [loadingCompany, setLoadingCompany] = useState(true);

  // Analytics API State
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

  // 1. Tải dữ liệu phân tích 7 ngày gần nhất từ application-service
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
    companyApi
      .getMyCompany()
      .then(setCompany)
      .catch(() => {})
      .finally(() => setLoadingCompany(false));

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

  // Map số lượng đơn ứng tuyển theo từng jobId từ analyticsData.jobPerformances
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

  const totalPublishedJobs = jobMetrics?.published ?? publishedJobs.length;
  const totalApplications =
    analyticsData?.kpis?.applications ?? (applicantMetrics?.total ?? applicationsList.length);
  const totalViews = analyticsData?.kpis?.views ?? (jobMetrics?.totalViews ?? 0);
  const pendingReviewCount = (applicantMetrics?.applied || 0) + (applicantMetrics?.reviewing || 0);

  const stats = [
    {
      title: "Tin đang mở tuyển",
      value: totalPublishedJobs.toString(),
      subtext: "Tin đang hiển thị công khai",
      icon: Briefcase,
      iconColor: "text-blue-600 bg-blue-50",
      topAccent: "border-t-blue-600",
      link: "/recruiter/jobs",
      loading: jobsLoading,
    },
    {
      title: "Hồ sơ đã tiếp nhận",
      value: totalApplications.toString(),
      subtext: analyticsData?.kpis?.applicationsGrowth
        ? `${analyticsData.kpis.applicationsGrowth} so với tuần trước`
        : "Tổng hồ sơ ứng tuyển",
      icon: Users,
      iconColor: "text-emerald-600 bg-emerald-50",
      topAccent: "border-t-emerald-600",
      link: "/recruiter/applications",
      loading: loadingAnalytics,
    },
    {
      title: "Lượt xem tin tuyển dụng",
      value: totalViews.toLocaleString("vi-VN"),
      subtext: analyticsData?.kpis?.viewsGrowth
        ? `${analyticsData.kpis.viewsGrowth} so với tuần trước`
        : "Lượt tiếp cận ứng viên",
      icon: Eye,
      iconColor: "text-amber-600 bg-amber-50",
      topAccent: "border-t-amber-500",
      link: "/recruiter/jobs",
      loading: loadingAnalytics,
    },
    {
      title: "Hồ sơ cần xử lý",
      value: pendingReviewCount.toString(),
      subtext: `${applicantMetrics.interview || 0} hồ sơ đang hẹn phỏng vấn`,
      icon: Clock,
      iconColor: "text-indigo-600 bg-indigo-50",
      topAccent: "border-t-indigo-600",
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

  const quickActions = [
    {
      title: "Đăng tin tuyển dụng mới",
      desc: "Khởi tạo tin tuyển dụng với đầy đủ mô tả, mức lương và kỹ năng",
      icon: FilePlus2,
      to: "/recruiter/jobs/create",
      iconBg: "bg-blue-600 text-white",
    },
    {
      title: "Quản lý hồ sơ ứng viên",
      desc: "Xem CV đính kèm, lọc trạng thái tuyển dụng và đặt lịch phỏng vấn",
      icon: Users,
      to: "/recruiter/applications",
      iconBg: "bg-emerald-600 text-white",
    },
    {
      title: "Cập nhật hồ sơ công ty",
      desc: "Chỉnh sửa thông tin giới thiệu, logo, ảnh bìa và phúc lợi",
      icon: Building2,
      to: "/recruiter/company",
      iconBg: "bg-indigo-600 text-white",
    },
    {
      title: "Xác thực doanh nghiệp",
      desc: isVerified
        ? "Doanh nghiệp đã được xác thực trên hệ thống"
        : "Tải giấy phép kinh doanh để hoàn tất xác thực doanh nghiệp",
      icon: ShieldCheck,
      to: "/recruiter/verification",
      iconBg: isVerified ? "bg-teal-600 text-white" : "bg-amber-600 text-white",
    },
  ];

  const recentApplicants = applicationsList.slice(0, 4);
  const recentPublishedJobs = publishedJobs.slice(0, 3);

  return (
    <div className="space-y-6 pb-12">
      {/* ── Welcome Banner ─────────────────────────────────────────────────── */}
      <div
        className="rounded-none p-6 sm:p-7 text-white"
        style={{
          background: "linear-gradient(135deg, #0f294a 0%, #163e72 55%, #1d4ed8 100%)",
        }}
      >
        <div className="max-w-2xl space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
            Bảng điều khiển Nhà tuyển dụng
          </p>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Xin chào, {user?.fullName || "Nhà tuyển dụng"}
          </h1>

          <p className="text-sm text-blue-100 leading-relaxed">
            Không gian quản lý tuyển dụng của{" "}
            {company?.companyName || user?.companyName ? (
              <strong className="text-white font-semibold">
                {company?.companyName || user?.companyName}
              </strong>
            ) : loadingCompany ? (
              <span className="inline-block align-middle h-4 w-36 bg-white/25 animate-pulse rounded-sm" />
            ) : (
              <Link to="/recruiter/company" className="text-amber-300 font-semibold hover:underline">
                Chưa cập nhật tên công ty (Cập nhật ngay)
              </Link>
            )}
            . Theo dõi tin đang tuyển, hồ sơ ứng viên và thông tin doanh nghiệp.
          </p>

          <div className="pt-2 flex flex-wrap gap-2.5">
            <Link
              to="/recruiter/jobs/create"
              className="btn btn-sm bg-white text-blue-800 hover:bg-blue-50 border-none font-semibold gap-2"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>Đăng tin tuyển dụng</span>
            </Link>
            <Link
              to="/recruiter/company"
              className="btn btn-sm text-white bg-white/15 hover:bg-white/25 border-none font-medium gap-2"
            >
              <Building2 className="w-4 h-4" />
              <span>Hồ sơ công ty</span>
            </Link>
            <Link
              to="/recruiter"
              className="btn btn-sm text-white bg-white/10 hover:bg-white/20 border-none font-medium gap-2"
            >
              <Home className="w-4 h-4" />
              <span>Về trang chủ</span>
            </Link>
          </div>
        </div>
      </div>

      {/* ── Verification Banner (nếu chưa xác thực) ────────────────────────── */}
      {!loadingVerification && !isVerified && (
        <div
          className={`p-4 rounded-none border-l-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
            isPending
              ? "bg-amber-50 border-amber-500 text-amber-900"
              : isRejected
              ? "bg-rose-50 border-rose-500 text-rose-900"
              : "bg-blue-50 border-blue-600 text-blue-900"
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-md bg-white shrink-0">
              {isPending ? (
                <Clock className="w-5 h-5 text-amber-600" />
              ) : isRejected ? (
                <ShieldCheck className="w-5 h-5 text-rose-600" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-blue-600" />
              )}
            </div>
            <div>
              <h4 className="font-semibold text-sm">
                {isPending
                  ? "Hồ sơ xác thực doanh nghiệp đang chờ Quản trị viên xét duyệt"
                  : isRejected
                  ? "Hồ sơ xác thực GPKD bị từ chối xét duyệt"
                  : "Hoàn tất xác thực doanh nghiệp để tăng uy tín tuyển dụng"}
              </h4>
              <p className="text-xs text-slate-600 mt-0.5">
                {isPending
                  ? "Thời gian xét duyệt thông thường trong 24 giờ làm việc."
                  : isRejected
                  ? "Vui lòng kiểm tra lý do và cập nhật lại bản scan Giấy phép kinh doanh hợp lệ."
                  : "Đăng tải Giấy phép kinh doanh giúp tin đăng của bạn tạo niềm tin với ứng viên."}
              </p>
            </div>
          </div>
          <Link
            to="/recruiter/verification"
            className="btn btn-sm bg-white hover:bg-slate-100 border-slate-300 text-slate-800 self-end sm:self-center gap-1.5 shrink-0"
          >
            <span>{isPending ? "Xem tiến độ" : isRejected ? "Khắc phục ngay" : "Xác thực ngay"}</span>
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      {/* ── Stat Metric Cards ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((item, idx) => {
          const Icon = item.icon;
          const cardRadius = idx % 2 === 0 ? "rounded-none" : "rounded-md";
          const iconRadius = idx % 2 === 0 ? "rounded-md" : "rounded-none";
          if (item.loading) {
            return (
              <div
                key={item.title}
                className={`bg-base-100 ${cardRadius} p-5 border border-base-300 animate-pulse space-y-3`}
              >
                <div className="flex justify-between items-center">
                  <div className="h-3 w-28 bg-slate-200 rounded-none" />
                  <div className={`w-9 h-9 bg-slate-200 ${iconRadius}`} />
                </div>
                <div className="h-8 w-20 bg-slate-200 rounded-none mt-2" />
                <div className="h-3 w-32 bg-slate-200 rounded-none" />
              </div>
            );
          }

          return (
            <div
              key={item.title}
              className={`bg-base-100 ${cardRadius} p-5 border border-base-300 border-t-4 ${item.topAccent} hover:shadow-sm transition-shadow relative cursor-pointer`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {item.title}
                </span>
                <div className={`p-2 ${iconRadius} ${item.iconColor}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <p className="text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                  {item.value}
                </p>
                <p className="text-xs text-slate-500 mt-1.5">{item.subtext}</p>
              </div>
              <Link to={item.link} className={`absolute inset-0 ${cardRadius}`} aria-label={item.title} />
            </div>
          );
        })}
      </div>

      {/* ── Analytics & Phễu chuyển đổi ────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Biểu đồ xu hướng nộp hồ sơ 7 ngày gần nhất */}
        <div className="lg:col-span-7 bg-base-100 rounded-none p-5 border border-base-300 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900">Xu hướng hồ sơ nộp trong tuần</h3>
                <p className="text-xs text-slate-500">Số lượng hồ sơ ứng tuyển nhận được mỗi ngày</p>
              </div>
            </div>
            {analyticsData?.kpis?.applicationsGrowth && (
              <span className="text-xs font-semibold text-emerald-700">
                {analyticsData.kpis.applicationsGrowth}
              </span>
            )}
          </div>

          {loadingAnalytics ? (
            <div className="pt-6 pb-2">
              <div className="h-44 flex items-end justify-between gap-2 sm:gap-4 px-2 animate-pulse">
                {[45, 65, 30, 85, 70, 40, 55].map((h, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-2">
                    <div className="w-full flex items-end justify-center h-32">
                      <div
                        style={{ height: `${h}%` }}
                        className="w-full max-w-[36px] bg-slate-200 rounded-t-md"
                      />
                    </div>
                    <div className="h-3 w-6 bg-slate-200 rounded" />
                    <div className="h-2 w-8 bg-slate-200 rounded" />
                  </div>
                ))}
              </div>
            </div>
          ) : analyticsError ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 mx-auto flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <p className="text-xs font-semibold text-slate-700">Không thể tải biểu đồ phân tích</p>
              <button
                type="button"
                onClick={fetchAnalytics}
                className="btn btn-xs btn-outline btn-primary gap-1.5 font-semibold"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Thử lại</span>
              </button>
            </div>
          ) : (
            <div className="pt-6 pb-2">
              <div className="h-44 flex items-end justify-between gap-2 sm:gap-4 px-2">
                {(analyticsData?.chart || []).map((item, idx) => {
                  const { day, date } = parseChartLabel(item.label);
                  const heightPercent =
                    maxWeeklyCount > 0 ? Math.round((item.apps / maxWeeklyCount) * 100) : 0;
                  return (
                    <div
                      key={idx}
                      className="flex-1 flex flex-col items-center gap-2 group relative"
                    >
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-8 px-2 py-0.5 rounded bg-slate-900 text-white text-[11px] font-medium whitespace-nowrap z-20 pointer-events-none">
                        {item.apps} hồ sơ ({item.views || 0} lượt xem)
                      </div>

                      <div className="w-full flex items-end justify-center h-32">
                        <div
                          style={{ height: `${Math.max(heightPercent, item.apps > 0 ? 8 : 3)}%` }}
                          className={`w-full max-w-[36px] rounded-t-md transition-all ${
                            item.apps > 0
                              ? "bg-gradient-to-t from-blue-700 to-sky-400 group-hover:from-blue-600 group-hover:to-sky-300"
                              : "bg-slate-200"
                          }`}
                        />
                      </div>
                      <div className="text-center">
                        <span className="block text-xs font-semibold text-slate-800">
                          {day || `N${idx + 1}`}
                        </span>
                        <span className="block text-[10px] text-slate-400">
                          {date || ""}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Phễu chuyển đổi tuyển dụng */}
        <div className="lg:col-span-5 bg-base-100 rounded-md p-5 border border-base-300 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900">Phễu chuyển đổi tuyển dụng</h3>
              <p className="text-xs text-slate-500">Tỷ lệ ứng viên qua từng bước tuyển dụng</p>
            </div>
          </div>

          {loadingAnalytics ? (
            <div className="space-y-4 pt-2 animate-pulse">
              {[100, 75, 50, 30, 15].map((w, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <div className="h-3 w-36 bg-slate-200 rounded" />
                    <div className="h-3 w-12 bg-slate-200 rounded" />
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div style={{ width: `${w}%` }} className="h-full bg-slate-200 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : analyticsError ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 mx-auto flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <p className="text-xs font-semibold text-slate-700">Chưa tải được dữ liệu phễu</p>
              <button
                type="button"
                onClick={fetchAnalytics}
                className="btn btn-xs btn-outline btn-primary gap-1.5 font-semibold"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Thử lại</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3 pt-2">
              {funnelStages.map((stage) => (
                <div key={stage.stage || stage.id} className="space-y-1">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-medium text-slate-700 truncate max-w-[190px]">
                      {stage.label || stage.name}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-bold text-slate-900">{stage.count}</span>
                      <span className="text-[11px] text-slate-400 font-mono">
                        ({stage.pct}%)
                      </span>
                    </div>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${stage.pct}%` }}
                      className={`h-full rounded-full transition-all duration-500 ${stage.color || "bg-primary"}`}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Tỷ lệ tuyển dụng thành công:</span>
            <span className="font-bold text-emerald-600">{hiredSuccessPct}%</span>
          </div>
        </div>
      </div>

      {/* ── Hồ sơ mới nộp & Tin tuyển dụng đang mở ─────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Danh sách hồ sơ mới nhất */}
        <div className="lg:col-span-7 bg-base-100 rounded-md p-5 border border-base-300 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900">Hồ sơ mới nộp cần xem</h3>
                <p className="text-xs text-slate-500">Các ứng viên mới nộp gần đây nhất</p>
              </div>
            </div>
            <Link
              to="/recruiter/applications"
              className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
            >
              <span>Xem tất cả ({applicationsList.length})</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {appsLoading ? (
            <div className="space-y-3 animate-pulse">
              {[1, 2, 3].map((i) => (
                <div key={i} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="h-3.5 w-32 bg-slate-200 rounded" />
                    <div className="h-2.5 w-44 bg-slate-200 rounded" />
                  </div>
                  <div className="h-6 w-16 bg-slate-200 rounded" />
                </div>
              ))}
            </div>
          ) : recentApplicants.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <Users className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs font-semibold text-slate-500">Chưa có hồ sơ ứng tuyển mới nào</p>
              <p className="text-[11px] text-slate-400">
                Hồ sơ ứng viên nộp vào các vị trí tuyển dụng sẽ hiển thị tại đây
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentApplicants.map((app) => {
                const statusKey = app.applicationStatus || app.status || "APPLIED";
                const statusMeta = APPLICANT_STATUS_META[statusKey] || APPLICANT_STATUS_META.APPLIED;

                return (
                  <div
                    key={app.id || app.applicationId}
                    className="py-3 flex items-center justify-between gap-3 group"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate group-hover:text-primary transition-colors">
                        {app.candidateName}
                      </p>
                      <p className="text-xs text-slate-500 truncate mt-0.5">{app.jobTitle}</p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                        <span className={`w-2 h-2 rounded-full ${statusMeta.dotClass}`} />
                        <span>{statusMeta.label}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => openDrawer(app)}
                        className="btn btn-xs btn-outline btn-primary font-semibold"
                      >
                        Xem CV
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Tin tuyển dụng đang mở (chỉ PUBLISHED, không tính bản nháp) */}
        <div className="lg:col-span-5 bg-base-100 rounded-none p-5 border border-base-300 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
                <Briefcase className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900">Tin tuyển dụng đang mở</h3>
                <p className="text-xs text-slate-500">Tiến độ nhận hồ sơ theo từng tin</p>
              </div>
            </div>
            <Link
              to="/recruiter/jobs"
              className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
            >
              <span>Quản lý ({publishedJobs.length})</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {jobsLoading ? (
            <div className="space-y-3 animate-pulse">
              {[1, 2, 3].map((i) => (
                <div key={i} className="py-3 space-y-2 border-b border-slate-100 last:border-b-0">
                  <div className="h-3.5 w-40 bg-slate-200 rounded" />
                  <div className="h-2.5 w-24 bg-slate-200 rounded" />
                </div>
              ))}
            </div>
          ) : recentPublishedJobs.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <Briefcase className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs font-semibold text-slate-500">Chưa có tin tuyển dụng nào đang mở</p>
              <Link to="/recruiter/jobs/create" className="btn btn-xs btn-primary text-white font-semibold">
                Đăng tin tuyển dụng ngay
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentPublishedJobs.map((job) => {
                const jobId = job.id || job.jobId;
                const appsCount = appsByJobMap[jobId] ?? (job.applicationsCount || 0);
                const viewsCount = job.viewCount || 0;

                return (
                  <div
                    key={jobId}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <h4 className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                        {job.title}
                      </h4>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-1">
                        <span>{viewsCount.toLocaleString("vi-VN")} lượt xem</span>
                        <span>•</span>
                        <span className="font-semibold text-primary">
                          {appsCount} hồ sơ
                        </span>
                      </div>
                    </div>

                    <Link
                      to={`/recruiter/applications?jobId=${jobId}`}
                      className="btn btn-xs btn-ghost text-primary hover:bg-primary/10 gap-1 shrink-0"
                    >
                      <span>Xem hồ sơ</span>
                      <ChevronRight className="w-3 h-3" />
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── Lối tắt chức năng nhanh ────────────────────────────────────────── */}
      <div>
        <h3 className="text-sm font-bold text-slate-900 mb-3 uppercase tracking-wide">
          Lối tắt chức năng nhanh
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {quickActions.map((action, idx) => {
            const Icon = action.icon;
            return (
              <div
                key={action.title}
                className={`bg-base-100 ${
                  idx % 2 === 0 ? "rounded-none" : "rounded-md"
                } p-4 border border-base-300 hover:border-primary/50 transition-colors flex items-center gap-4 relative`}
              >
                <div className={`p-2.5 ${idx % 2 === 0 ? "rounded-md" : "rounded-none"} shrink-0 ${action.iconBg}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 space-y-0.5">
                  <h4 className="font-semibold text-sm text-slate-900">
                    {action.title}
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">{action.desc}</p>
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-400 shrink-0" />
                <Link to={action.to} className="absolute inset-0" aria-label={action.title} />
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Candidate Drawer (Xem CV trực tiếp từ Dashboard) ────────────────── */}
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
