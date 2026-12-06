import React, { useState, useRef, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Building2,
  ArrowLeft,
  User,
  ChevronDown,
  LogOut,
  Settings,
  LayoutDashboard,
  ShieldCheck,
  FileText,
  Briefcase,
  Bookmark,
} from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { getInitials } from "@/lib/utils";
import logo from "@/assets/logo.png";
import { NotificationBell } from "@/features/notification/components/NotificationBell";

export const RecruiterHeader = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();

  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const userMenuRef = useRef(null);

  const isRecruiter = user?.role === "RECRUITER";
  const initials = getInitials(user?.fullName);

  useEffect(() => {
    setAvatarError(false);
  }, [user?.avatar]);

  useEffect(() => {
    const handler = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleLogout = async () => {
    setUserMenuOpen(false);
    await logout();
    navigate("/recruiter");
  };

  const scrollToSection = (sectionId) => {
    if (location.pathname === "/recruiter") {
      const element = document.getElementById(sectionId);
      if (element) {
        element.scrollIntoView({ behavior: "smooth" });
        return;
      }
    }
    navigate(`/recruiter#${sectionId}`);
  };

  const isHomeActive = location.pathname === "/recruiter" && !location.hash;
  const isDashboardActive = location.pathname.startsWith("/recruiter/dashboard");

  return (
    <header className="bg-[#003B4C] border-b border-white/10 sticky top-0 z-40 font-sans">
      <div className="max-w-[1384px] w-full mx-auto px-4 sm:px-6 h-16 flex items-center gap-6">
        {/* Logo Jobloria đồng nhất với AppHeader */}
        <Link to="/recruiter" className="flex items-center gap-2.5 shrink-0 mr-1 hover:opacity-95 transition-opacity">
          <img src={logo} alt="Jobloria" className="h-8 sm:h-9 w-auto object-contain" />
          <span className="hidden sm:inline-block px-2 py-0.5 rounded-[4px] bg-white/10 border border-white/15 text-[#CBE0E7] text-[11px] font-semibold uppercase tracking-wide">
            Doanh nghiệp
          </span>
        </Link>

        {/* Primary Nav */}
        <nav className="hidden md:flex items-center gap-1 flex-1 h-full">
          <Link
            to="/recruiter"
            className={`relative h-full inline-flex items-center px-3.5 text-[14px] transition-colors ${
              isHomeActive
                ? "text-white font-semibold"
                : "text-[#CBE0E7] hover:text-white font-medium"
            }`}
          >
            <span>Trang chủ</span>
            {isHomeActive && (
              <span className="absolute bottom-0 left-3 right-3 h-[2px] bg-[#D98218]" />
            )}
          </Link>

          {user && isRecruiter && (
            <Link
              to="/recruiter/dashboard"
              className={`relative h-full inline-flex items-center px-3.5 text-[14px] transition-colors ${
                isDashboardActive
                  ? "text-white font-semibold"
                  : "text-[#CBE0E7] hover:text-white font-medium"
              }`}
            >
              <span>Bảng quản trị</span>
              {isDashboardActive && (
                <span className="absolute bottom-0 left-3 right-3 h-[2px] bg-[#D98218]" />
              )}
            </Link>
          )}

          <button
            type="button"
            onClick={() => scrollToSection("solutions")}
            className="h-full inline-flex items-center px-3.5 text-[14px] font-medium text-[#CBE0E7] hover:text-white transition-colors cursor-pointer"
          >
            <span>Giải pháp</span>
          </button>

          <button
            type="button"
            onClick={() => scrollToSection("contact")}
            className="h-full inline-flex items-center px-3.5 text-[14px] font-medium text-[#CBE0E7] hover:text-white transition-colors cursor-pointer"
          >
            <span>Liên hệ</span>
          </button>
        </nav>

        {/* Right Section */}
        <div className="flex items-center gap-2.5 ml-auto">
          {user && <NotificationBell variant="dark" viewAllPath="/recruiter/notifications" />}

          {user ? (
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((v) => !v)}
                className={`h-10 pl-1.5 pr-2.5 rounded-[4px] inline-flex items-center gap-2 transition-colors cursor-pointer ${
                  userMenuOpen ? "bg-white/15" : "hover:bg-white/10"
                }`}
                aria-expanded={userMenuOpen}
                title="Menu nhà tuyển dụng"
              >
                {user?.avatar && !avatarError ? (
                  <img
                    src={user.avatar}
                    alt={user.fullName}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full object-cover ring-1 ring-white/25"
                    onError={() => setAvatarError(true)}
                  />
                ) : (
                  <span className="w-8 h-8 rounded-full bg-[#005F78] border border-white/20 text-white text-[12px] font-semibold inline-flex items-center justify-center select-none">
                    {initials}
                  </span>
                )}
                <span className="hidden lg:block text-[13px] font-medium text-white truncate max-w-[120px]">
                  {user?.fullName || "Nhà tuyển dụng"}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#CBE0E7] transition-transform duration-150 ${
                    userMenuOpen ? "rotate-180 text-white" : ""
                  }`}
                />
              </button>

              {userMenuOpen && (
                <div className="absolute top-full right-0 mt-2 w-64 bg-white rounded-[4px] border border-[#D5E2E7] shadow-float py-1 z-50">
                  <div className="px-4 py-3 border-b border-[#E5E9F0] flex items-center gap-3">
                    {user?.avatar && !avatarError ? (
                      <img
                        src={user.avatar}
                        alt={user.fullName}
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-full object-cover border border-[#D5E2E7] shrink-0"
                        onError={() => setAvatarError(true)}
                      />
                    ) : (
                      <span className="w-9 h-9 rounded-full bg-[#005F78] text-white text-[12px] font-semibold inline-flex items-center justify-center shrink-0">
                        {initials}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-semibold text-[#152329] truncate">
                        {user?.fullName || "Nhà tuyển dụng"}
                      </p>
                      <p className="text-[12px] text-[#6A7C85] truncate mt-0.5">
                        {user?.email || ""}
                      </p>
                      <span className="inline-flex items-center gap-1.5 mt-1 px-2 py-0.5 rounded-[4px] bg-[#F7FAFB] border border-[#D5E2E7] text-[11px] font-medium text-[#152329]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#005F78]" />
                        <span>{isRecruiter ? "Doanh nghiệp" : "Ứng viên"}</span>
                      </span>
                    </div>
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
                          <span>Bảng quản trị tuyển dụng</span>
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
                          <span>Hồ sơ nhà tuyển dụng</span>
                        </Link>
                        <Link
                          to="/settings"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-[#465860] hover:bg-[#EFF6F8] hover:text-[#005F78] transition-colors"
                        >
                          <Settings className="w-4 h-4 text-[#6A7C85]" />
                          <span>Cài đặt tài khoản</span>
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
                          to="/settings"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-[#465860] hover:bg-[#EFF6F8] hover:text-[#005F78] transition-colors"
                        >
                          <Settings className="w-4 h-4 text-[#6A7C85]" />
                          <span>Cài đặt tài khoản</span>
                        </Link>
                      </>
                    )}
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
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/recruiter/login"
                className="h-9 px-3.5 rounded-[4px] inline-flex items-center text-[13px] font-semibold text-white/90 hover:text-white hover:bg-white/10 transition-colors"
              >
                Đăng nhập
              </Link>
              <Link
                to="/recruiter/register"
                className="h-9 px-4 rounded-[4px] inline-flex items-center bg-[#D98218] hover:bg-[#BF6F0E] text-white text-[13px] font-semibold transition-colors"
              >
                Đăng ký
              </Link>
            </div>
          )}

          <div className="h-5 w-px bg-white/20 mx-0.5 hidden sm:block" />

          <Link
            to="/"
            className="h-9 px-3.5 rounded-[4px] border border-white/25 bg-white/10 hover:bg-white hover:text-[#003B4C] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0 group"
            title="Quay lại trang tìm việc làm dành cho Ứng viên"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#F6B458] group-hover:text-[#003B4C] group-hover:-translate-x-0.5 transition-transform" />
            <span className="hidden sm:inline">Dành cho Người tìm việc</span>
            <span className="sm:hidden">Tìm việc</span>
          </Link>
        </div>
      </div>
    </header>
  );
};

export default RecruiterHeader;
