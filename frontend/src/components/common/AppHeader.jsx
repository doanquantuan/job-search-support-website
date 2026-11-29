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
  Menu,
  X,
} from "lucide-react";
import { useAuthStore } from "../../store/useAuthStore";
import { getInitials } from "@/lib/utils";
import { NotificationBell } from "@/features/notification/components/NotificationBell";
import { Button } from "@/components/ui";

const BROWSE_TECH = [
  "React",
  "Node.js",
  "Java",
  "Python",
  "TypeScript",
  "DevOps",
  "QA / Tester",
  "Mobile",
];

const BROWSE_CITIES = [
  { label: "TP. Hồ Chí Minh", value: "Hồ Chí Minh" },
  { label: "Hà Nội", value: "Hà Nội" },
  { label: "Đà Nẵng", value: "Đà Nẵng" },
  { label: "Cần Thơ", value: "Cần Thơ" },
  { label: "Hải Phòng", value: "Hải Phòng" },
  { label: "Từ xa (Remote)", keyword: "Remote" },
];

const BROWSE_LEVELS = [
  { label: "Thực tập / Fresher", keyword: "Fresher" },
  { label: "Junior", keyword: "Junior" },
  { label: "Middle", keyword: "Middle" },
  { label: "Senior", keyword: "Senior" },
  { label: "Tech Lead / Manager", keyword: "Lead" },
];

const NOTICE_STORAGE_KEY = "jobloria_scam_notice_dismissed_v1";

export const AppHeader = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const isRecruiter = user?.role === "RECRUITER";

  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [browseOpen, setBrowseOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [noticeVisible, setNoticeVisible] = useState(() => {
    try {
      return localStorage.getItem(NOTICE_STORAGE_KEY) !== "1";
    } catch {
      return true;
    }
  });

  const userMenuRef = useRef(null);
  const browseRef = useRef(null);

  useEffect(() => {
    setAvatarError(false);
  }, [user?.avatar]);

  useEffect(() => {
    setBrowseOpen(false);
    setUserMenuOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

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
    const handleMouseDown = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
      if (browseRef.current && !browseRef.current.contains(e.target)) {
        setBrowseOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setUserMenuOpen(false);
        setBrowseOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const dismissNotice = () => {
    setNoticeVisible(false);
    try {
      localStorage.setItem(NOTICE_STORAGE_KEY, "1");
    } catch {
      // ignore storage errors
    }
  };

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

  const navLinkClass = (active) =>
    `text-[14px] py-1 border-b-2 transition-colors duration-150 ${
      active
        ? "border-petrol-700 text-ink font-semibold"
        : "border-transparent text-ink-soft hover:text-ink font-medium"
    }`;

  return (
    <>
      {noticeVisible && (
        <div className="bg-saffron-100 text-[#7A4E00] border-b border-line">
          <div className="max-w-page mx-auto px-4 md:px-6 xl:px-8 min-h-[36px] py-1.5 flex items-center justify-between gap-3 text-[13px]">
            <p className="leading-snug">
              Jobloria không thu phí ứng viên. Cẩn trọng với tin tuyển dụng yêu cầu chuyển tiền.
            </p>
            <button
              type="button"
              onClick={dismissNotice}
              aria-label="Đóng thông báo cảnh báo"
              className="p-1 text-[#7A4E00] hover:text-ink cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <header className="h-[60px] bg-surface border-b border-line sticky top-0 z-40">
        <div className="max-w-page mx-auto px-4 md:px-6 xl:px-8 h-full flex items-center justify-between gap-4">
          {/* Trái: Logo chữ Jobloria + Điều hướng chính */}
          <div className="flex items-center gap-7">
            <Link
              to="/"
              className="inline-flex items-baseline text-[20px] font-bold tracking-tight shrink-0"
              aria-label="Jobloria — Trang chủ"
            >
              <span className="text-ink">Job</span>
              <span className="text-petrol-700">loria</span>
            </Link>

            <nav className="hidden md:flex items-center gap-6" aria-label="Điều hướng chính">
              <Link
                to="/jobs"
                className={navLinkClass(location.pathname.startsWith("/jobs"))}
              >
                Việc làm
              </Link>
              <Link
                to="/companies"
                className={navLinkClass(location.pathname.startsWith("/companies"))}
              >
                Công ty
              </Link>
              {user && !isRecruiter && (
                <Link
                  to="/my-applications"
                  className={navLinkClass(location.pathname.startsWith("/my-applications"))}
                >
                  Đơn của tôi
                </Link>
              )}

              {/* Menu Duyệt theo ▾ */}
              <div className="relative" ref={browseRef}>
                <button
                  type="button"
                  onClick={() => setBrowseOpen((v) => !v)}
                  aria-expanded={browseOpen}
                  className="inline-flex items-center gap-1 text-[14px] font-medium text-ink-soft hover:text-ink py-1 transition-colors cursor-pointer"
                >
                  <span>Duyệt theo</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-150 ${
                      browseOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {browseOpen && (
                  <div className="absolute left-0 top-full mt-2 w-[540px] bg-surface border border-line rounded-surface shadow-pop p-5 z-50 grid grid-cols-3 gap-6">
                    <div>
                      <p className="text-[13px] font-semibold text-ink mb-2.5">Công nghệ</p>
                      <ul className="space-y-1.5">
                        {BROWSE_TECH.map((tech) => (
                          <li key={tech}>
                            <Link
                              to={`/jobs?keyword=${encodeURIComponent(tech)}`}
                              onClick={() => setBrowseOpen(false)}
                              className="text-[13px] text-ink-soft hover:text-petrol-700 block py-0.5"
                            >
                              {tech}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <p className="text-[13px] font-semibold text-ink mb-2.5">Thành phố</p>
                      <ul className="space-y-1.5">
                        {BROWSE_CITIES.map((city) => (
                          <li key={city.label}>
                            <Link
                              to={
                                city.value
                                  ? `/jobs?location=${encodeURIComponent(city.value)}`
                                  : `/jobs?keyword=${encodeURIComponent(city.keyword)}`
                              }
                              onClick={() => setBrowseOpen(false)}
                              className="text-[13px] text-ink-soft hover:text-petrol-700 block py-0.5"
                            >
                              {city.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <p className="text-[13px] font-semibold text-ink mb-2.5">Cấp bậc</p>
                      <ul className="space-y-1.5">
                        {BROWSE_LEVELS.map((lv) => (
                          <li key={lv.label}>
                            <Link
                              to={`/jobs?keyword=${encodeURIComponent(lv.keyword)}`}
                              onClick={() => setBrowseOpen(false)}
                              className="text-[13px] text-ink-soft hover:text-petrol-700 block py-0.5"
                            >
                              {lv.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            </nav>
          </div>

          {/* Phải: Thông báo, Tài khoản / Đăng nhập, Nhà tuyển dụng */}
          <div className="flex items-center gap-2.5">
            {user ? (
              <>
                <NotificationBell />

                <div className="relative" ref={userMenuRef}>
                  <button
                    type="button"
                    onClick={() => setUserMenuOpen((v) => !v)}
                    className="h-10 px-2 rounded-control hover:bg-mist flex items-center gap-2 transition-colors cursor-pointer"
                    aria-expanded={userMenuOpen}
                    title="Tài khoản"
                  >
                    {user?.avatar && !avatarError ? (
                      <img
                        src={user.avatar}
                        alt={user.fullName || "Ảnh đại diện"}
                        referrerPolicy="no-referrer"
                        className="w-7 h-7 rounded-full object-cover border border-line"
                        onError={() => setAvatarError(true)}
                      />
                    ) : (
                      <span className="w-7 h-7 rounded-full bg-petrol-700 text-white text-[12px] font-semibold flex items-center justify-center select-none">
                        {initials}
                      </span>
                    )}
                    <span className="hidden sm:inline text-[13px] font-medium text-ink max-w-[130px] truncate">
                      {user?.fullName || "Tài khoản"}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-ink-soft transition-transform duration-150 ${
                        userMenuOpen ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {userMenuOpen && (
                    <div className="absolute top-full right-0 mt-1.5 w-60 bg-surface rounded-surface border border-line shadow-pop py-1 z-50">
                      <div className="px-3.5 py-2.5 border-b border-line">
                        <p className="text-[13px] font-semibold text-ink truncate">
                          {user?.fullName || "Người dùng"}
                        </p>
                        <p className="text-[12px] text-ink-soft truncate mt-0.5">
                          {user?.email || ""}
                        </p>
                      </div>

                      <div className="py-1">
                        {isRecruiter ? (
                          <>
                            <Link
                              to="/recruiter/dashboard"
                              onClick={() => setUserMenuOpen(false)}
                              className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-ink hover:bg-mist"
                            >
                              <LayoutDashboard className="w-4 h-4 text-ink-soft" aria-hidden="true" />
                              <span>Quản trị tuyển dụng</span>
                            </Link>
                            <Link
                              to="/recruiter/company"
                              onClick={() => setUserMenuOpen(false)}
                              className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-ink hover:bg-mist"
                            >
                              <Building2 className="w-4 h-4 text-ink-soft" aria-hidden="true" />
                              <span>Thông tin công ty</span>
                            </Link>
                            <Link
                              to="/recruiter/verification"
                              onClick={() => setUserMenuOpen(false)}
                              className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-ink hover:bg-mist"
                            >
                              <ShieldCheck className="w-4 h-4 text-ink-soft" aria-hidden="true" />
                              <span>Xác thực công ty</span>
                            </Link>
                            <Link
                              to="/profile"
                              onClick={() => setUserMenuOpen(false)}
                              className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-ink hover:bg-mist"
                            >
                              <User className="w-4 h-4 text-ink-soft" aria-hidden="true" />
                              <span>Hồ sơ tài khoản</span>
                            </Link>
                          </>
                        ) : (
                          <>
                            <Link
                              to="/profile"
                              onClick={() => setUserMenuOpen(false)}
                              className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-ink hover:bg-mist"
                            >
                              <User className="w-4 h-4 text-ink-soft" aria-hidden="true" />
                              <span>Hồ sơ cá nhân</span>
                            </Link>
                            <Link
                              to="/cvs"
                              onClick={() => setUserMenuOpen(false)}
                              className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-ink hover:bg-mist"
                            >
                              <FileText className="w-4 h-4 text-ink-soft" aria-hidden="true" />
                              <span>CV của tôi</span>
                            </Link>
                            <Link
                              to="/my-applications"
                              onClick={() => setUserMenuOpen(false)}
                              className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-ink hover:bg-mist"
                            >
                              <Briefcase className="w-4 h-4 text-ink-soft" aria-hidden="true" />
                              <span>Đơn của tôi</span>
                            </Link>
                            <Link
                              to="/saved"
                              onClick={() => setUserMenuOpen(false)}
                              className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-ink hover:bg-mist"
                            >
                              <Bookmark className="w-4 h-4 text-ink-soft" aria-hidden="true" />
                              <span>Việc làm đã lưu</span>
                            </Link>
                            <Link
                              to="/companies/following"
                              onClick={() => setUserMenuOpen(false)}
                              className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-ink hover:bg-mist"
                            >
                              <Building2 className="w-4 h-4 text-ink-soft" aria-hidden="true" />
                              <span>Công ty đang theo dõi</span>
                            </Link>
                          </>
                        )}
                      </div>

                      <div className="border-t border-line pt-1">
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-danger hover:bg-danger-bg cursor-pointer"
                        >
                          <LogOut className="w-4 h-4" aria-hidden="true" />
                          <span>Đăng xuất</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  to="/login"
                  className="h-9 px-3 rounded-control inline-flex items-center text-[13px] font-medium text-ink-soft hover:text-ink hover:bg-mist transition-colors"
                >
                  Đăng nhập
                </Link>
                <Link to="/register">
                  <Button variant="primary" size="sm">
                    Đăng ký
                  </Button>
                </Link>
              </div>
            )}

            <Button
              variant="secondary"
              size="sm"
              onClick={handleGoToRecruiter}
              className="hidden sm:inline-flex"
            >
              Nhà tuyển dụng
            </Button>

            {/* Nút menu mobile */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? "Đóng menu" : "Mở menu"}
              aria-expanded={mobileMenuOpen}
              className="md:hidden w-11 h-11 rounded-control flex items-center justify-center text-ink hover:bg-mist cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Drawer điều hướng mobile */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 top-[60px] z-40 bg-ink/30" onClick={() => setMobileMenuOpen(false)}>
          <div
            className="bg-surface border-b border-line p-5 space-y-5 shadow-pop max-h-[calc(100vh-60px)] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <nav className="flex flex-col gap-1" aria-label="Điều hướng di động">
              <Link to="/jobs" className="py-2.5 text-[15px] font-medium text-ink">
                Việc làm
              </Link>
              <Link to="/companies" className="py-2.5 text-[15px] font-medium text-ink">
                Công ty
              </Link>
              {user && !isRecruiter && (
                <Link to="/my-applications" className="py-2.5 text-[15px] font-medium text-ink">
                  Đơn của tôi
                </Link>
              )}
              <button
                type="button"
                onClick={handleGoToRecruiter}
                className="py-2.5 text-left text-[15px] font-medium text-petrol-700 cursor-pointer"
              >
                Dành cho Nhà tuyển dụng
              </button>
            </nav>

            {!user && (
              <div className="flex gap-2.5 pt-3 border-t border-line">
                <Link to="/login" className="flex-1">
                  <Button variant="secondary" className="w-full">
                    Đăng nhập
                  </Button>
                </Link>
                <Link to="/register" className="flex-1">
                  <Button variant="primary" className="w-full">
                    Đăng ký
                  </Button>
                </Link>
              </div>
            )}

            <div className="pt-3 border-t border-line space-y-3">
              <p className="text-[13px] font-semibold text-ink">Duyệt theo công nghệ</p>
              <div className="flex flex-wrap gap-2">
                {BROWSE_TECH.map((tech) => (
                  <Link
                    key={tech}
                    to={`/jobs?keyword=${encodeURIComponent(tech)}`}
                    className="px-2.5 py-1.5 rounded-tag border border-line text-[13px] text-ink-soft"
                  >
                    {tech}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default AppHeader;
