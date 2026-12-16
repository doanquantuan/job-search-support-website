import React, { useState, useRef, useEffect } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import {
  ChevronDown,
  LogOut,
  User,
  FileText,
  Briefcase,
  Bookmark,
  Building2,
  LayoutDashboard,
  ShieldCheck,
} from "lucide-react";
import { useAuthStore } from "../../store/useAuthStore";
import { getInitials } from "@/lib/utils";
import { NotificationBell } from "@/features/notification/components/NotificationBell";
import logo from "@/assets/logo.png";

const NAV_ITEMS = [
  { label: "Việc làm", to: "/jobs" },
  { label: "Công ty", to: "/companies" },
];

export const AppHeader = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const isRecruiter = user?.role === "RECRUITER";

  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const userMenuRef = useRef(null);

  useEffect(() => {
    setAvatarError(false);
  }, [user?.avatar]);

  useEffect(() => {
    if (user && user.role === "JOB_SEEKER") {
      import("@/features/profile/services/profile.service")
        .then(({ profileService }) => profileService.getJobSeekerMe())
        .then((res) => {
          if (res?.avatar && res.avatar !== user.avatar) {
            useAuthStore.getState().updateUser?.({ avatar: res.avatar });
          }
        })
        .catch(() => {});

      import("@/store/useJobStore")
        .then(({ useJobStore }) => {
          useJobStore.getState().fetchSavedJobs?.();
        })
        .catch(() => {});

      import("@/store/useCompanyStore")
        .then(({ useCompanyStore }) => {
          useCompanyStore.getState().fetchFollowedCompanies?.();
        })
        .catch(() => {});
    }
  }, [user?.id]);

  useEffect(() => {
    const handler = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const handleGoToRecruiter = () => {
    if (user && user.role === "JOB_SEEKER") {
      logout();
    }
    navigate("/recruiter");
  };

  const initials = getInitials(user?.fullName);

  return (
    <header className="bg-[#003B4C] text-white sticky top-0 z-40 border-b border-white/10">
      <div className="max-w-[1384px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-6">
        {/* Left: Wordmark + Pill Nav (Xanh Than Chì #003B4C / #005F78 + Đỏ Gạch #D98218) */}
        <div className="flex items-center gap-6">
          <Link
            to="/"
            className="inline-flex items-center hover:opacity-90 transition-opacity shrink-0"
            aria-label="Jobloria - Trang chủ"
          >
            <img
              src={logo}
              alt="Jobloria"
              className="h-8 sm:h-9 w-auto object-contain"
            />
          </Link>

          <nav className="hidden md:flex items-center gap-2" aria-label="Điều hướng chính">
            {NAV_ITEMS.map(({ label, to }) => {
              const active = location.pathname.startsWith(to) && location.pathname !== "/jobs/match";
              return (
                <Link
                  key={to}
                  to={to}
                  className={`h-10 px-3.5 rounded-full inline-flex items-center text-[14px] font-medium transition-colors ${
                    active
                      ? "bg-[#005F78] text-white shadow-[inset_0_0.5px_8px_rgba(255,255,255,0.08)]"
                      : "text-slate-200 hover:bg-[#005F78]/80 hover:text-white"
                  }`}
                >
                  {label}
                </Link>
              );
            })}
            {!isRecruiter && (
              <Link
                to="/jobs/match"
                className={`h-10 px-3.5 rounded-full inline-flex items-center text-[14px] font-medium transition-colors ${
                  location.pathname === "/jobs/match"
                    ? "bg-[#005F78] text-white shadow-[inset_0_0.5px_8px_rgba(255,255,255,0.08)]"
                    : "text-slate-200 hover:bg-[#005F78]/80 hover:text-white"
                }`}
              >
                Tìm việc theo CV
              </Link>
            )}
          </nav>
        </div>

        {/* Right: Recruiter Pill + Notification + Account */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleGoToRecruiter}
            className="hidden sm:inline-flex items-center h-10 px-4 rounded-full border border-[#3D95AD] bg-transparent hover:bg-[#005F78] text-[14px] font-medium text-white transition-colors cursor-pointer"
          >
            Dành cho Nhà tuyển dụng
          </button>

          {user ? (
            <>
              <NotificationBell variant="dark" />

              <div className="relative" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((v) => !v)}
                  className="h-9 pl-1.5 pr-2.5 rounded-full bg-[#005F78] hover:bg-[#006D87] flex items-center gap-2 transition-colors cursor-pointer"
                  aria-expanded={userMenuOpen}
                  title="Tài khoản"
                >
                  {user?.avatar && !avatarError ? (
                    <img
                      src={user.avatar}
                      alt={user.fullName}
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 rounded-full object-cover border border-white/25"
                      onError={() => setAvatarError(true)}
                    />
                  ) : (
                    <span className="w-7 h-7 rounded-full bg-[#D98218] text-[#152329] text-[12px] font-semibold flex items-center justify-center select-none">
                      {initials}
                    </span>
                  )}
                  <span className="hidden sm:inline text-[13px] font-medium text-white max-w-[120px] truncate">
                    {user?.fullName || "Tài khoản"}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-300 transition-transform duration-150 ${
                      userMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {userMenuOpen && (
                  <div className="absolute top-full right-0 mt-2 w-60 bg-white text-[#152329] rounded-[4px] border border-[#D5E2E7] shadow-float py-1 z-50 font-sans">
                    <div className="px-3.5 py-2.5 border-b border-[#E5E9F0] bg-[#EFF6F8]">
                      <p className="text-[13px] font-semibold text-[#152329] truncate">
                        {user?.fullName || "Người dùng"}
                      </p>
                      <p className="text-[12px] text-[#6A7C85] truncate mt-0.5">
                        {user?.email || ""}
                      </p>
                    </div>

                    <div className="py-1">
                      {isRecruiter ? (
                        <>
                          <Link
                            to="/recruiter/dashboard"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-[#465860] hover:bg-[#EFF6F8] hover:text-[#005F78] transition-colors"
                          >
                            <LayoutDashboard className="w-4 h-4 text-[#6A7C85]" />
                            <span>Quản trị tuyển dụng</span>
                          </Link>
                          <Link
                            to="/recruiter/company"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-[#465860] hover:bg-[#EFF6F8] hover:text-[#005F78] transition-colors"
                          >
                            <Building2 className="w-4 h-4 text-[#6A7C85]" />
                            <span>Thông tin công ty</span>
                          </Link>
                          <Link
                            to="/recruiter/verification"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-[#465860] hover:bg-[#EFF6F8] hover:text-[#005F78] transition-colors"
                          >
                            <ShieldCheck className="w-4 h-4 text-[#6A7C85]" />
                            <span>Xác thực công ty</span>
                          </Link>
                          <Link
                            to="/profile"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-[#465860] hover:bg-[#EFF6F8] hover:text-[#005F78] transition-colors"
                          >
                            <User className="w-4 h-4 text-[#6A7C85]" />
                            <span>Hồ sơ tài khoản</span>
                          </Link>
                        </>
                      ) : (
                        <>
                          <Link
                            to="/profile"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-[#465860] hover:bg-[#EFF6F8] hover:text-[#005F78] transition-colors"
                          >
                            <User className="w-4 h-4 text-[#6A7C85]" />
                            <span>Hồ sơ cá nhân</span>
                          </Link>
                          <Link
                            to="/cvs"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-[#465860] hover:bg-[#EFF6F8] hover:text-[#005F78] transition-colors"
                          >
                            <FileText className="w-4 h-4 text-[#6A7C85]" />
                            <span>CV của tôi</span>
                          </Link>
                          <Link
                            to="/my-applications"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-[#465860] hover:bg-[#EFF6F8] hover:text-[#005F78] transition-colors"
                          >
                            <Briefcase className="w-4 h-4 text-[#6A7C85]" />
                            <span>Việc làm đã ứng tuyển</span>
                          </Link>
                          <Link
                            to="/saved"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-[#465860] hover:bg-[#EFF6F8] hover:text-[#005F78] transition-colors"
                          >
                            <Bookmark className="w-4 h-4 text-[#6A7C85]" />
                            <span>Việc làm đã lưu</span>
                          </Link>
                          <Link
                            to="/companies/following"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-[#465860] hover:bg-[#EFF6F8] hover:text-[#005F78] transition-colors"
                          >
                            <Building2 className="w-4 h-4 text-[#6A7C85]" />
                            <span>Công ty đang theo dõi</span>
                          </Link>
                        </>
                      )}
                    </div>

                    <div className="border-t border-[#E5E9F0] pt-1">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-[#C83E2B] hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Đăng xuất</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="h-9 px-3.5 rounded-full inline-flex items-center text-[14px] font-medium text-slate-200 hover:text-white hover:bg-[#005F78] transition-colors"
              >
                Đăng nhập
              </Link>
              <Link
                to="/register"
                className="h-9 px-4 rounded-full inline-flex items-center text-[14px] font-semibold bg-[#D98218] hover:bg-[#BF6F0E] text-[#152329] transition-colors"
              >
                Đăng ký
              </Link>
            </div>
          )}
        </div>
      </div>
      {!isRecruiter && (
        <nav className="px-4 sm:px-6 pb-2 md:hidden" aria-label="Tìm việc theo CV">
          <Link to="/jobs/match" aria-current={location.pathname === "/jobs/match" ? "page" : undefined}
            className="inline-flex items-center rounded-[4px] px-2 py-1.5 text-sm font-medium hover:bg-[#005F78] aria-[current=page]:bg-[#005F78]">
            Tìm việc theo CV
          </Link>
        </nav>
      )}
    </header>
  );
};

export default AppHeader;
