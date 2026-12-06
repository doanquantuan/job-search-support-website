import React, { useState, useEffect, useRef } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  FilePlus2,
  Briefcase,
  Users,
  BarChart3,
  Building2,
  ShieldCheck,
  LogOut,
  ChevronRight,
  Menu,
  X,
  ExternalLink,
  ChevronDown,
  Settings,
  Home,
  Bell,
} from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { useNotificationStore } from "@/store/useNotificationStore";
import { getInitials } from "@/lib/utils";
import logo from "@/assets/logo.png";
import { companyApi } from "@/features/company/services/companyApi";
import { ErrorBoundary } from "@/components/common/ErrorBoundary";
import { NotificationBell } from "@/features/notification/components/NotificationBell";

const NAV_ITEMS = [
  {
    to: "/recruiter/dashboard",
    label: "Tổng quan",
    icon: LayoutDashboard,
    badge: null,
  },
  {
    to: "/recruiter/jobs/create",
    label: "Đăng tin mới",
    icon: FilePlus2,
    badge: null,
  },
  {
    to: "/recruiter/jobs",
    label: "Quản lý tin đăng",
    icon: Briefcase,
    badge: null,
  },
  {
    to: "/recruiter/applications",
    label: "Hồ sơ ứng viên (ATS)",
    icon: Users,
    badge: null,
  },
  {
    to: "/recruiter/analytics",
    label: "Báo cáo & Thống kê",
    icon: BarChart3,
    badge: null,
  },
  {
    to: "/recruiter/company",
    label: "Thông tin công ty",
    icon: Building2,
    badge: null,
  },
  {
    to: "/recruiter/verification",
    label: "Xác thực công ty",
    icon: ShieldCheck,
    badge: null,
  },
  {
    to: "/recruiter/notifications",
    label: "Thông báo",
    icon: Bell,
    badge: null,
    isNotifications: true,
  },
];

export const RecruiterDashboardLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const unreadCount = useNotificationStore((state) => state.unreadCount);
  const lastCompanyNotificationAt = useNotificationStore(
    (state) => state.lastCompanyNotificationAt
  );

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [companyInfo, setCompanyInfo] = useState(null);
  const [isLoadingCompany, setIsLoadingCompany] = useState(true);
  const [verificationInfo, setVerificationInfo] = useState(null);
  const [isCheckingVerification, setIsCheckingVerification] = useState(true);
  const userMenuRef = useRef(null);

  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    let isMounted = true;
    companyApi
      .getMyCompany()
      .then((data) => {
        if (isMounted) setCompanyInfo(data);
      })
      .catch(() => {
        if (isMounted) setCompanyInfo(null);
      })
      .finally(() => {
        if (isMounted) setIsLoadingCompany(false);
      });

    companyApi
      .getVerificationStatus()
      .then((data) => {
        if (isMounted) setVerificationInfo(data);
      })
      .catch(() => {
        if (isMounted) setVerificationInfo(null);
      })
      .finally(() => {
        if (isMounted) setIsCheckingVerification(false);
      });

    return () => {
      isMounted = false;
    };
  }, [location.pathname, lastCompanyNotificationAt]);

  const handleLogout = () => {
    logout();
    navigate("/recruiter/login");
  };

  const isVerified = verificationInfo?.verificationStatus === "APPROVED";

  useEffect(() => {
    if (
      !isCheckingVerification &&
      !isVerified &&
      location.pathname !== "/recruiter/verification"
    ) {
      navigate("/recruiter/verification", { replace: true });
    }
  }, [isCheckingVerification, isVerified, location.pathname, navigate]);

  const companyName =
    companyInfo?.companyName ||
    companyInfo?.name ||
    verificationInfo?.companyName ||
    user?.companyName;

  const getBreadcrumbs = () => {
    const path = location.pathname;
    if (path === "/recruiter/dashboard") return [{ label: "Tổng quan", to: "/recruiter/dashboard" }];
    if (path === "/recruiter/jobs/create") return [{ label: "Tin tuyển dụng", to: "/recruiter/jobs" }, { label: "Đăng tin mới" }];
    if (path.includes("/recruiter/jobs/") && path.includes("/edit")) return [{ label: "Tin tuyển dụng", to: "/recruiter/jobs" }, { label: "Chỉnh sửa tin" }];
    if (path.includes("/recruiter/jobs/") && path.includes("/candidates")) return [{ label: "Tin tuyển dụng", to: "/recruiter/jobs" }, { label: "Hồ sơ ứng viên" }];
    if (path.startsWith("/recruiter/jobs")) return [{ label: "Tin tuyển dụng", to: "/recruiter/jobs" }, { label: "Danh sách tin" }];
    if (path === "/recruiter/applications") return [{ label: "Tuyển dụng (ATS)", to: "/recruiter/applications" }, { label: "Danh sách hồ sơ" }];
    if (path === "/recruiter/analytics") return [{ label: "Thống kê", to: "/recruiter/analytics" }, { label: "Báo cáo tuyển dụng" }];
    if (path === "/recruiter/company") return [{ label: "Doanh nghiệp", to: "/recruiter/company" }, { label: "Thông tin công ty" }];
    if (path === "/recruiter/verification") return [{ label: "Doanh nghiệp", to: "/recruiter/company" }, { label: "Xác thực công ty" }];
    if (path === "/recruiter/notifications") return [{ label: "Thông báo" }];
    return [{ label: "Nhà tuyển dụng", to: "/recruiter" }];
  };

  const breadcrumbs = getBreadcrumbs();
  const initials = getInitials(user?.fullName || "Recruiter");

  return (
    <div className="min-h-screen bg-[#F4F7F9] flex flex-col font-sans text-[#152329] antialiased">
      {/* Top Navbar — Nordic Petrol đậm đồng bộ AppHeader */}
      <header className="bg-[#003B4C] border-b border-white/10 sticky top-0 z-40 h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          {/* Mobile hamburger button */}
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
            className="lg:hidden w-9 h-9 rounded-[4px] inline-flex items-center justify-center text-white/90 hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Mở menu quản lý"
          >
            {mobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          {/* Logo & Portal label */}
          <Link to="/recruiter/dashboard" className="flex items-center gap-2.5 shrink-0 hover:opacity-95 transition-opacity">
            <img src={logo} alt="Jobloria" className="h-8 sm:h-9 w-auto object-contain" />
            <span className="hidden sm:inline-block px-2 py-0.5 rounded-[4px] bg-white/10 border border-white/15 text-[#CBE0E7] text-[11px] font-semibold uppercase tracking-wide">
              Recruiter
            </span>
          </Link>

          {/* Tên công ty hiện tại */}
          <div className="hidden md:flex items-center gap-2 pl-4 ml-2 border-l border-white/15 min-w-0">
            {companyName ? (
              <span
                className="text-[14px] font-semibold text-white truncate max-w-[260px]"
                title={companyName}
              >
                {companyName}
              </span>
            ) : isLoadingCompany || isCheckingVerification ? (
              <span className="inline-block h-4 w-32 bg-white/20 animate-pulse rounded-[4px]" />
            ) : (
              <Link
                to="/recruiter/company"
                className="text-[13px] font-medium text-[#F6B458] hover:underline truncate"
                title="Nhấn để thiết lập hồ sơ công ty"
              >
                Chưa đặt tên công ty
              </Link>
            )}
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <Link
            to="/recruiter"
            className="h-9 px-3 rounded-[4px] border border-white/20 bg-white/5 hover:bg-white/15 text-white text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors"
            title="Quay về trang chủ Nhà tuyển dụng"
          >
            <Home className="w-3.5 h-3.5 text-[#CBE0E7]" />
            <span className="hidden sm:inline">Trang chủ tuyển dụng</span>
          </Link>

          <Link
            to="/jobs"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden md:inline-flex items-center gap-1.5 h-9 px-3 rounded-[4px] text-[13px] font-medium text-[#CBE0E7] hover:text-white hover:bg-white/10 transition-colors"
          >
            <span>Cổng việc làm</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>

          <NotificationBell variant="dark" viewAllPath="/recruiter/notifications" />

          {/* User Profile Dropdown */}
          <div className="relative" ref={userMenuRef}>
            <button
              type="button"
              onClick={() => setUserMenuOpen((prev) => !prev)}
              className={`h-10 pl-1.5 pr-2.5 rounded-[4px] inline-flex items-center gap-2 transition-colors cursor-pointer ${
                userMenuOpen ? "bg-white/15" : "hover:bg-white/10"
              }`}
              aria-expanded={userMenuOpen}
            >
              <span className="w-8 h-8 rounded-full bg-[#005F78] border border-white/20 text-white text-[12px] font-semibold inline-flex items-center justify-center select-none">
                {initials}
              </span>
              <span className="hidden sm:inline-block text-[13px] font-medium text-white text-left max-w-[130px] truncate">
                {user?.fullName || "Nhà tuyển dụng"}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[#CBE0E7] transition-transform duration-150 ${
                  userMenuOpen ? "rotate-180 text-white" : ""
                }`}
              />
            </button>

            {userMenuOpen && (
              <div
                className="absolute right-0 mt-2 w-60 bg-white rounded-[4px] border border-[#D5E2E7] shadow-float py-1 z-50"
                onClick={() => setUserMenuOpen(false)}
              >
                <div className="px-4 py-3 border-b border-[#E5E9F0]">
                  <p className="font-semibold text-[14px] text-[#152329] truncate">
                    {user?.fullName || "Nhà tuyển dụng"}
                  </p>
                  <p className="text-[12px] text-[#6A7C85] truncate mt-0.5">
                    {user?.email || ""}
                  </p>
                  <span className="inline-flex items-center gap-1.5 mt-1.5 px-2 py-0.5 rounded-[4px] bg-[#F7FAFB] border border-[#D5E2E7] text-[11px] font-medium text-[#152329] max-w-full truncate">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#005F78] shrink-0" />
                    <span className="truncate">{companyName || "Doanh nghiệp"}</span>
                  </span>
                </div>

                <div className="py-1">
                  <Link
                    to="/recruiter/company"
                    className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-[#465860] hover:bg-[#EFF6F8] hover:text-[#005F78] transition-colors"
                  >
                    <Building2 className="w-4 h-4 text-[#6A7C85]" />
                    <span>Thông tin công ty</span>
                  </Link>
                  <Link
                    to="/recruiter/verification"
                    className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-[#465860] hover:bg-[#EFF6F8] hover:text-[#005F78] transition-colors"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#6A7C85]" />
                    <span>Xác thực công ty</span>
                  </Link>
                  <Link
                    to="/settings"
                    className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-[#465860] hover:bg-[#EFF6F8] hover:text-[#005F78] transition-colors"
                  >
                    <Settings className="w-4 h-4 text-[#6A7C85]" />
                    <span>Cài đặt tài khoản</span>
                  </Link>
                </div>

                <div className="border-t border-[#E5E9F0] pt-1">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-[#C83E2B] hover:bg-[#F7FAFB] transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Đăng xuất</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Body Container with Left Sidebar & Main Content */}
      <div className="flex-1 flex w-full">
        {/* Backdrop for Mobile Sidebar */}
        {mobileSidebarOpen && (
          <div
            className="fixed inset-0 bg-[#00222C]/50 z-30 lg:hidden"
            onClick={() => setMobileSidebarOpen(false)}
          />
        )}

        {/* Sidebar */}
        <aside
          className={`fixed lg:sticky top-16 left-0 z-30 w-[264px] shrink-0 h-[calc(100vh-4rem)] bg-white border-r border-[#D5E2E7] flex flex-col justify-between transition-transform duration-200 ease-in-out ${
            mobileSidebarOpen ? "translate-x-0 shadow-float" : "-translate-x-full lg:translate-x-0"
          }`}
        >
          <div className="p-3 space-y-1 overflow-y-auto flex-1">
            <div className="px-3 py-2 text-[11px] font-semibold text-[#6A7C85] uppercase tracking-wider">
              Menu quản lý
            </div>

            <nav className="space-y-0.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isLocked =
                  !isCheckingVerification &&
                  !isVerified &&
                  item.to !== "/recruiter/verification";

                const isCurrentActive =
                  item.to === "/recruiter/jobs"
                    ? location.pathname === "/recruiter/jobs" ||
                      (location.pathname.startsWith("/recruiter/jobs/") &&
                        !location.pathname.startsWith("/recruiter/jobs/create"))
                    : item.to === "/recruiter/jobs/create"
                    ? location.pathname === "/recruiter/jobs/create"
                    : item.to === "/recruiter/dashboard"
                    ? location.pathname === "/recruiter/dashboard"
                    : location.pathname === item.to || location.pathname.startsWith(item.to);

                if (isLocked) {
                  return null;
                }

                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`relative flex items-center justify-between px-3 py-2.5 rounded-[4px] text-[13px] transition-colors group ${
                      isCurrentActive
                        ? "bg-[#EFF6F8] text-[#005F78] font-semibold"
                        : "text-[#465860] font-medium hover:text-[#152329] hover:bg-[#F7FAFB]"
                    }`}
                  >
                    {isCurrentActive && (
                      <motion.div
                        layoutId="recruiterSidebarIndicator"
                        className="absolute left-0 top-1.5 bottom-1.5 w-[3px] bg-[#005F78]"
                        transition={{ type: "spring", stiffness: 500, damping: 35 }}
                      />
                    )}

                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 transition-colors ${
                          isCurrentActive
                            ? "text-[#005F78]"
                            : "text-[#6A7C85] group-hover:text-[#005F78]"
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </div>

                    {(item.badge || (item.isNotifications && unreadCount > 0)) && (
                      <span className="px-1.5 py-0.5 rounded-[4px] text-[11px] font-semibold tabular-nums bg-[#C83E2B] text-white leading-none">
                        {item.isNotifications
                          ? unreadCount > 99
                            ? "99+"
                            : unreadCount
                          : item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Bottom Sidebar Verification Card */}
          <div className="p-3 border-t border-[#E5E9F0] bg-[#FAFBFD]">
            <div className="bg-white p-3.5 rounded-[4px] border border-[#D5E2E7] space-y-2.5">
              <div className="flex items-center gap-2 text-[13px] font-semibold text-[#152329]">
                <ShieldCheck className="w-4 h-4 text-[#005F78] shrink-0" />
                <span>Xác thực doanh nghiệp</span>
              </div>
              <p className="text-[12px] text-[#6A7C85] leading-relaxed">
                Doanh nghiệp đã xác thực có thể đăng tin và quản lý ứng viên không giới hạn.
              </p>
              <Link
                to="/recruiter/verification"
                className="w-full h-8 px-3 rounded-[4px] border border-[#005F78] bg-white text-[#005F78] hover:bg-[#005F78] hover:text-white text-[12px] font-semibold inline-flex items-center justify-center transition-colors"
              >
                Kiểm tra hồ sơ
              </Link>
            </div>
          </div>
        </aside>

        {/* Main Content Area — rộng thoáng, tận dụng màn hình */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-7">
          <div className="max-w-[1384px] w-full mx-auto flex flex-col space-y-5">
            {/* Breadcrumb Navigation */}
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] text-[#6A7C85]">
              <Link to="/recruiter/dashboard" className="hover:text-[#005F78] transition-colors">
                Recruiter
              </Link>
              {breadcrumbs.map((crumb, idx) => (
                <React.Fragment key={idx}>
                  <ChevronRight className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                  {crumb.to ? (
                    <Link to={crumb.to} className="hover:text-[#005F78] transition-colors">
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="font-semibold text-[#152329]">{crumb.label}</span>
                  )}
                </React.Fragment>
              ))}
            </nav>

            {/* Dynamic Page Outlet */}
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16, ease: "easeOut" }}
                className="flex-1"
              >
                <ErrorBoundary>
                  <Outlet />
                </ErrorBoundary>
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>
    </div>
  );
};

export default RecruiterDashboardLayout;
