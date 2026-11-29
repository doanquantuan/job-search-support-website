import React, { useState, useEffect, useCallback } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  fadeInUp,
  fadeInDown,
  scaleIn,
  scaleInBounce,
  slideInLeft,
  staggerContainer,
  listItemEnter,
  shakeIn,
} from "@/lib/motionVariants";
import {
  Briefcase,
  Building2,
  Calendar,
  Clock,
  Eye,
  FileCheck,
  FileSearch,
  CheckCircle2,
  XCircle,
  Undo2,
  FileText,
  AlertCircle,
  ExternalLink,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Filter,
  RefreshCw,
  Search,
  BellRing,
  Check,
  MessageSquare,
  Sparkles,
  Loader2,
} from "lucide-react";

import { applicationApi } from "../features/job/services/applicationApi";
import { jobApi } from "../features/job/services/jobApi";
import { companyApi } from "../features/company/services/companyApi";
import { AppHeader } from "../components/common/AppHeader";
import { AppFooter } from "../components/common/AppFooter";
import { ProfileSidebar } from "../components/common/ProfileSidebar";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { SectionCard } from "@/components/common/SectionCard";
import { Toast } from "../components/common/Toast";
import { Modal } from "../features/profile/components/modals/Modal";

// ── Status Configurations ───────────────────────────────────────────────────

export const STATUS_CONFIG = {
  APPLIED: {
    label: "Đã nộp hồ sơ",
    badgeClass: "bg-[#F7FAFB] text-[#152329] border-[#D5E2E7]",
    calloutAccent: "border-l-[#005F78]",
    dotClass: "bg-[#005F78]",
    icon: Clock,
    description: "Hồ sơ của bạn đã được chuyển tới bộ phận tuyển dụng của công ty.",
  },
  VIEWED: {
    label: "NTD đã xem hồ sơ",
    badgeClass: "bg-[#F7FAFB] text-[#152329] border-[#D5E2E7]",
    calloutAccent: "border-l-[#006D87]",
    dotClass: "bg-[#006D87]",
    icon: Eye,
    description: "Nhà tuyển dụng đã mở và xem chi tiết hồ sơ ứng tuyển của bạn.",
  },
  REVIEWING: {
    label: "Đang xét duyệt",
    badgeClass: "bg-[#F7FAFB] text-[#152329] border-[#D5E2E7]",
    calloutAccent: "border-l-[#D98218]",
    dotClass: "bg-[#D98218]",
    icon: FileSearch,
    description: "Hồ sơ đang được phòng ban chuyên môn đánh giá mức độ phù hợp.",
  },
  INTERVIEW: {
    label: "Mời phỏng vấn",
    badgeClass: "bg-[#F7FAFB] text-[#152329] border-[#D5E2E7]",
    calloutAccent: "border-l-[#0F766E]",
    dotClass: "bg-[#0F766E]",
    icon: Calendar,
    description: "Bạn đã được chọn vào vòng phỏng vấn! Vui lòng kiểm tra email hoặc điện thoại.",
  },
  HIRED: {
    label: "Trúng tuyển",
    badgeClass: "bg-[#F7FAFB] text-[#152329] border-[#D5E2E7]",
    calloutAccent: "border-l-[#1E7B44]",
    dotClass: "bg-[#1E7B44]",
    icon: CheckCircle2,
    description: "Chúc mừng bạn đã trúng tuyển vị trí này!",
  },
  REJECTED: {
    label: "Chưa phù hợp",
    badgeClass: "bg-[#F7FAFB] text-[#152329] border-[#D5E2E7]",
    calloutAccent: "border-l-[#C83E2B]",
    dotClass: "bg-[#C83E2B]",
    icon: XCircle,
    description: "Hồ sơ chưa phù hợp với yêu cầu hiện tại của vị trí này.",
  },
  WITHDRAWN: {
    label: "Đã rút hồ sơ",
    badgeClass: "bg-[#F7FAFB] text-[#465860] border-[#D5E2E7]",
    calloutAccent: "border-l-slate-400",
    dotClass: "bg-slate-400",
    icon: Undo2,
    description: "Bạn đã chủ động rút hồ sơ ứng tuyển này.",
  },
};

const FILTER_TABS = [
  { key: "ALL", label: "Tất cả" },
  { key: "APPLIED", label: "Đã nộp" },
  { key: "VIEWED", label: "Đã xem" },
  { key: "REVIEWING", label: "Đang xét duyệt" },
  { key: "INTERVIEW", label: "Phỏng vấn" },
  { key: "HIRED", label: "Trúng tuyển" },
  { key: "REJECTED", label: "Chưa phù hợp" },
  { key: "WITHDRAWN", label: "Đã rút" },
];

// Helper tính toán 5 bước tiến trình
const getProgressSteps = (currentStatus) => {
  const statusLevels = {
    APPLIED: 2,
    VIEWED: 3,
    REVIEWING: 4,
    INTERVIEW: 4,
    HIRED: 5,
    REJECTED: 5,
    WITHDRAWN: 5,
  };
  const currentLevel = statusLevels[currentStatus] || 2;
  return [
    { key: "step-1", label: "UV nộp CV", done: true },
    { key: "step-2", label: "Tiếp nhận CV", done: true },
    { key: "step-3", label: "NTD xem CV", done: currentLevel >= 3 },
    { key: "step-4", label: "Xử lý CV", done: currentLevel >= 4 },
    {
      key: "step-5",
      label:
        currentStatus === "HIRED"
          ? "Trúng tuyển"
          : currentStatus === "REJECTED"
          ? "Chưa phù hợp"
          : currentStatus === "WITHDRAWN"
          ? "Đã rút"
          : "NTD phản hồi",
      done: currentLevel >= 5,
      status: currentStatus,
    },
  ];
};

// Helper dịch nhãn dòng thời gian
const getStatusTimelineLabel = (status) => {
  switch (status) {
    case "APPLIED":
      return "NTD đã tiếp nhận hồ sơ";
    case "VIEWED":
      return "NTD đã mở xem hồ sơ";
    case "REVIEWING":
      return "Hồ sơ đang được phòng ban chuyên môn đánh giá";
    case "INTERVIEW":
      return "NTD gửi lời mời phỏng vấn";
    case "HIRED":
      return "Chúc mừng! Bạn đã trúng tuyển vị trí này";
    case "REJECTED":
      return "Hồ sơ chưa phù hợp với yêu cầu tuyển dụng";
    case "WITHDRAWN":
      return "Ứng viên đã chủ động rút đơn ứng tuyển";
    default:
      return STATUS_CONFIG[status]?.label || status;
  }
};

export const MyApplicationsPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const highlightedAppId = searchParams.get("applicationId");

  // Data state
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [searchKeyword, setSearchKeyword] = useState("");

  // Accordion state (set of expanded application IDs)
  const [expandedCards, setExpandedCards] = useState(new Set());

  // Reminding state
  const [remindingId, setRemindingId] = useState(null);

  // Toast feedback with auto-dismiss
  const [toast, setToast] = useState(null);
  const showToast = useCallback((type, title, message = "") => {
    setToast({ type, title, message });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  }, []);

  // Withdraw Modal state
  const [withdrawApp, setWithdrawApp] = useState(null);
  const [withdrawLoading, setWithdrawLoading] = useState(false);

  // Detail Modal state
  const [detailApp, setDetailApp] = useState(null);

  // Toggle Accordion
  const toggleAccordion = (appId) => {
    setExpandedCards((prev) => {
      const next = new Set(prev);
      if (next.has(appId)) {
        next.delete(appId);
      } else {
        next.add(appId);
      }
      return next;
    });
  };

  const handleOpenDetail = async (app) => {
    setDetailApp(app);
    const targetId = app.applicationId || app.id;
    if (targetId) {
      try {
        const fullDetail = await applicationApi.getApplicationDetail(targetId);
        if (fullDetail) {
          setDetailApp((prev) =>
            prev && (prev.applicationId === targetId || prev.id === targetId)
              ? { ...prev, ...fullDetail }
              : prev
          );
        }
      } catch (err) {
        console.warn("Could not fetch latest detail:", err.message);
      }
    }
  };

  // Fetch applications
  const fetchApplications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        limit: 50,
      };
      if (selectedStatus !== "ALL") {
        params.status = selectedStatus;
      }
      const [res, companiesRes, jobsRes] = await Promise.all([
        applicationApi.getMyApplications(params),
        companyApi.getCompanies({ limit: 100 }).catch(() => null),
        jobApi.getJobs({ limit: 100 }).catch(() => null),
      ]);
      const rawList = Array.isArray(res) ? res : res?.data || [];

      const compList = Array.isArray(companiesRes)
        ? companiesRes
        : companiesRes?.companies || companiesRes?.data || [];
      const companyById = {};
      compList.forEach((c) => {
        const key = c.id || c.companyId;
        if (key) companyById[key] = c;
      });

      const jobList = Array.isArray(jobsRes)
        ? jobsRes
        : jobsRes?.jobs || jobsRes?.data || [];
      const jobById = {};
      jobList.forEach((j) => {
        const key = j.id || j.jobId;
        if (key) jobById[key] = j;
      });

      const enriched = rawList.map((app) => {
        const matchedJob = jobById[app.jobId] || {};
        const cid =
          app.companyId ||
          app.jobPost?.companyId ||
          app.company?.companyId ||
          app.company?.id ||
          matchedJob.companyId ||
          matchedJob.company?.id;
        const matchedComp = cid ? companyById[cid] : null;
        const rawName = app.companyName || app.company?.companyName || app.company?.name;
        const isGenericName =
          !rawName || rawName === "Công ty tuyển dụng" || rawName === "Doanh nghiệp tuyển dụng";
        const resolvedName =
          (!isGenericName && rawName) ||
          matchedComp?.name ||
          matchedComp?.companyName ||
          matchedJob.companyName ||
          matchedJob.company?.name ||
          "Doanh nghiệp";
        const resolvedLogo =
          app.companyLogo ||
          app.company?.logo ||
          matchedComp?.logo ||
          matchedJob.logo ||
          matchedJob.companyLogo ||
          matchedJob.company?.logo ||
          null;
        return {
          ...app,
          resolvedCompanyId: cid || null,
          companyName: resolvedName,
          companyLogo: resolvedLogo,
        };
      });
      setApplications(enriched);
    } catch (err) {
      console.warn("Backend offline, sử dụng dữ liệu mẫu cho đơn ứng tuyển:", err.message);
      setApplications([
        {
          id: "app-demo-1",
          applicationId: "app-demo-1",
          jobId: "job-1",
          jobTitle: "Senior Frontend Engineer (React/TypeScript)",
          companyName: "VNG Corporation",
          companyLogo: "https://images.unsplash.com/photo-1549923746-c502d488b3ea?w=120&auto=format&fit=crop&q=80",
          location: "TP. Hồ Chí Minh",
          salary: "25 – 40 triệu",
          appliedAt: "2026-11-01T09:30:00.000Z",
          applicationStatus: "INTERVIEW",
          cvTitle: "CV_NguyenMinhAnh_Frontend.pdf",
          cvUrl: "https://example.com/cv.pdf",
          coverLetter: "Tôi có hơn 4 năm kinh nghiệm chuyên sâu về React và TypeScript...",
          statusHistories: [
            {
              historyId: "h-2",
              applicationStatus: "INTERVIEW",
              changedAt: "2026-11-03T10:00:00.000Z",
              note: "Mời bạn tham gia vòng phỏng vấn kỹ thuật online vào 14h ngày 05/11",
            },
            {
              historyId: "h-1",
              applicationStatus: "VIEWED",
              changedAt: "2026-11-02T15:30:00.000Z",
              note: "Nhà tuyển dụng đã mở xem hồ sơ",
            },
            {
              historyId: "h-0",
              applicationStatus: "APPLIED",
              changedAt: "2026-11-01T09:30:00.000Z",
              note: "Ứng viên gửi hồ sơ thành công",
            },
          ],
        },
        {
          id: "app-demo-2",
          applicationId: "app-demo-2",
          jobId: "job-2",
          jobTitle: "Backend Developer Intern",
          companyName: "CÔNG TY CỔ PHẦN VIỄN THÔNG FPT",
          companyLogo: "https://images.unsplash.com/photo-1572021335469-31706a17aaef?w=120&auto=format&fit=crop&q=80",
          location: "Hà Nội",
          salary: "Thỏa thuận",
          appliedAt: "2026-10-19T14:25:12.000Z",
          applicationStatus: "APPLIED",
          cvTitle: "CV_NguyenMinhAnh_Backend.pdf",
          cvUrl: "https://example.com/cv.pdf",
          lastRemindedAt: "2026-10-26T08:00:00.000Z",
          statusHistories: [
            {
              historyId: "h-fpt-1",
              applicationStatus: "APPLIED",
              changedAt: "2026-10-19T14:25:12.000Z",
              note: "NTD đã tiếp nhận hồ sơ",
            },
            {
              historyId: "h-fpt-0",
              applicationStatus: "APPLIED",
              changedAt: "2026-10-19T14:25:00.000Z",
              note: "Ứng viên gửi hồ sơ thành công",
            },
          ],
        },
      ]);
    } finally {
      setLoading(false);
    }
  }, [selectedStatus]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  // Deep-link scroll & auto-expand when URL has ?applicationId=...
  useEffect(() => {
    if (highlightedAppId && applications.length > 0) {
      setExpandedCards((prev) => new Set([...prev, highlightedAppId]));
      setTimeout(() => {
        const element = document.getElementById(`app-card-${highlightedAppId}`);
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 350);
    }
  }, [highlightedAppId, applications]);

  // Handle Remind Recruiter
  const handleRemindRecruiter = async (applicationId) => {
    setRemindingId(applicationId);
    try {
      await applicationApi.remindRecruiter(applicationId);
      showToast(
        "success",
        "Đã gửi lời nhắc",
        "Đã gửi thông báo nhắc nhở thành công tới Nhà tuyển dụng!"
      );
      setApplications((prev) =>
        prev.map((app) => {
          if ((app.applicationId || app.id) === applicationId) {
            return {
              ...app,
              lastRemindedAt: new Date().toISOString(),
              reminderCount: (app.reminderCount || 0) + 1,
            };
          }
          return app;
        })
      );
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err.message ||
        "Không thể gửi lời nhắc lúc này. Vui lòng thử lại sau.";
      showToast("error", "Không thể gửi lời nhắc", msg);
    } finally {
      setRemindingId(null);
    }
  };

  // Handle Withdraw
  const handleConfirmWithdraw = async () => {
    if (!withdrawApp) return;
    const targetId = withdrawApp.applicationId || withdrawApp.id;
    if (!targetId) {
      showToast("error", "Không thể rút đơn", "Không xác định được mã đơn ứng tuyển.");
      return;
    }
    setWithdrawLoading(true);
    try {
      await applicationApi.withdrawApplication(targetId);
      showToast(
        "success",
        "Thành công",
        `Đã rút hồ sơ ứng tuyển vị trí: "${withdrawApp.jobPost?.title || "đã chọn"}"`
      );
      setWithdrawApp(null);
      fetchApplications();
    } catch (err) {
      console.error("Lỗi khi rút đơn:", err);
      const msg =
        err?.response?.data?.message ||
        err.message ||
        "Không thể rút hồ sơ lúc này. Vui lòng thử lại sau.";
      showToast("error", "Không thể rút đơn", msg);
    } finally {
      setWithdrawLoading(false);
    }
  };

  // Cooldown check helper (24 hours)
  const isRemindCooldown = (lastRemindedAt) => {
    if (!lastRemindedAt) return false;
    const diff = Date.now() - new Date(lastRemindedAt).getTime();
    return diff < 24 * 60 * 60 * 1000;
  };

  // Filtered list based on search keyword
  const filteredApplications = applications.filter((app) => {
    if (!searchKeyword.trim()) return true;
    const term = searchKeyword.toLowerCase();
    const title = (app.jobPost?.title || app.jobTitle || "").toLowerCase();
    const company = (app.companyName || app.company?.companyName || "").toLowerCase();
    const note = (app.coverLetter || "").toLowerCase();
    return title.includes(term) || company.includes(term) || note.includes(term);
  });

  const formatDate = (dateStr) => {
    if (!dateStr) return "N/A";
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  };

  const formatDateOnly = (dateStr) => {
    if (!dateStr) return "N/A";
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  const formatDetailDate = (dateStr) => {
    if (!dateStr) return "N/A";
    try {
      const d = new Date(dateStr);
      return `${d.toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })} ${d.toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })}`;
    } catch {
      return dateStr;
    }
  };

  // Calculate timeline histories
  const getTimelineHistories = (app) => {
    const histories = Array.isArray(app.statusHistories) ? [...app.statusHistories] : [];
    const hasApplied = histories.some((h) => h.applicationStatus === "APPLIED");
    if (!hasApplied && app.appliedAt) {
      histories.push({
        historyId: "init-applied",
        applicationStatus: "APPLIED",
        changedAt: app.appliedAt,
        note: "Ứng viên gửi hồ sơ thành công",
      });
    }
    return histories.sort((a, b) => new Date(b.changedAt) - new Date(a.changedAt));
  };

  // Calculate stats
  const totalCount = applications.length;
  const interviewingCount = applications.filter((a) => a.applicationStatus === "INTERVIEW").length;
  const reviewingCount = applications.filter((a) =>
    ["APPLIED", "VIEWED", "REVIEWING"].includes(a.applicationStatus)
  ).length;

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col font-sans">
      {/* Toast Feedback */}
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Main Header */}
      <AppHeader />

      {/* Page Container đồng bộ 1384px với Header */}
      <main className="flex-1 max-w-[1384px] w-full mx-auto px-4 sm:px-6 py-7">
        <div className="flex flex-col lg:flex-row items-start gap-6">
          {/* Left Sidebar */}
          <div className="w-full lg:w-[280px] shrink-0 lg:sticky lg:top-20">
            <ProfileSidebar activeItem="applied-jobs" />
          </div>

          {/* Main Content Area */}
          <div className="flex-1 min-w-0 w-full space-y-6">
            {/* Header Title Card */}
            <SectionCard
              title="Lịch sử & Tiến trình ứng tuyển"
              subtitle="Theo dõi trực tiếp trạng thái duyệt hồ sơ, các mốc tiến trình và tương tác với Nhà tuyển dụng."
              size="md"
              bodyClassName="p-5"
              rightAction={
                <button
                  type="button"
                  onClick={fetchApplications}
                  disabled={loading}
                  className="h-9 px-3 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] hover:text-[#005F78] text-[13px] font-medium text-[#465860] inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                  title="Tải lại danh sách"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                  <span>Làm mới</span>
                </button>
              }
            >
              {/* Thanh chỉ số ngang dạng editorial — căn trái, phân tách bằng đường kẻ mảnh, không ô màu pastel */}
              <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E9F0]">
                <div className="py-2 sm:py-1 sm:pr-6">
                  <p className="text-[13px] font-medium text-[#6A7C85]">Tổng đơn đã nộp</p>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-[28px] leading-[34px] font-bold text-[#152329] tabular-nums">
                      {totalCount}
                    </span>
                    <span className="text-[12px] text-[#6A7C85]">hồ sơ ứng tuyển</span>
                  </div>
                </div>

                <div className="py-2 sm:py-1 sm:px-6">
                  <p className="text-[13px] font-medium text-[#6A7C85]">Đang được xử lý</p>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-[28px] leading-[34px] font-bold text-[#005F78] tabular-nums">
                      {reviewingCount}
                    </span>
                    <span className="text-[12px] text-[#6A7C85]">chờ phản hồi từ NTD</span>
                  </div>
                </div>

                <div className="py-2 sm:py-1 sm:pl-6">
                  <p className="text-[13px] font-medium text-[#6A7C85]">Mời phỏng vấn</p>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-[28px] leading-[34px] font-bold text-[#D98218] tabular-nums">
                      {interviewingCount}
                    </span>
                    <span className="text-[12px] text-[#6A7C85]">vòng phỏng vấn</span>
                  </div>
                </div>
              </div>
            </SectionCard>

            {/* Filter and Search Bar */}
            <div className="bg-white border border-[#D5E2E7] rounded-[4px] p-4 space-y-3.5">
              {/* Search input */}
              <div className="relative">
                <Search className="w-4 h-4 text-[#6A7C85] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Tìm kiếm theo chức danh công việc, tên công ty..."
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  className="w-full h-9 pl-9 pr-4 rounded-[4px] border border-[#D5E2E7] bg-white text-[13px] text-[#152329] placeholder:text-[#6A7C85] focus:outline-none focus:border-[#005F78]"
                />
              </div>

              {/* Filter Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                <Filter className="w-3.5 h-3.5 text-[#6A7C85] shrink-0 mr-1" />
                {FILTER_TABS.map((tab) => {
                  const isActive = selectedStatus === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setSelectedStatus(tab.key)}
                      className={`h-8 px-3 rounded-[4px] text-[12px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                        isActive
                          ? "bg-[#005F78] text-white"
                          : "bg-[#F7FAFB] border border-[#D5E2E7] text-[#465860] hover:border-[#005F78] hover:text-[#005F78]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Loading Skeleton */}
            {loading && (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="bg-white border border-[#D5E2E7] rounded-[4px] p-5 space-y-4 animate-pulse"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 bg-slate-200 rounded-[4px]" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-slate-200 rounded-[4px] w-1/2" />
                        <div className="h-3 bg-slate-100 rounded-[4px] w-1/3" />
                      </div>
                    </div>
                    <div className="h-8 bg-slate-100 rounded-[4px]" />
                    <div className="h-10 bg-slate-100 rounded-[4px]" />
                  </div>
                ))}
              </div>
            )}

            {/* Error Message */}
            {!loading && error && (
              <div className="p-4 rounded-[4px] bg-red-50 border border-red-200 text-[#C83E2B] text-[13px] flex items-center gap-3">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span className="flex-1">{error}</span>
                <button
                  type="button"
                  onClick={fetchApplications}
                  className="h-8 px-3 rounded-[4px] border border-red-300 bg-white hover:bg-red-50 text-[12px] font-semibold cursor-pointer"
                >
                  Thử lại
                </button>
              </div>
            )}

            {/* Empty State */}
            {!loading && !error && filteredApplications.length === 0 && (
              <div className="bg-white border border-[#D5E2E7] rounded-[4px] p-10 text-center flex flex-col items-center">
                <div className="w-14 h-14 rounded-[4px] bg-[#EFF6F8] border border-[#D5E2E7] flex items-center justify-center text-[#005F78] mb-3">
                  <Briefcase className="w-7 h-7" />
                </div>
                <h3 className="text-[16px] font-semibold text-[#152329]">
                  Chưa có đơn ứng tuyển nào phù hợp
                </h3>
                <p className="text-[14px] text-[#6A7C85] max-w-sm mt-1 mb-5">
                  {selectedStatus !== "ALL" || searchKeyword.trim()
                    ? "Không tìm thấy hồ sơ với bộ lọc hiện tại. Vui lòng thử chọn trạng thái khác."
                    : "Bạn chưa nộp hồ sơ vào vị trí tuyển dụng nào. Hãy khám phá các công việc phù hợp ngay!"}
                </p>
                <Link
                  to="/jobs"
                  className="h-10 px-5 rounded-[4px] bg-[#D98218] hover:bg-[#BF6F0E] text-white text-[14px] font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  <Search className="w-4 h-4" />
                  <span>Tìm kiếm việc làm ngay</span>
                </Link>
              </div>
            )}

            {/* Applications List */}
            {!loading && !error && filteredApplications.length > 0 && (
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedStatus}
                  variants={staggerContainer(0.06, 0.04)}
                  initial="hidden"
                  animate="visible"
                  exit={{ opacity: 0, y: 10, transition: { duration: 0.15 } }}
                  className="space-y-4"
                >
                  <AnimatePresence mode="popLayout">
                    {filteredApplications.map((app) => {
                      const appKey = app.applicationId || app.id;
                      const statusInfo =
                        STATUS_CONFIG[app.applicationStatus] || STATUS_CONFIG.APPLIED;
                      const StatusIcon = statusInfo.icon;
                      const canWithdraw = ["APPLIED", "VIEWED", "REVIEWING"].includes(
                        app.applicationStatus
                      );
                      const canRemind = ["APPLIED", "VIEWED", "REVIEWING"].includes(
                        app.applicationStatus
                      );
                      const isCooldown = isRemindCooldown(app.lastRemindedAt);
                      const isExpanded = expandedCards.has(appKey);
                      const steps = getProgressSteps(app.applicationStatus);
                      const histories = getTimelineHistories(app);
                      const companyName =
                        app.companyName ||
                        app.company?.companyName ||
                        app.company?.name ||
                        "Doanh nghiệp";
                      const companyLogo = app.companyLogo || app.company?.logo;
                      const companyId =
                        app.resolvedCompanyId ||
                        app.companyId ||
                        app.jobPost?.companyId ||
                        app.company?.id;
                      const recruiterId =
                        app.jobPost?.recruiterId || app.recruiterId;
                      const isHighlighted = highlightedAppId === appKey;

                      return (
                        <motion.div
                          id={`app-card-${appKey}`}
                          key={appKey}
                          layout
                          variants={listItemEnter}
                          exit="exit"
                          transition={{ duration: 0.2 }}
                          className={`bg-white border transition-colors p-5 flex flex-col gap-4 rounded-[4px] ${
                            isHighlighted
                              ? "border-[#005F78] ring-2 ring-[#005F78]/15"
                              : "border-[#D5E2E7] hover:border-[#005F78]"
                          }`}
                        >
                          {/* ── Khối 1: Header thẻ ứng tuyển (Logo không viền, Title, Company, Meta, Actions) ── */}
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                            <div className="flex items-start gap-4 min-w-0 flex-1">
                              <CompanyLogo
                                src={companyLogo}
                                name={companyName}
                                size="lg"
                                className="w-[72px] h-[72px] rounded-[4px] shrink-0"
                              />

                              {/* Thông tin công việc */}
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2.5 flex-wrap">
                                  <Link
                                    to={`/jobs/${app.jobId}`}
                                    className="text-[17px] leading-[24px] font-semibold text-[#152329] hover:text-[#005F78] transition-colors line-clamp-1"
                                  >
                                    {app.jobPost?.title || app.jobTitle || "Công việc tuyển dụng"}
                                  </Link>
                                  <span
                                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] text-[12px] font-medium border shrink-0 ${statusInfo.badgeClass}`}
                                  >
                                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusInfo.dotClass}`} />
                                    <span>{statusInfo.label}</span>
                                  </span>
                                </div>

                                <div className="text-[14px] font-medium text-[#465860] mt-1 truncate">
                                  {companyId ? (
                                    <Link
                                      to={`/companies/${companyId}`}
                                      className="hover:text-[#005F78] hover:underline"
                                    >
                                      {companyName}
                                    </Link>
                                  ) : (
                                    <span>{companyName}</span>
                                  )}
                                </div>

                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-[12px] text-[#6A7C85]">
                                  <span className="inline-flex items-center gap-1 tabular-nums">
                                    <Calendar className="w-3.5 h-3.5 text-[#6A7C85]" />
                                    Ứng tuyển: {formatDate(app.appliedAt)}
                                  </span>

                                  {(app.cvUrl || app.cvTitle || app.cvName) && (
                                    <a
                                      href={app.cvUrl || "#"}
                                      target={app.cvUrl ? "_blank" : undefined}
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-[#005F78] hover:text-[#D98218] hover:underline font-medium"
                                      onClick={(e) => {
                                        if (!app.cvUrl) {
                                          e.preventDefault();
                                          setDetailApp(app);
                                        }
                                      }}
                                    >
                                      <FileText className="w-3.5 h-3.5" />
                                      <span className="truncate max-w-[220px]">
                                        {app.cvTitle || app.cvName || "CV ứng tuyển"}
                                      </span>
                                      {app.cvUrl && (
                                        <ExternalLink className="w-3 h-3 shrink-0" />
                                      )}
                                    </a>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Cụm nút hành động góc phải (Nhắc NTD & Nhắn tin) — sắc góc 4px */}
                            <div className="flex items-center gap-2 self-start shrink-0">
                              {canRemind && (
                                <button
                                  type="button"
                                  onClick={() => handleRemindRecruiter(appKey)}
                                  disabled={isCooldown || remindingId === appKey}
                                  className={`h-8 px-3 rounded-[4px] border text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors ${
                                    isCooldown
                                      ? "border-[#D5E2E7] bg-[#F7FAFB] text-[#6A7C85] cursor-not-allowed"
                                      : "border-[#005F78] bg-white text-[#005F78] hover:bg-[#005F78] hover:text-white cursor-pointer"
                                  }`}
                                  title={
                                    isCooldown
                                      ? "Bạn đã gửi lời nhắc gần đây. Có thể nhắc lại sau 24h"
                                      : "Nhắc nhở Nhà tuyển dụng xem và phản hồi hồ sơ của bạn"
                                  }
                                >
                                  {remindingId === appKey ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <BellRing className="w-3.5 h-3.5" />
                                  )}
                                  <span>{isCooldown ? "Đã nhắc NTD" : "Nhắc NTD"}</span>
                                </button>
                              )}

                              <Link
                                to={
                                  recruiterId
                                    ? `/chat?recipientId=${recruiterId}`
                                    : "/chat"
                                }
                                className="h-8 px-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[#465860] hover:border-[#005F78] hover:text-[#005F78] text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors"
                                title="Nhắn tin trao đổi với Nhà tuyển dụng"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                                <span>Nhắn tin</span>
                              </Link>
                            </div>
                          </div>

                          {/* ── Khối 2: Ghi chú trạng thái dạng vạch nhấn trái (không dùng hộp màu pastel) ── */}
                          {app.lastRemindedAt ? (
                            <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-[4px] bg-[#F7FAFB] border border-[#E5E9F0] border-l-[3px] border-l-[#005F78] text-[#152329] text-[13px]">
                              <BellRing className="w-4 h-4 text-[#005F78] shrink-0" />
                              <span>
                                Bạn đã gửi lời nhắc NTD xem và phản hồi CV của bạn (
                                {formatDateOnly(app.lastRemindedAt)})
                              </span>
                            </div>
                          ) : (
                            <div
                              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-[4px] bg-[#F7FAFB] border border-[#E5E9F0] border-l-[3px] text-[#152329] text-[13px] ${
                                statusInfo.calloutAccent || "border-l-[#005F78]"
                              }`}
                            >
                              <StatusIcon className="w-4 h-4 text-[#465860] shrink-0" />
                              <span>{statusInfo.description}</span>
                            </div>
                          )}

                          {/* ── Khối 3: Stepper tiến trình ứng tuyển 5 bước ngang ── */}
                          <div className="w-full py-1.5 px-1">
                            <div className="relative flex items-center justify-between">
                              {steps.map((step, sIdx) => {
                                const nextStep = steps[sIdx + 1];
                                const isTerminalRejected = step.status === "REJECTED";
                                const isTerminalWithdrawn = step.status === "WITHDRAWN";
                                const isHiredStep = step.status === "HIRED";

                                let circleClass =
                                  "bg-white border-2 border-[#D5E2E7] text-[#6A7C85]";
                                let iconNode = (
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#B8D7E2]" />
                                );

                                if (step.done) {
                                  if (isTerminalRejected) {
                                    circleClass =
                                      "bg-[#C83E2B] text-white border-[#C83E2B]";
                                    iconNode = <XCircle className="w-3.5 h-3.5" />;
                                  } else if (isTerminalWithdrawn) {
                                    circleClass =
                                      "bg-slate-500 text-white border-slate-500";
                                    iconNode = <Undo2 className="w-3 h-3" />;
                                  } else if (isHiredStep) {
                                    circleClass =
                                      "bg-[#1E7B44] text-white border-[#1E7B44]";
                                    iconNode = <Check className="w-3.5 h-3.5 stroke-[3]" />;
                                  } else {
                                    circleClass =
                                      "bg-[#005F78] text-white border-[#005F78]";
                                    iconNode = <Check className="w-3.5 h-3.5 stroke-[3]" />;
                                  }
                                }

                                let nextLineColor = "bg-[#D5E2E7]";
                                if (nextStep?.done) {
                                  if (nextStep.status === "REJECTED") {
                                    nextLineColor = "bg-[#C83E2B]/70";
                                  } else if (nextStep.status === "WITHDRAWN") {
                                    nextLineColor = "bg-slate-400";
                                  } else if (nextStep.status === "HIRED") {
                                    nextLineColor = "bg-[#1E7B44]";
                                  } else {
                                    nextLineColor = "bg-[#005F78]";
                                  }
                                }

                                return (
                                  <div
                                    key={step.key || sIdx}
                                    className="relative flex flex-col items-center flex-1"
                                  >
                                    {sIdx < steps.length - 1 && (
                                      <div
                                        className={`absolute top-3 left-1/2 w-full h-0.5 -translate-y-1/2 z-0 transition-colors duration-300 ${nextLineColor}`}
                                      />
                                    )}

                                    <div
                                      className={`w-6 h-6 rounded-full flex items-center justify-center transition-all duration-300 relative z-10 ${circleClass}`}
                                    >
                                      {iconNode}
                                    </div>
                                    <span
                                      className={`mt-1.5 text-[11px] sm:text-[12px] text-center line-clamp-1 ${
                                        step.done
                                          ? isTerminalRejected
                                            ? "text-[#C83E2B] font-semibold"
                                            : isTerminalWithdrawn
                                            ? "text-[#6A7C85] font-semibold"
                                            : isHiredStep
                                            ? "text-[#1E7B44] font-semibold"
                                            : "text-[#005F78] font-semibold"
                                          : "text-[#6A7C85] font-normal"
                                      }`}
                                    >
                                      {step.label}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          {/* ── Khối 4: Accordion Chi tiết tiến trình ứng tuyển ── */}
                          <div className="border-t border-[#E5E9F0] pt-2.5">
                            <button
                              type="button"
                              onClick={() => toggleAccordion(appKey)}
                              className="w-full flex items-center justify-between text-[13px] font-semibold text-[#152329] hover:text-[#005F78] transition-colors py-1 group cursor-pointer"
                            >
                              <span className="flex items-center gap-1.5">
                                Chi tiết tiến trình ứng tuyển
                              </span>
                              <span className="flex items-center gap-1 text-[12px] font-medium text-[#6A7C85] group-hover:text-[#005F78]">
                                {isExpanded ? "Thu gọn" : "Xem chi tiết"}
                                {isExpanded ? (
                                  <ChevronUp className="w-4 h-4" />
                                ) : (
                                  <ChevronDown className="w-4 h-4" />
                                )}
                              </span>
                            </button>

                            <AnimatePresence>
                              {isExpanded && (
                                <motion.div
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: "auto" }}
                                  exit={{ opacity: 0, height: 0 }}
                                  transition={{ duration: 0.2 }}
                                  className="overflow-hidden"
                                >
                                  <div className="mt-3 space-y-3.5 pl-2 sm:pl-3 border-l-2 border-[#B8D7E2] ml-2 pb-1">
                                    {histories.map((h, hIdx) => {
                                      const isLatest = hIdx === 0;
                                      return (
                                        <div
                                          key={h.historyId || hIdx}
                                          className="relative pl-4 text-[13px]"
                                        >
                                          <div
                                            className={`absolute -left-[19px] top-1.5 w-2.5 h-2.5 rounded-full border-2 bg-white ${
                                              isLatest
                                                ? "border-[#005F78] bg-[#005F78]"
                                                : "border-[#B8D7E2]"
                                            }`}
                                          />
                                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                                            {isLatest && (
                                              <span className="inline-flex items-center px-1.5 py-0.5 rounded-[4px] text-[11px] font-semibold bg-[#E5F2F6] text-[#005F78]">
                                                Mới nhất
                                              </span>
                                            )}
                                            <span className="font-semibold text-[#152329]">
                                              {getStatusTimelineLabel(h.applicationStatus)}
                                            </span>
                                            <span className="text-[12px] text-[#6A7C85] tabular-nums">
                                              {formatDetailDate(h.changedAt)}
                                            </span>
                                          </div>
                                          {h.note && (
                                            <p className="mt-1.5 text-[12px] text-[#465860] italic bg-[#F7FAFB] p-2.5 rounded-[4px] border border-[#E5E9F0]">
                                              "{h.note}"
                                            </p>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>

                          {/* ── Khối 5: Chân thẻ (Thao tác rút đơn, xem chi tiết) ── */}
                          <div className="border-t border-[#E5E9F0] pt-3 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-4">
                              <Link
                                to={`/jobs/${app.jobId}`}
                                className="inline-flex items-center gap-1 text-[13px] font-medium text-[#465860] hover:text-[#005F78] transition-colors"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>Chi tiết tin tuyển dụng</span>
                              </Link>
                              <button
                                type="button"
                                onClick={() => handleOpenDetail(app)}
                                className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#005F78] hover:text-[#D98218] transition-colors cursor-pointer"
                              >
                                <span>Xem chi tiết đơn</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            {canWithdraw && (
                              <button
                                type="button"
                                onClick={() => setWithdrawApp(app)}
                                className="h-8 px-3 rounded-[4px] border border-red-200 bg-white hover:bg-red-50 text-[#C83E2B] text-[12px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                                title="Rút hồ sơ ứng tuyển nếu bạn không còn nhu cầu"
                              >
                                <Undo2 className="w-3.5 h-3.5" />
                                <span>Rút hồ sơ</span>
                              </button>
                            )}
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </motion.div>
              </AnimatePresence>
            )}
          </div>
        </div>
      </main>

      {/* Confirm Withdraw Modal */}
      <Modal
        isOpen={Boolean(withdrawApp)}
        onClose={() => (withdrawLoading ? null : setWithdrawApp(null))}
        title="Xác nhận rút hồ sơ ứng tuyển"
        maxWidth="max-w-md"
      >
        <div className="flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-[4px] bg-red-50 border border-red-200 text-[#C83E2B] flex items-center justify-center mb-4">
            <Undo2 className="w-6 h-6" />
          </div>

          <h4 className="text-[16px] font-semibold text-[#152329] mb-1">
            Bạn có chắc muốn rút hồ sơ ứng tuyển?
          </h4>
          <p className="text-[14px] text-[#465860] max-w-xs mb-2">
            Vị trí:{" "}
            <span className="font-semibold text-[#152329]">
              {withdrawApp?.jobPost?.title || "Công việc"}
            </span>
          </p>
          <p className="text-[12px] text-[#6A7C85] max-w-xs mb-6 leading-relaxed">
            Lưu ý: Sau khi rút hồ sơ, nhà tuyển dụng sẽ không thể xử lý đơn ứng tuyển này nữa. Thao tác này không thể hoàn tác.
          </p>

          <div className="flex items-center gap-2.5 w-full justify-end pt-4 border-t border-[#E5E9F0]">
            <button
              type="button"
              onClick={() => setWithdrawApp(null)}
              disabled={withdrawLoading}
              className="h-9 px-4 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] hover:text-[#005F78] text-[#465860] text-[13px] font-medium transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleConfirmWithdraw}
              disabled={withdrawLoading}
              className="h-9 px-4 rounded-[4px] bg-[#C83E2B] hover:bg-[#A83222] disabled:opacity-50 text-white text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {withdrawLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Xác nhận rút đơn</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* Detail Application Modal */}
      <Modal
        isOpen={Boolean(detailApp)}
        onClose={() => setDetailApp(null)}
        title="Chi tiết đơn ứng tuyển"
        maxWidth="max-w-lg"
      >
        {detailApp && (
          <div className="space-y-4 text-[14px]">
            <div>
              <p className="text-[12px] text-[#6A7C85]">Vị trí ứng tuyển</p>
              <h3 className="text-[16px] font-semibold text-[#152329] mt-0.5">
                {detailApp.jobPost?.title || detailApp.jobTitle || "Tin tuyển dụng"}
              </h3>
              <p className="text-[13px] text-[#465860] font-medium mt-0.5">
                {detailApp.companyName || detailApp.company?.companyName || "Doanh nghiệp"}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E9F0] border-y border-[#E5E9F0] py-3">
              <div className="pb-2.5 sm:pb-0 sm:pr-4">
                <p className="text-[12px] text-[#6A7C85]">Trạng thái hiện tại</p>
                <p className="inline-flex items-center gap-1.5 font-semibold text-[#152329] mt-0.5 text-[13px]">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      STATUS_CONFIG[detailApp.applicationStatus || detailApp.status]?.dotClass ||
                      "bg-[#005F78]"
                    }`}
                  />
                  <span>
                    {STATUS_CONFIG[detailApp.applicationStatus || detailApp.status]?.label ||
                      detailApp.applicationStatus ||
                      detailApp.status}
                  </span>
                </p>
              </div>
              <div className="pt-2.5 sm:pt-0 sm:pl-4">
                <p className="text-[12px] text-[#6A7C85]">Thời gian nộp</p>
                <p className="font-medium text-[#152329] tabular-nums mt-0.5 text-[13px]">
                  {formatDate(detailApp.appliedAt)}
                </p>
              </div>
            </div>

            {(detailApp.cvTitle || detailApp.cvUrl || detailApp.cvName) && (
              <div>
                <p className="text-[12px] font-semibold text-[#6A7C85] mb-1.5">CV đính kèm</p>
                <div className="flex items-center gap-2.5 p-3 bg-[#F7FAFB] rounded-[4px] border border-[#D5E2E7]">
                  <FileText className="w-4 h-4 text-[#005F78] shrink-0" />
                  <span className="font-medium text-[#152329] text-[13px] truncate flex-1">
                    {detailApp.cvTitle || detailApp.cvName || "CV đính kèm"}
                  </span>
                  {detailApp.cvUrl && (
                    <a
                      href={detailApp.cvUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[12px] font-semibold text-[#005F78] hover:text-[#D98218] hover:underline inline-flex items-center gap-1 shrink-0"
                    >
                      <span>Xem file</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            )}

            {detailApp.coverLetter && (
              <div>
                <p className="text-[12px] font-semibold text-[#6A7C85] mb-1.5">
                  Thư giới thiệu (Cover Letter)
                </p>
                <div className="p-3 bg-[#F7FAFB] rounded-[4px] border border-[#D5E2E7] whitespace-pre-line text-[#465860] text-[13px] leading-relaxed">
                  {detailApp.coverLetter}
                </div>
              </div>
            )}

            {detailApp.statusHistories && detailApp.statusHistories.length > 0 && (
              <div>
                <p className="text-[12px] font-semibold text-[#6A7C85] mb-2.5">
                  Lịch sử trạng thái
                </p>
                <div className="space-y-3 relative pl-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#D5E2E7]">
                  {detailApp.statusHistories.map((hist, idx) => {
                    const st = hist.status || hist.applicationStatus;
                    const stCfg = STATUS_CONFIG[st] || STATUS_CONFIG.APPLIED;
                    const isApplicant =
                      hist.changedBy === detailApp.jobSeekerId ||
                      hist.changedBy === detailApp.userId;
                    return (
                      <div key={idx} className="relative space-y-1">
                        <span className="absolute -left-6 top-1 w-3 h-3 rounded-full bg-[#005F78] ring-4 ring-white" />
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`px-2 py-0.5 rounded-[4px] text-[11px] font-semibold border ${stCfg.badgeClass}`}
                          >
                            {stCfg.label}
                          </span>
                          <span className="text-[12px] text-[#6A7C85] tabular-nums">
                            {formatDate(hist.changedAt)}
                          </span>
                        </div>
                        {hist.note && (
                          <p className="text-[13px] text-[#465860] font-medium">{hist.note}</p>
                        )}
                        <p className="text-[12px] text-[#6A7C85]">
                          Bởi: {isApplicant ? "Bạn (Ứng viên)" : "Nhà tuyển dụng"}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            <div className="pt-3 border-t border-[#E5E9F0] flex justify-end">
              <button
                type="button"
                onClick={() => setDetailApp(null)}
                className="h-9 px-4 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] hover:text-[#005F78] text-[#465860] text-[13px] font-medium transition-colors cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Footer */}
      <AppFooter />
    </div>
  );
};

export default MyApplicationsPage;
