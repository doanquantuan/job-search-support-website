import { Link } from "react-router-dom";
import { LayoutDashboard, Building2, ShieldCheck, User, FileText, Briefcase, Bookmark, Settings } from "lucide-react";

const candidateLinks = [
  { to: "/profile", icon: User, label: "Hồ sơ cá nhân" },
  { to: "/cvs", icon: FileText, label: "CV của tôi" },
  { to: "/my-applications", icon: Briefcase, label: "Việc làm đã ứng tuyển" },
  { to: "/saved", icon: Bookmark, label: "Việc làm đã lưu" },
];
const companyLinks = [
  { to: "/recruiter/company", icon: Building2, label: "Thông tin công ty" },
  { to: "/recruiter/verification", icon: ShieldCheck, label: "Xác thực công ty" },
];
const accountSettings = { to: "/settings", icon: Settings, label: "Cài đặt tài khoản" };
const followedCompanies = { to: "/companies/following", icon: Building2, label: "Công ty đang theo dõi" };

const publicMenu = {
  candidate: [...candidateLinks, followedCompanies],
  recruiter: [{ to: "/recruiter/dashboard", icon: LayoutDashboard, label: "Quản trị tuyển dụng" }, ...companyLinks, { to: "/profile", icon: User, label: "Hồ sơ tài khoản" }],
};
const recruiterMenu = {
  candidate: [...candidateLinks, accountSettings],
  recruiter: [{ to: "/recruiter/dashboard", icon: LayoutDashboard, label: "Bảng quản trị tuyển dụng" }, ...companyLinks, { to: "/profile", icon: User, label: "Hồ sơ nhà tuyển dụng" }, accountSettings],
};

export function HeaderAccountLinks({ isRecruiter, recruiterHeader = false, onSelect }) {
  const menu = recruiterHeader ? recruiterMenu : publicMenu;
  const iconClassName = recruiterHeader ? "w-4 h-4 text-[#4F616A]" : "w-4 h-4 text-[#6A7C85]";

  return (
    <div className="py-1">
      {(isRecruiter ? menu.recruiter : menu.candidate).map(({ to, icon: Icon, label }) => (
        <Link
          key={to}
          to={to}
          onClick={onSelect}
          className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-[#465860] hover:bg-[#EFF6F8] hover:text-[#005F78] transition-colors"
        >
          <Icon className={iconClassName} />
          <span>{label}</span>
        </Link>
      ))}
    </div>
  );
}
