import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  FilePlus2,
  Briefcase,
  Users,
  Building2,
  ShieldCheck,
  Clock,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  AlertTriangle,
  RefreshCw,
  Home,
} from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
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
  INTERVIEW: "bg-[#D98218]",
  HIRED: "bg-[#1E7B44]",
};

export const RecruiterDashboardOverviewPage = () => {
  const { user } = useAuthStore();
  const [verification, setVerification] = useState(null);
  const [company, setCompany] = useState(null);
  const [loadingVerification, setLoadingVerification] = useState(true);
  const [loadingCompany, setLoadingCompany] = useState(true);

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
      accent: "text-[#D98218]",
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
      desc: "Tạo tin tuyển dụng với mô tả công việc, mức lương và kỹ năng chuẩn hóa",
      icon: FilePlus2,
      to: "/recruiter/jobs/create",
    },
    {
      title: "Quản lý hồ sơ ứng viên (ATS)",
      desc: "Xem CV, lọc trạng thái tuyển dụng và cập nhật kết quả phỏng vấn",
      icon: Users,
      to: "/recruiter/applications",
    },
    {
      title: "Cập nhật hồ sơ công ty",
      desc: "Chỉnh sửa logo, ảnh bìa, thông tin doanh nghiệp và phúc lợi",
      icon: Building2,
      to: "/recruiter/company",
    },
    {
      title: "Xác thực công ty",
      desc: isVerified
        ? "Doanh nghiệp đã hoàn tất xác thực pháp lý"
        : "Tải giấy phép kinh doanh để kích hoạt đầy đủ quyền tuyển dụng",
      icon: ShieldCheck,
      to: "/recruiter/verification",
    },
  ];

  const recentApplicants = (applications || []).slice(0, 4);
  const recentJobs = publishedJobs.slice(0, 3);

  return (
    <div className="space-y-6 pb-10">
      {/* Welcome Header Band */}
      <div
        className="rounded-[4px] p-6 sm:p-7 text-white border border-[#003B4C]"
        style={{
          backgroundImage: "linear-gradient(270deg, #006D87 0%, #002F3D 74%)",
        }}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-[12px] font-semibold uppercase tracking-wider text-[#9FC5D1]">
              Cổng quản trị Nhà tuyển dụng
            </p>
            <h1 className="text-[22px] sm:text-[26px] leading-[1.25] font-bold tracking-tight text-white">
              Xin chào, {user?.fullName || "Nhà tuyển dụng"}
            </h1>
            <p className="text-[14px] text-[#CBE0E7] leading-relaxed">
              Trung tâm tuyển dụng của{" "}
              {company?.companyName || user?.companyName ? (
                <strong className="text-white font-semibold">
                  {company?.companyName || user?.companyName}
                </strong>
              ) : loadingCompany ? (
                <span className="inline-block align-middle h-4 w-36 bg-white/20 animate-pulse rounded-[4px]" />
              ) : (
                <Link to="/recruiter/company" className="text-[#F6B458] font-semibold hover:underline">
                  Chưa cập nhật tên công ty (Cập nhật ngay)
                </Link>
              )}
              . Theo dõi tin tuyển dụng, hồ sơ ứng viên và hiệu suất tiếp nhận theo thời gian thực.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/recruiter/jobs/create"
              className="h-10 px-4 rounded-[4px] bg-[#D98218] hover:bg-[#BF6F0E] text-white text-[13px] font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>Đăng tin tuyển dụng</span>
            </Link>
            <Link
              to="/recruiter/company"
              className="h-10 px-4 rounded-[4px] border border-white/25 bg-white/10 hover:bg-white/20 text-white text-[13px] font-medium inline-flex items-center gap-2 transition-colors"
            >
              <Building2 className="w-4 h-4" />
              <span>Hồ sơ công ty</span>
            </Link>
            <Link
              to="/recruiter"
              className="h-10 px-3.5 rounded-[4px] border border-white/20 hover:bg-white/10 text-[#CBE0E7] hover:text-white text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors"
            >
              <Home className="w-4 h-4" />
              <span>Trang chủ</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Verification Callout (editorial left-accent bar, no pastel wash) */}
      {!loadingVerification && !isVerified && (
        <div
          className={`p-4 rounded-[4px] bg-[#F7FAFB] border border-[#E5E9F0] border-l-[3px] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
            isPending
              ? "border-l-[#D98218]"
              : isRejected
              ? "border-l-[#C83E2B]"
              : "border-l-[#005F78]"
          }`}
        >
          <div className="flex items-start gap-3">
            {isPending ? (
              <Clock className="w-5 h-5 text-[#D98218] shrink-0 mt-0.5" />
            ) : isRejected ? (
              <ShieldCheck className="w-5 h-5 text-[#C83E2B] shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-[#005F78] shrink-0 mt-0.5" />
            )}
            <div>
              <h4 className="font-semibold text-[14px] text-[#152329]">
                {isPending
                  ? "Hồ sơ xác thực doanh nghiệp đang chờ Quản trị viên xét duyệt"
                  : isRejected
                  ? "Hồ sơ xác thực GPKD bị từ chối xét duyệt"
                  : "Hoàn tất xác thực doanh nghiệp để mở đầy đủ quyền đăng tin"}
              </h4>
              <p className="text-[13px] text-[#465860] mt-0.5">
                {isPending
                  ? "Thời gian xét duyệt thông thường trong 24 giờ làm việc."
                  : isRejected
                  ? "Vui lòng xem lý do và cập nhật lại bản scan Giấy phép kinh doanh hợp lệ."
                  : "Đăng tải Giấy phép kinh doanh giúp tin đăng của bạn tiếp cận nhiều ứng viên hơn."}
              </p>
            </div>
          </div>
          <Link
            to="/recruiter/verification"
            className="h-9 px-3.5 rounded-[4px] border border-[#005F78] bg-white text-[#005F78] hover:bg-[#005F78] hover:text-white text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0 self-end sm:self-center"
          >
            <span>{isPending ? "Xem tiến độ" : isRejected ? "Khắc phục ngay" : "Xác thực ngay"}</span>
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
              <div className="animate-pulse space-y-2.5">
                <div className="h-3.5 w-24 bg-slate-200 rounded-[4px]" />
                <div className="h-7 w-16 bg-slate-200 rounded-[4px]" />
                <div className="h-3 w-28 bg-slate-100 rounded-[4px]" />
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-medium text-[#6A7C85]">
                    {item.title}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#94A3B8] group-hover:text-[#005F78] transition-colors shrink-0" />
                </div>
                <div className="mt-1.5 flex items-baseline gap-2 flex-wrap">
                  <span className={`text-[28px] leading-[34px] font-bold tabular-nums tracking-tight ${item.accent}`}>
                    {item.value}
                  </span>
                  <span className="text-[12px] text-[#6A7C85] truncate">{item.sub}</span>
                </div>
              </>
            )}
          </Link>
        ))}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Biểu đồ xu hướng hồ sơ 7 ngày (7 cols) */}
        <SectionCard
          title="Xu hướng hồ sơ nộp trong tuần"
          subtitle="Số lượng hồ sơ ứng tuyển nhận được mỗi ngày"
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
              <div className="h-44 flex items-end justify-between gap-3 px-2 animate-pulse">
                {[45, 65, 30, 85, 70, 40, 55].map((h, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-2">
                    <div className="w-full flex items-end justify-center h-32">
                      <div style={{ height: `${h}%` }} className="w-full max-w-[36px] bg-slate-200 rounded-t-[4px]" />
                    </div>
                    <div className="h-3 w-6 bg-slate-200 rounded-[4px]" />
                  </div>
                ))}
              </div>
            </div>
          ) : analyticsError ? (
            <div className="py-10 text-center space-y-3">
              <AlertTriangle className="w-6 h-6 text-[#D98218] mx-auto" />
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
                              ? "bg-[#005F78] group-hover:bg-[#D98218]"
                              : "bg-[#E5E9F0]"
                          }`}
                        />
                      </div>
                      <div className="text-center">
                        <span className="block text-[12px] font-semibold text-[#152329]">
                          {day || `N${idx + 1}`}
                        </span>
                        <span className="block text-[11px] text-[#6A7C85] tabular-nums">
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
          subtitle="Tỷ lệ ứng viên qua từng bước"
          size="sm"
          className="lg:col-span-5"
          bodyClassName="p-5 flex flex-col justify-between gap-4"
        >
          {loadingAnalytics ? (
            <div className="space-y-4 animate-pulse">
              {[100, 75, 50, 30, 15].map((w, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="flex justify-between">
                    <div className="h-3 w-36 bg-slate-200 rounded-[4px]" />
                    <div className="h-3 w-12 bg-slate-200 rounded-[4px]" />
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-[4px] overflow-hidden">
                    <div style={{ width: `${w}%` }} className="h-full bg-slate-200" />
                  </div>
                </div>
              ))}
            </div>
          ) : analyticsError ? (
            <div className="py-10 text-center space-y-3">
              <AlertTriangle className="w-6 h-6 text-[#D98218] mx-auto" />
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
                      <span className="text-[12px] text-[#6A7C85]">({stage.pct}%)</span>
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

          <div className="pt-3 border-t border-[#E5E9F0] flex items-center justify-between text-[13px] text-[#6A7C85]">
            <span>Tỷ lệ trúng tuyển:</span>
            <span className="font-bold text-[#1E7B44] tabular-nums">{hiredSuccessPct}%</span>
          </div>
        </SectionCard>
      </div>

      {/* Recent Applicants & Active Jobs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Danh sách hồ sơ mới nhất (7 cols) */}
        <SectionCard
          title="Hồ sơ mới nộp cần xem"
          subtitle="Các ứng viên mới nộp gần đây nhất"
          size="sm"
          className="lg:col-span-7"
          rightAction={
            <Link
              to="/recruiter/applications"
              className="text-[13px] font-semibold text-[#005F78] hover:text-[#D98218] inline-flex items-center gap-1 transition-colors"
            >
              <span>Xem tất cả ({applications.length})</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          }
          bodyClassName="p-5"
        >
          {appsLoading ? (
            <div className="space-y-3 animate-pulse">
              {[1, 2, 3].map((i) => (
                <div key={i} className="py-2 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-slate-200" />
                    <div className="space-y-1.5">
                      <div className="h-3.5 w-32 bg-slate-200 rounded-[4px]" />
                      <div className="h-3 w-40 bg-slate-100 rounded-[4px]" />
                    </div>
                  </div>
                  <div className="h-7 w-16 bg-slate-200 rounded-[4px]" />
                </div>
              ))}
            </div>
          ) : recentApplicants.length === 0 ? (
            <div className="py-8 text-center space-y-1.5">
              <Users className="w-7 h-7 text-[#94A3B8] mx-auto" />
              <p className="text-[14px] font-semibold text-[#152329]">Chưa có hồ sơ ứng tuyển mới</p>
              <p className="text-[13px] text-[#6A7C85]">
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
                      <p className="text-[12px] text-[#6A7C85] truncate">{app.jobTitle}</p>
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
          title="Tin tuyển dụng đang mở"
          subtitle="Tiến độ nhận hồ sơ theo từng tin"
          size="sm"
          className="lg:col-span-5"
          rightAction={
            <Link
              to="/recruiter/jobs"
              className="text-[13px] font-semibold text-[#005F78] hover:text-[#D98218] inline-flex items-center gap-1 transition-colors"
            >
              <span>Quản lý ({publishedJobs.length})</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          }
          bodyClassName="p-5"
        >
          {jobsLoading ? (
            <div className="space-y-3 animate-pulse">
              {[1, 2, 3].map((i) => (
                <div key={i} className="p-3.5 rounded-[4px] border border-[#E5E9F0] space-y-2">
                  <div className="h-3.5 w-40 bg-slate-200 rounded-[4px]" />
                  <div className="h-3 w-24 bg-slate-100 rounded-[4px]" />
                </div>
              ))}
            </div>
          ) : recentJobs.length === 0 ? (
            <div className="py-8 text-center space-y-2.5">
              <Briefcase className="w-7 h-7 text-[#94A3B8] mx-auto" />
              <p className="text-[14px] font-semibold text-[#152329]">Chưa có tin tuyển dụng đang mở</p>
              <Link
                to="/recruiter/jobs/create"
                className="h-9 px-4 rounded-[4px] bg-[#D98218] hover:bg-[#BF6F0E] text-white text-[13px] font-semibold inline-flex items-center transition-colors"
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
                      <div className="flex items-center gap-2 text-[12px] text-[#6A7C85] mt-1 tabular-nums">
                        <span>{viewsCount.toLocaleString("vi-VN")} lượt xem</span>
                        <span className="text-[#D5E2E7]">·</span>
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

      {/* Quick Actions */}
      <SectionCard title="Lối tắt chức năng" size="sm" bodyClassName="p-0">
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 divide-[#E5E9F0]">
          {quickActions.map((action, idx) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.title}
                to={action.to}
                className={`p-5 hover:bg-[#FAFBFD] transition-colors flex items-start gap-3.5 group ${
                  idx % 2 === 1 ? "md:border-l md:border-[#E5E9F0]" : ""
                } ${idx >= 2 ? "md:border-t md:border-[#E5E9F0]" : ""}`}
              >
                <Icon className="w-5 h-5 text-[#005F78] shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-[14px] text-[#152329] group-hover:text-[#005F78] transition-colors">
                    {action.title}
                  </h4>
                  <p className="text-[13px] text-[#6A7C85] leading-relaxed mt-0.5">{action.desc}</p>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#005F78] shrink-0 mt-0.5 transition-colors" />
              </Link>
            );
          })}
        </div>
      </SectionCard>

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
