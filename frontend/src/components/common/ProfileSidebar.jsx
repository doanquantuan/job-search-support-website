import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  User,
  FileText,
  Briefcase,
  Bookmark,
  Bell,
  Building2,
  Lock,
  LogOut,
} from "lucide-react";
import { useAuthStore } from "../../store/useAuthStore";
import { useNotificationStore } from "@/store/useNotificationStore";
import { useJobStore } from "@/store/useJobStore";
import { useCompanyStore } from "@/store/useCompanyStore";
import { profileService } from "../../features/profile/services/profile.service";
import { cvService } from "../../features/profile/services/cv.service";

export const ProfileSidebar = ({
  profileData = null,
  cvCount: externalCvCount = null,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuthStore();
  const unreadCount = useNotificationStore((state) => state.unreadCount);
  const savedJobIds = useJobStore((state) => state.savedJobIds);
  const followedCompanyIds = useCompanyStore((state) => state.followedCompanyIds);

  const [cvCount, setCvCount] = useState(externalCvCount ?? 0);
  const [allowSearch, setAllowSearch] = useState(true);

  useEffect(() => {
    if (profileData?.jobSearchStatus) {
      setAllowSearch(profileData.jobSearchStatus !== "NOT_LOOKING");
    }
  }, [profileData]);

  useEffect(() => {
    if (externalCvCount !== null && externalCvCount !== undefined) {
      setCvCount(externalCvCount);
    } else {
      cvService
        .getCvs()
        .then((data) => {
          if (Array.isArray(data)) setCvCount(data.length);
        })
        .catch(() => {});
    }
  }, [externalCvCount]);

  useEffect(() => {
    if (!profileData) {
      profileService
        .getJobSeekerMe()
        .then((res) => {
          if (res?.jobSearchStatus) {
            setAllowSearch(res.jobSearchStatus !== "NOT_LOOKING");
          }
        })
        .catch(() => {});
    }
  }, [profileData]);

  const handleToggleAllowSearch = async () => {
    const nextState = !allowSearch;
    setAllowSearch(nextState);
    try {
      await profileService.updateJobSeekerMe({
        jobSearchStatus: nextState ? "LOOKING" : "NOT_LOOKING",
      });
    } catch {
      setAllowSearch(!nextState);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navSections = [
    {
      title: "Cá nhân",
      items: [
        { key: "profile", label: "Hồ sơ cá nhân", icon: User, path: "/profile", badge: null },
        { key: "cvs", label: "CV của tôi", icon: FileText, path: "/cvs", badge: cvCount > 0 ? cvCount : null },
      ],
    },
    {
      title: "Tìm việc",
      items: [
        { key: "my-jobs", label: "Đơn của tôi", icon: Briefcase, path: "/my-applications", badge: null },
        { key: "saved-jobs", label: "Việc làm đã lưu", icon: Bookmark, path: "/saved", badge: savedJobIds?.length > 0 ? savedJobIds.length : null },
        { key: "job-alerts", label: "Thông báo việc làm", icon: Bell, path: "/jobs/alerts", badge: unreadCount > 0 ? unreadCount : null },
        { key: "following-companies", label: "Công ty theo dõi", icon: Building2, path: "/companies/following", badge: followedCompanyIds?.length > 0 ? followedCompanyIds.length : null },
      ],
    },
    {
      title: "Pháp lý",
      items: [
        { key: "privacy", label: "Chính sách bảo mật", icon: Lock, path: "/privacy", badge: null },
      ],
    },
  ];

  return (
    <aside className="w-full lg:w-64 flex-shrink-0 bg-surface rounded-surface border border-line p-4 space-y-5 self-start">
      <nav className="space-y-4">
        {navSections.map((section) => (
          <div key={section.title} className="space-y-1">
            <h3 className="text-[12px] font-semibold text-ink-faint px-2.5 mb-1.5">
              {section.title}
            </h3>

            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  location.pathname === item.path ||
                  (item.path !== "/" && location.pathname.startsWith(item.path));

                return (
                  <li key={item.key}>
                    <button
                      type="button"
                      onClick={() => navigate(item.path)}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-control text-[13px] transition-colors cursor-pointer ${
                        isActive
                          ? "bg-petrol-50 text-petrol-700 font-semibold"
                          : "text-ink-soft hover:bg-mist hover:text-ink font-medium"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`w-4 h-4 flex-shrink-0 ${
                            isActive ? "text-petrol-700" : "text-ink-faint"
                          }`}
                          aria-hidden="true"
                        />
                        <span className="truncate">{item.label}</span>
                      </div>

                      {item.badge !== null && item.badge !== undefined && (
                        <span
                          className={`text-[12px] px-1.5 py-0.5 rounded-tag tabular-nums ${
                            isActive
                              ? "bg-petrol-100 text-petrol-700 font-semibold"
                              : "bg-mist border border-line text-ink-soft"
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Recruiter Search Toggle */}
      <div className="rounded-control border border-line p-3 bg-mist space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12px] font-medium text-ink">
            Cho phép NTD tìm thấy
          </span>
          <input
            type="checkbox"
            checked={allowSearch}
            onChange={handleToggleAllowSearch}
            className="toggle toggle-sm"
          />
        </div>
        <p className="text-[11px] text-ink-faint leading-relaxed">
          {allowSearch
            ? "Hồ sơ đang ở trạng thái sẵn sàng nhận lời mời."
            : "Đang tắt hiển thị với nhà tuyển dụng."}
        </p>
      </div>

      {/* Logout */}
      <div className="pt-2 border-t border-line">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[6px] text-[13px] font-medium text-status-rejected hover:bg-paper transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Đăng xuất</span>
        </button>
      </div>
    </aside>
  );
};

export default ProfileSidebar;
