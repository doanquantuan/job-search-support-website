import React from "react";
import { Link } from "react-router-dom";

const FOOTER_CITIES = [
  { label: "TP. Hồ Chí Minh", to: "/jobs?location=H%E1%BB%93%20Ch%C3%AD%20Minh" },
  { label: "Hà Nội", to: "/jobs?location=H%C3%A0%20N%E1%BB%99i" },
  { label: "Đà Nẵng", to: "/jobs?location=%C4%90%C3%A0%20N%E1%BA%B5ng" },
  { label: "Cần Thơ", to: "/jobs?location=C%E1%BA%A7n%20Th%C6%A1" },
  { label: "Hải Phòng", to: "/jobs?location=H%E1%BA%A3i%20Ph%C3%B2ng" },
  { label: "Từ xa", to: "/jobs?keyword=Remote" },
];

const FOOTER_TECH = [
  "React",
  "Node.js",
  "Java",
  "Python",
  "DevOps",
  "QA/Tester",
  "Mobile",
  "Data",
];

export const AppFooter = () => {
  return (
    <footer className="bg-surface border-t border-line mt-auto">
      <div className="max-w-page mx-auto px-4 md:px-6 xl:px-8 py-12">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 pb-8 border-b border-line">
          {/* Cột 1: Jobloria */}
          <div>
            <p className="text-[14px] font-semibold text-ink mb-3">Jobloria</p>
            <ul className="space-y-2 text-[13px] text-ink-soft">
              <li>
                <Link to="/" className="hover:text-petrol-700 transition-colors">
                  Giới thiệu
                </Link>
              </li>
              <li>
                <Link to="/companies" className="hover:text-petrol-700 transition-colors">
                  Công ty IT
                </Link>
              </li>
              <li>
                <Link to="/jobs" className="hover:text-petrol-700 transition-colors">
                  Tìm việc làm
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-petrol-700 transition-colors">
                  Điều khoản sử dụng
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-petrol-700 transition-colors">
                  Chính sách bảo mật
                </Link>
              </li>
            </ul>
          </div>

          {/* Cột 2: Nhà tuyển dụng */}
          <div>
            <p className="text-[14px] font-semibold text-ink mb-3">Nhà tuyển dụng</p>
            <ul className="space-y-2 text-[13px] text-ink-soft">
              <li>
                <Link to="/recruiter" className="hover:text-petrol-700 transition-colors">
                  Đăng tin tuyển dụng
                </Link>
              </li>
              <li>
                <Link to="/recruiter/login" className="hover:text-petrol-700 transition-colors">
                  Quản lý ứng viên
                </Link>
              </li>
              <li>
                <Link to="/recruiter/register" className="hover:text-petrol-700 transition-colors">
                  Đăng ký tài khoản doanh nghiệp
                </Link>
              </li>
            </ul>
          </div>

          {/* Cột 3: Việc làm theo thành phố */}
          <div>
            <p className="text-[14px] font-semibold text-ink mb-3">
              Việc làm theo thành phố
            </p>
            <ul className="space-y-2 text-[13px] text-ink-soft">
              {FOOTER_CITIES.map((city) => (
                <li key={city.label}>
                  <Link to={city.to} className="hover:text-petrol-700 transition-colors">
                    {city.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Cột 4: Việc làm theo công nghệ */}
          <div>
            <p className="text-[14px] font-semibold text-ink mb-3">
              Việc làm theo công nghệ
            </p>
            <ul className="space-y-2 text-[13px] text-ink-soft">
              {FOOTER_TECH.map((tech) => (
                <li key={tech}>
                  <Link
                    to={`/jobs?keyword=${encodeURIComponent(tech)}`}
                    className="hover:text-petrol-700 transition-colors"
                  >
                    {tech}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[13px] text-ink-faint">
          <p>© 2026 Jobloria</p>
          <p>Việc làm công nghệ tại Việt Nam</p>
        </div>
      </div>
    </footer>
  );
};

export default AppFooter;
