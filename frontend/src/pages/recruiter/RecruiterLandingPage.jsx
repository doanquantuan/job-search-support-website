import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Building2,
  ShieldCheck,
  Briefcase,
  Kanban,
  ArrowRight,
  ArrowDown,
  Bell,
  FileCheck2,
  LayoutDashboard,
  PlusCircle,
  CheckCircle2,
  MapPin,
  Clock,
  Users,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import { RecruiterHeader } from "@/features/recruiter/components/RecruiterHeader";
import { RecruiterFooter } from "@/features/recruiter/components/RecruiterFooter";
import { useAuthStore } from "@/store/useAuthStore";
import { jobApi } from "@/features/job/services/jobApi";
import { companyApi } from "@/features/company/services/companyApi";
import { applicationApi } from "@/features/job/services/applicationApi";

const CORE_CAPABILITIES = [
  {
    icon: ShieldCheck,
    tag: "KYC Doanh nghiệp",
    title: "Xác thực hồ sơ doanh nghiệp",
    desc: "Cập nhật thông tin công ty, tải lên giấy phép kinh doanh và theo dõi trạng thái xét duyệt từ quản trị viên để tăng độ tin cậy với ứng viên.",
    actionLabel: "Thiết lập hồ sơ công ty",
    actionTo: "/recruiter/company",
    accentBorder: "border-t-blue-600",
    hoverRing: "hover:border-blue-300 hover:shadow-blue-100/70",
    iconBox: "bg-blue-50 text-blue-600 ring-1 ring-blue-200/80",
    tagClass: "bg-blue-50 text-blue-700 border-blue-200",
    linkClass: "text-blue-600 hover:text-blue-700",
  },
  {
    icon: Briefcase,
    tag: "Quản lý tin đăng",
    title: "Đăng tin & Quản lý vị trí",
    desc: "Khởi tạo tin tuyển dụng theo chuẩn mẫu, thiết lập mức lương, kỹ năng, hình thức làm việc và đóng/mở vị trí ngay khi đủ số lượng.",
    actionLabel: "Tạo tin tuyển dụng",
    actionTo: "/recruiter/jobs/create",
    accentBorder: "border-t-emerald-600",
    hoverRing: "hover:border-emerald-300 hover:shadow-emerald-100/70",
    iconBox: "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/80",
    tagClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    linkClass: "text-emerald-600 hover:text-emerald-700",
  },
  {
    icon: Kanban,
    tag: "ATS & Thông báo",
    title: "Sàng lọc hồ sơ & Đặt lịch",
    desc: "Xem nhanh CV đính kèm, lọc theo từng giai đoạn (Mới nộp, Đang xét, Phỏng vấn, Trúng tuyển) và gửi thông báo cập nhật tức thì cho ứng viên.",
    actionLabel: "Mở quản lý ứng viên",
    actionTo: "/recruiter/applications",
    accentBorder: "border-t-amber-500",
    hoverRing: "hover:border-amber-300 hover:shadow-amber-100/70",
    iconBox: "bg-amber-50 text-amber-600 ring-1 ring-amber-200/80",
    tagClass: "bg-amber-50 text-amber-700 border-amber-200",
    linkClass: "text-amber-600 hover:text-amber-700",
  },
];

const ONBOARDING_STEPS = [
  {
    step: "01",
    title: "Đăng ký tài khoản",
    desc: "Tạo tài khoản nhà tuyển dụng bằng email doanh nghiệp chỉ trong vài phút.",
    badgeClass: "bg-blue-600 text-white shadow-sm shadow-blue-600/30",
    cardAccent: "border-blue-200/80 hover:border-blue-400",
    stepLine: "bg-blue-600",
  },
  {
    step: "02",
    title: "Xác thực công ty",
    desc: "Hoàn thiện hồ sơ giới thiệu và giấy phép kinh doanh để nhận huy hiệu xác thực.",
    badgeClass: "bg-indigo-600 text-white shadow-sm shadow-indigo-600/30",
    cardAccent: "border-indigo-200/80 hover:border-indigo-400",
    stepLine: "bg-indigo-600",
  },
  {
    step: "03",
    title: "Đăng tin tuyển dụng",
    desc: "Công bố vị trí kèm mức lương, mô tả yêu cầu và phúc lợi rõ ràng.",
    badgeClass: "bg-emerald-600 text-white shadow-sm shadow-emerald-600/30",
    cardAccent: "border-emerald-200/80 hover:border-emerald-400",
    stepLine: "bg-emerald-600",
  },
  {
    step: "04",
    title: "Tiếp nhận & Sàng lọc",
    desc: "Theo dõi hồ sơ ứng tuyển theo trạng thái bảng/Kanban và mời phỏng vấn.",
    badgeClass: "bg-amber-500 text-white shadow-sm shadow-amber-500/30",
    cardAccent: "border-amber-200/80 hover:border-amber-400",
    stepLine: "bg-amber-500",
  },
];

const STATUS_META = {
  APPLIED: { label: "Mới nộp", cls: "bg-sky-50 text-sky-700 border-sky-200" },
  VIEWED: { label: "Đã xem", cls: "bg-slate-100 text-slate-700 border-slate-200" },
  REVIEWING: { label: "Đang xét", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  INTERVIEW: { label: "Phỏng vấn", cls: "bg-violet-50 text-violet-700 border-violet-200" },
  HIRED: { label: "Trúng tuyển", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  REJECTED: { label: "Từ chối", cls: "bg-rose-50 text-rose-700 border-rose-200" },
};

export function RecruiterLandingPage() {
  const { user, logout } = useAuthStore();
  const location = useLocation();
  const isRecruiterLoggedIn = Boolean(user && user.role === "RECRUITER");

  const [liveData, setLiveData] = useState({
    loading: true,
    jobsTotal: 0,
    companiesTotal: 0,
    appsTotal: 0,
    recentJobs: [],
    recentApps: [],
  });

  // Tự động đăng xuất nếu tài khoản ứng viên truy cập cổng nhà tuyển dụng
  useEffect(() => {
    if (user && user.role === "JOB_SEEKER") {
      logout();
    }
  }, [user, logout]);

  // Hỗ trợ cuộn tới section theo hash URL (#solutions, #process, #contact)
  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.replace("#", "");
      const el = document.getElementById(targetId);
      if (el) {
        setTimeout(() => {
          el.scrollIntoView({ behavior: "smooth" });
        }, 100);
      }
    }
  }, [location.hash]);

  // Lấy dữ liệu thật từ Backend API (không dùng dữ liệu mock)
  useEffect(() => {
    let active = true;

    const loadLiveData = async () => {
      setLiveData((prev) => ({ ...prev, loading: true }));

      try {
        if (isRecruiterLoggedIn) {
          const [appsRes, myJobsRes] = await Promise.allSettled([
            applicationApi.getJobApplications("all", { limit: 3 }),
            jobApi.getMyJobs({ status: "PUBLISHED", limit: 100 }),
          ]);

          if (!active) return;

          const appsPayload = appsRes.status === "fulfilled" ? appsRes.value : null;
          const rawApps = Array.isArray(appsPayload)
            ? appsPayload
            : appsPayload?.data || [];

          const normalizedApps = rawApps.slice(0, 3).map((a, idx) => {
            const c = a.candidate || a.applicant || a.user || {};
            const j = a.job || {};
            const status = a.applicationStatus || a.status || "APPLIED";
            return {
              id: a.id || a.applicationId || `app-${idx}`,
              candidateName: a.candidateName || c.fullName || c.name || "Ứng viên",
              jobTitle: a.jobTitle || j.title || "Vị trí tuyển dụng",
              cvTitle: a.cvTitle || a.cv?.title || "Hồ sơ CV",
              status,
            };
          });

          const myJobsPayload = myJobsRes.status === "fulfilled" ? myJobsRes.value : null;
          const rawMyJobs = Array.isArray(myJobsPayload)
            ? myJobsPayload
            : myJobsPayload?.data || [];
          const myJobsList = rawMyJobs.filter(
            (j) => !j.status || j.status === "PUBLISHED"
          );
          const myJobsTotal =
            myJobsPayload?.pagination?.total ?? myJobsList.length ?? 0;

          const appsTotal =
            appsPayload?.pagination?.total ?? rawApps.length ?? 0;

          setLiveData({
            loading: false,
            jobsTotal: myJobsTotal,
            companiesTotal: 0,
            appsTotal,
            recentJobs: myJobsList.slice(0, 3),
            recentApps: normalizedApps,
          });
        } else {
          const [jobsRes, companiesRes] = await Promise.allSettled([
            jobApi.getJobs({ page: 1, limit: 3, sortBy: "newest" }),
            companyApi.getCompanies({ page: 1, limit: 3 }),
          ]);

          if (!active) return;

          const jobsPayload = jobsRes.status === "fulfilled" ? jobsRes.value : null;
          const companiesPayload =
            companiesRes.status === "fulfilled" ? companiesRes.value : null;

          const recentJobs = jobsPayload?.data || [];
          const jobsTotal = jobsPayload?.pagination?.total ?? recentJobs.length ?? 0;
          const companiesTotal =
            companiesPayload?.pagination?.total ?? companiesPayload?.data?.length ?? 0;

          setLiveData({
            loading: false,
            jobsTotal,
            companiesTotal,
            appsTotal: 0,
            recentJobs,
            recentApps: [],
          });
        }
      } catch {
        if (active) {
          setLiveData((prev) => ({ ...prev, loading: false }));
        }
      }
    };

    loadLiveData();
    return () => {
      active = false;
    };
  }, [isRecruiterLoggedIn]);

  return (
    <div className="min-h-screen flex flex-col bg-base-100 text-base-content">
      <RecruiterHeader />

      {/* ── 1. HERO SECTION (Rich Navy-to-Blue Gradient + Live Data Panel) ── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 text-white border-b border-blue-900/50">
        {/* Ambient glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-blue-500/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-0 w-[440px] h-[440px] rounded-full bg-cyan-400/15 blur-3xl"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy & CTAs */}
            <div className="lg:col-span-6 space-y-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                Cổng Tuyển Dụng Doanh Nghiệp Jobloria
              </p>

              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-white leading-snug">
                <span className="block">Quản lý tuyển dụng tập trung,</span>
                <span className="block mt-2.5 pb-1 text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-blue-300">
                  kết nối đúng nhân tài
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                Đăng tin tuyển dụng nhanh chóng, xác thực uy tín doanh nghiệp và theo dõi
                toàn bộ tiến trình ứng viên trên một bảng điều khiển thống nhất.
              </p>

              {/* CTA Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {isRecruiterLoggedIn ? (
                  <>
                    <Link
                      to="/recruiter/jobs/create"
                      className="btn bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white border-0 shadow-lg shadow-blue-600/30 gap-2 px-6"
                    >
                      <PlusCircle className="w-4 h-4" />
                      Đăng tin tuyển dụng
                    </Link>
                    <Link
                      to="/recruiter/dashboard"
                      className="btn bg-white/10 hover:bg-white/20 text-white border border-white/25 backdrop-blur-sm gap-2 px-5"
                    >
                      <LayoutDashboard className="w-4 h-4" />
                      Bảng điều khiển
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      to="/recruiter/register"
                      className="btn bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white border-0 shadow-lg shadow-blue-600/30 gap-2 px-6"
                    >
                      Đăng ký nhà tuyển dụng
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <Link
                      to="/recruiter/login"
                      className="btn bg-white/10 hover:bg-white/20 text-white border border-white/25 backdrop-blur-sm px-5"
                    >
                      Đăng nhập
                    </Link>
                  </>
                )}
              </div>

              {/* Real Platform / Workspace Summary Strip */}
              <div className="pt-4 border-t border-white/15 flex flex-wrap items-center gap-6 text-xs sm:text-sm text-slate-300">
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  Miễn phí đăng tin tiêu chuẩn
                </span>
                <span className="inline-flex items-center gap-2">
                  <Bell className="w-4 h-4 text-amber-300 shrink-0" />
                  Cập nhật hồ sơ tức thì
                </span>
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-cyan-300 shrink-0" />
                  Hồ sơ doanh nghiệp xác thực
                </span>
              </div>
            </div>

            {/* Right Live Workspace / Marketplace Snapshot Card (100% Real API Data) */}
            <div className="lg:col-span-6">
              <div className="rounded-lg bg-white text-slate-900 shadow-2xl shadow-slate-950/40 overflow-hidden">
                {/* Colorful Panel Header */}
                <div className="px-5 py-4 bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 text-white flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-md bg-white/15 flex items-center justify-center shrink-0">
                      {isRecruiterLoggedIn ? (
                        <Users className="w-4 h-4 text-white" />
                      ) : (
                        <Briefcase className="w-4 h-4 text-white" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">
                        {isRecruiterLoggedIn
                          ? "Hồ sơ ứng tuyển gần đây"
                          : "Tin tuyển dụng mới trên hệ thống"}
                      </p>
                      <p className="text-[11px] text-blue-100">
                        {isRecruiterLoggedIn
                          ? "Dữ liệu trực tiếp từ doanh nghiệp của bạn"
                          : "Dữ liệu trực tiếp từ sàn tuyển dụng Jobloria"}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-200 shrink-0">
                    <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
                    Trực tuyến
                  </span>
                </div>

                {/* Live KPI Row */}
                <div className="grid grid-cols-2 divide-x divide-slate-200 bg-slate-50 border-b border-slate-200">
                  {isRecruiterLoggedIn ? (
                    <>
                      <div className="px-5 py-3.5">
                        <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                          Tin đang mở tuyển
                        </p>
                        <p className="text-xl font-bold text-blue-700 tabular-nums mt-0.5">
                          {liveData.loading ? "—" : liveData.jobsTotal}
                        </p>
                      </div>
                      <div className="px-5 py-3.5">
                        <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                          Hồ sơ đã tiếp nhận
                        </p>
                        <p className="text-xl font-bold text-emerald-600 tabular-nums mt-0.5">
                          {liveData.loading ? "—" : liveData.appsTotal}
                        </p>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="px-5 py-3.5">
                        <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                          Việc làm đang tuyển
                        </p>
                        <p className="text-xl font-bold text-blue-700 tabular-nums mt-0.5">
                          {liveData.loading ? "—" : liveData.jobsTotal}
                        </p>
                      </div>
                      <div className="px-5 py-3.5">
                        <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                          Doanh nghiệp tham gia
                        </p>
                        <p className="text-xl font-bold text-indigo-700 tabular-nums mt-0.5">
                          {liveData.loading ? "—" : liveData.companiesTotal}
                        </p>
                      </div>
                    </>
                  )}
                </div>

                {/* Live Rows */}
                <div className="divide-y divide-slate-100">
                  {liveData.loading ? (
                    <div className="p-5 space-y-3">
                      {[1, 2, 3].map((item) => (
                        <div
                          key={item}
                          className="h-12 rounded-lg bg-slate-100 animate-pulse"
                        />
                      ))}
                    </div>
                  ) : isRecruiterLoggedIn ? (
                    liveData.recentApps.length > 0 ? (
                      liveData.recentApps.map((app) => {
                        const meta =
                          STATUS_META[app.status] || STATUS_META.APPLIED;
                        return (
                          <div
                            key={app.id}
                            className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-blue-50/40 transition-colors"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-900 truncate">
                                {app.candidateName}
                              </p>
                              <p className="text-xs text-slate-500 truncate mt-0.5">
                                {app.jobTitle} · {app.cvTitle}
                              </p>
                            </div>
                            <span className="text-xs font-semibold text-blue-700 shrink-0">
                              {meta.label}
                            </span>
                          </div>
                        );
                      })
                    ) : (
                      <div className="px-5 py-8 text-center">
                        <p className="text-sm font-medium text-slate-700">
                          Chưa có hồ sơ ứng tuyển mới
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          Đăng tin tuyển dụng để bắt đầu tiếp nhận hồ sơ từ ứng viên.
                        </p>
                        <Link
                          to="/recruiter/jobs/create"
                          className="btn btn-sm bg-blue-600 hover:bg-blue-700 text-white border-0 mt-3 gap-1.5"
                        >
                          <PlusCircle className="w-3.5 h-3.5" />
                          Tạo tin đầu tiên
                        </Link>
                      </div>
                    )
                  ) : liveData.recentJobs.length > 0 ? (
                    liveData.recentJobs.map((job) => (
                      <Link
                        key={job.id}
                        to={`/jobs/${job.id}`}
                        className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-blue-50/50 transition-colors group"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 group-hover:text-blue-700 truncate transition-colors">
                            {job.title}
                          </p>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500 mt-0.5">
                            <span className="truncate font-medium text-slate-600">
                              {job.companyName || job.company?.name || "Doanh nghiệp"}
                            </span>
                            {job.location && (
                              <span className="inline-flex items-center gap-1 shrink-0">
                                <MapPin className="w-3 h-3 text-slate-400" />
                                {job.location}
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 shrink-0">
                          {job.salary || "Thỏa thuận"}
                          <ExternalLink className="w-3 h-3 opacity-70" />
                        </span>
                      </Link>
                    ))
                  ) : (
                    <div className="px-5 py-8 text-center">
                      <p className="text-sm font-medium text-slate-700">
                        Chưa có tin tuyển dụng công khai nào
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Hãy trở thành doanh nghiệp đầu tiên đăng tin tuyển dụng ngay hôm nay.
                      </p>
                    </div>
                  )}
                </div>

                {/* Footer Action Link */}
                <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
                  <span className="text-slate-500 inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    Đồng bộ thời gian thực
                  </span>
                  <Link
                    to={
                      isRecruiterLoggedIn
                        ? "/recruiter/applications"
                        : "/recruiter/register"
                    }
                    className="font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
                  >
                    {isRecruiterLoggedIn ? "Mở bảng ứng viên" : "Bắt đầu tuyển dụng"}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 2. CORE CAPABILITIES SECTION (3 Distinct Colored Pillars) ── */}
      <section id="solutions" className="py-16 lg:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-2">
              Giải pháp tuyển dụng
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Bộ công cụ đồng bộ cho đội ngũ nhân sự
            </h2>
            <p className="text-slate-600 mt-2 leading-relaxed">
              Từ khâu xác thực thương hiệu tuyển dụng đến sàng lọc hồ sơ ứng viên, mọi
              thao tác đều được liên kết chặt chẽ trên cùng một nền tảng.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {CORE_CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.title}
                  className={`bg-slate-50/70 border-t-4 ${cap.accentBorder} rounded-lg p-6 flex flex-col justify-between transition-colors hover:bg-slate-50`}
                >
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <div
                        className={`w-10 h-10 rounded-lg flex items-center justify-center ${cap.iconBox}`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        {cap.tag}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 mb-2">
                      {cap.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {cap.desc}
                    </p>
                  </div>

                  <div className="pt-4 mt-5 border-t border-slate-200/80">
                    <Link
                      to={isRecruiterLoggedIn ? cap.actionTo : "/recruiter/login"}
                      className={`inline-flex items-center gap-1.5 text-sm font-semibold transition-colors ${cap.linkClass}`}
                    >
                      {cap.actionLabel}
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── 3. 4-STEP ONBOARDING WORKFLOW WITH DIRECTIONAL ARROWS ── */}
      <section
        id="process"
        className="py-16 lg:py-20 bg-gradient-to-b from-slate-50 via-blue-50/40 to-slate-50 border-y border-slate-200/80"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-2">
              Quy trình 4 bước
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Bắt đầu tuyển dụng nhanh chóng theo từng bước
            </h2>
            <p className="text-slate-600 mt-2">
              Lộ trình thiết lập rõ ràng giúp doanh nghiệp sớm đưa tin tuyển dụng lên hệ
              thống và tiếp nhận ứng viên chất lượng.
            </p>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-stretch gap-3 lg:gap-2">
            {ONBOARDING_STEPS.map((item, idx) => (
              <React.Fragment key={item.step}>
                {/* Step Card */}
                <div className="flex-1 bg-white rounded-lg p-5 shadow-xs relative overflow-hidden">
                  <div className={`h-1 w-full absolute top-0 left-0 ${item.stepLine}`} />
                  <div className="flex items-center justify-between mb-3 pt-1">
                    <span
                      className={`inline-flex items-center justify-center w-8 h-8 rounded-md text-xs font-bold ${item.badgeClass}`}
                    >
                      {item.step}
                    </span>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Bước {idx + 1}/4
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 mb-1.5">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {item.desc}
                  </p>
                </div>

                {/* Directional Arrow Connector between steps */}
                {idx < ONBOARDING_STEPS.length - 1 && (
                  <>
                    {/* Desktop Right Arrow */}
                    <div
                      aria-hidden="true"
                      className="hidden lg:flex items-center justify-center shrink-0 px-1 text-blue-600"
                    >
                      <ArrowRight className="w-5 h-5" />
                    </div>

                    {/* Mobile / Tablet Down Arrow */}
                    <div
                      aria-hidden="true"
                      className="flex lg:hidden items-center justify-center py-0.5 text-blue-600"
                    >
                      <ArrowDown className="w-5 h-5" />
                    </div>
                  </>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>

      {/* ── 4. WORKSPACE SHORTCUTS / CALL-TO-ACTION BANNER ── */}
      <section id="contact" className="py-16 lg:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-xl bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 text-white p-8 sm:p-12 shadow-lg shadow-blue-900/15 relative overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-0 top-0 w-72 h-72 rounded-full bg-cyan-400/20 blur-2xl -translate-y-1/2 translate-x-1/4"
            />
            <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="max-w-xl space-y-3">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-200">
                  <Building2 className="w-4 h-4" />
                  <span>Không gian làm việc Nhà tuyển dụng</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  {isRecruiterLoggedIn
                    ? "Sẵn sàng quản lý chiến dịch tuyển dụng của bạn?"
                    : "Sẵn sàng xây dựng đội ngũ nhân sự cùng Jobloria?"}
                </h2>
                <p className="text-sm sm:text-base text-blue-100 leading-relaxed">
                  {isRecruiterLoggedIn
                    ? "Truy cập nhanh các khu vực quản lý tin đăng, hồ sơ ứng viên và thông tin công ty."
                    : "Khởi tạo tài khoản doanh nghiệp miễn phí để đăng tin và quản lý hồ sơ ứng viên bài bản ngay hôm nay."}
                </p>
              </div>

              {isRecruiterLoggedIn ? (
                <div className="grid sm:grid-cols-2 gap-3 shrink-0">
                  <Link
                    to="/recruiter/jobs/create"
                    className="btn bg-white hover:bg-blue-50 text-blue-700 border-0 shadow-md gap-2 justify-between"
                  >
                    <span className="inline-flex items-center gap-2">
                      <PlusCircle className="w-4 h-4" />
                      Đăng tin mới
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/recruiter/applications"
                    className="btn bg-white/15 hover:bg-white/25 text-white border border-white/25 gap-2 justify-between"
                  >
                    <span className="inline-flex items-center gap-2">
                      <FileCheck2 className="w-4 h-4" />
                      Hồ sơ ứng viên
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/recruiter/company"
                    className="btn bg-white/15 hover:bg-white/25 text-white border border-white/25 gap-2 justify-between"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Building2 className="w-4 h-4" />
                      Hồ sơ công ty
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/recruiter/dashboard"
                    className="btn bg-white/15 hover:bg-white/25 text-white border border-white/25 gap-2 justify-between"
                  >
                    <span className="inline-flex items-center gap-2">
                      <LayoutDashboard className="w-4 h-4" />
                      Bảng điều khiển
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <Link
                    to="/recruiter/register"
                    className="btn bg-white hover:bg-blue-50 text-blue-700 border-0 shadow-md gap-2 px-6"
                  >
                    Tạo tài khoản ngay
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/recruiter/login"
                    className="btn bg-white/15 hover:bg-white/25 text-white border border-white/30 px-5"
                  >
                    Đăng nhập
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <RecruiterFooter />
    </div>
  );
}

export default RecruiterLandingPage;
