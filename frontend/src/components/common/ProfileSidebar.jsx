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
      title: "Tài khoản",
      items: [
        { key: "profile", label: "Hồ sơ cá nhân", icon: User, path: "/profile", badge: null },
        { key: "cvs", label: "CV của tôi", icon: FileText, path: "/cvs", badge: cvCount > 0 ? cvCount : null },
      ],
    },
    {
      title: "Việc làm của tôi",
      items: [
        { key: "my-jobs", label: "Đơn của tôi", icon: Briefcase, path: "/my-applications", badge: null },
        { key: "saved-jobs", label: "Việc làm đã lưu", icon: Bookmark, path: "/saved", badge: savedJobIds?.length > 0 ? savedJobIds.length : null },
        { key: "job-alerts", label: "Thông báo việc làm", icon: Bell, path: "/jobs/alerts", badge: unreadCount > 0 ? unreadCount : null },
        { key: "following-companies", label: "Công ty theo dõi", icon: Building2, path: "/companies/following", badge: followedCompanyIds?.length > 0 ? followedCompanyIds.length : null },
      ],
    },
    {
      title: "Quy định",
      items: [
        { key: "privacy", label: "Chính sách bảo mật", icon: Lock, path: "/privacy", badge: null },
      ],
    },
  ];

  return (
    <aside className="w-full bg-white rounded-[4px] border border-[#D5E2E7] overflow-hidden self-start font-sans">
      <div className="bg-[#EFF6F8] px-5 py-3.5 border-b border-[#D5E2E7]">
        <span className="text-[16px] font-semibold text-[#152329]">
          Quản lý tài khoản
        </span>
      </div>

      <div className="p-4 space-y-5">
        <nav className="space-y-4">
          {navSections.map((section) => (
            <div key={section.title} className="space-y-1">
              <h3 className="text-[12px] font-semibold text-[#6A7C85] px-3 uppercase tracking-wider mb-1.5">
                {section.title}
              </h3>

              <ul className="space-y-1">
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
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-[4px] text-[14px] leading-[20px] transition-colors cursor-pointer ${
                          isActive
                            ? "bg-[#EFF6F8] text-[#005F78] font-semibold"
                            : "text-[#465860] hover:bg-[#F7FAFB] hover:text-[#005F78] font-medium"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={`w-[18px] h-[18px] flex-shrink-0 ${
                              isActive ? "text-[#005F78]" : "text-[#6A7C85]"
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </div>

                        {item.badge !== null && item.badge !== undefined && (
                          <span
                            className={`text-[12px] px-2 py-0.5 rounded-[4px] tabular-nums font-semibold ${
                              isActive
                                ? "bg-[#005F78] text-white"
                                : "bg-[#E5F2F6] text-[#005F78]"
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
        <div className="rounded-[4px] border border-[#D5E2E7] p-3.5 bg-[#F7FAFB] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-semibold text-[#152329]">
              Cho phép NTD tìm thấy
            </span>
            <input
              type="checkbox"
              checked={allowSearch}
              onChange={handleToggleAllowSearch}
              className="toggle toggle-primary toggle-sm"
            />
          </div>
          <p className="text-[12px] text-[#6A7C85] leading-relaxed">
            {allowSearch
              ? "Hồ sơ đang bật trạng thái sẵn sàng nhận lời mời."
              : "Đang tắt hiển thị với nhà tuyển dụng."}
          </p>
        </div>

        {/* Logout */}
        <div className="pt-2 border-t border-[#E5E9F0]">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[4px] text-[14px] font-medium text-[#C83E2B] hover:bg-red-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-[18px] h-[18px]" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>
    </aside>
  );
};

export default ProfileSidebar;
