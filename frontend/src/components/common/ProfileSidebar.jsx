import { useState, useEffect } from "react";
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
import { cvService } from "../../features/profile/services/cv.service";

export const ProfileSidebar = ({
  cvCount: externalCvCount = null,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuthStore();
  const unreadCount = useNotificationStore((state) => state.unreadCount);
  const savedJobIds = useJobStore((state) => state.savedJobIds);
  const followedCompanyIds = useCompanyStore((state) => state.followedCompanyIds);

  const [cvCount, setCvCount] = useState(externalCvCount ?? 0);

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
        { key: "my-jobs", label: "Việc làm đã ứng tuyển", icon: Briefcase, path: "/my-applications", badge: null },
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
    <aside className="w-full bg-white rounded-[4px] border border-[#D5E2E7] p-3 self-start font-sans">
      <nav aria-label="Quản lý tài khoản" className="divide-y divide-[#EDF2F5]">
        {navSections.map((section, sectionIdx) => (
          <div
            key={section.title}
            className={sectionIdx === 0 ? "pb-3" : "py-3"}
          >
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#6A7C85] px-3 mb-1.5">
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
                      className={`relative w-full flex items-center justify-between px-3 py-2 rounded-[4px] text-[13.5px] leading-[20px] transition-colors cursor-pointer ${
                        isActive
                          ? "bg-[#EFF6F8] text-[#005F78] font-semibold"
                          : "text-[#465860] hover:bg-[#F7FAFB] hover:text-[#152329] font-medium"
                      }`}
                    >
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-r bg-[#005F78]"
                        />
                      )}

                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          strokeWidth={isActive ? 2 : 1.75}
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? "text-[#005F78]" : "text-[#6A7C85]"
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>

                      {item.badge !== null && item.badge !== undefined && (
                        <span
                          className={`text-[11px] min-w-[20px] h-5 px-1.5 rounded-full inline-flex items-center justify-center tabular-nums font-semibold ${
                            isActive
                              ? "bg-[#DCECF1] text-[#005F78]"
                              : "bg-[#F1F5F8] text-[#6A7C85]"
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

      <div className="pt-2.5 border-t border-[#EDF2F5]">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[4px] text-[13.5px] font-medium text-[#6A7C85] hover:text-[#C83E2B] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
        >
          <LogOut strokeWidth={1.75} className="w-4 h-4 shrink-0" />
          <span>Đăng xuất</span>
        </button>
      </div>
    </aside>
  );
};

export default ProfileSidebar;
