import React from "react";
import { Link } from "react-router-dom";
import logo from "@/assets/logo.png";

export const AppFooter = () => {
  return (
    <footer className="bg-[#00222C] text-[#9FC5D1] mt-auto border-t border-white/5">
      <div className="max-w-[1384px] mx-auto px-4 sm:px-6 pt-10 pb-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 pb-10 border-b border-white/10">
          <div className="col-span-2 md:col-span-1 space-y-3">
            <Link to="/" className="inline-flex items-center hover:opacity-90 transition-opacity">
              <img
                src={logo}
                alt="Jobloria"
                className="h-9 sm:h-10 w-auto object-contain"
              />
            </Link>
            <p className="text-[14px] leading-[21px] text-[#CBE0E7]">
              Nền tảng tìm kiếm việc làm CNTT và theo dõi tiến độ hồ sơ ứng tuyển tại Việt Nam.
            </p>
          </div>

          <div>
            <h3 className="text-[15px] font-semibold text-white mb-4">
              Dành cho Ứng viên
            </h3>
            <ul className="space-y-2.5 text-[14px] leading-[20px] text-[#9FC5D1]">
              <li>
                <Link to="/jobs" className="hover:text-white transition-colors">
                  Tìm việc làm IT
                </Link>
              </li>
              <li>
                <Link to="/companies" className="hover:text-white transition-colors">
                  Danh sách công ty
                </Link>
              </li>
              <li>
                <Link to="/cvs" className="hover:text-white transition-colors">
                  Quản lý CV của tôi
                </Link>
              </li>
              <li>
                <Link to="/my-applications" className="hover:text-white transition-colors">
                  Theo dõi đơn ứng tuyển
                </Link>
              </li>
              <li>
                <Link to="/saved" className="hover:text-white transition-colors">
                  Việc làm đã lưu
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-[15px] font-semibold text-white mb-4">
              Việc làm theo khu vực
            </h3>
            <ul className="space-y-2.5 text-[14px] leading-[20px] text-[#9FC5D1]">
              <li>
                <Link
                  to="/jobs?location=H%E1%BB%93%20Ch%C3%AD%20Minh"
                  className="hover:text-white transition-colors"
                >
                  TP. Hồ Chí Minh
                </Link>
              </li>
              <li>
                <Link
                  to="/jobs?location=H%C3%A0%20N%E1%BB%99i"
                  className="hover:text-white transition-colors"
                >
                  Hà Nội
                </Link>
              </li>
              <li>
                <Link
                  to="/jobs?location=%C4%90%C3%A0%20N%E1%BA%B5ng"
                  className="hover:text-white transition-colors"
                >
                  Đà Nẵng
                </Link>
              </li>
              <li>
                <Link
                  to="/jobs?keyword=Remote"
                  className="hover:text-white transition-colors"
                >
                  Làm việc từ xa (Remote)
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-[15px] font-semibold text-white mb-4">
              Nhà tuyển dụng & Quy định
            </h3>
            <ul className="space-y-2.5 text-[14px] leading-[20px] text-[#9FC5D1]">
              <li>
                <Link to="/recruiter" className="hover:text-white transition-colors">
                  Dành cho Nhà tuyển dụng
                </Link>
              </li>
              <li>
                <Link to="/recruiter/register" className="hover:text-white transition-colors">
                  Đăng ký tuyển dụng
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-white transition-colors">
                  Chính sách bảo mật
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-white transition-colors">
                  Điều khoản sử dụng
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px] text-[#9FC5D1]">
          <p>© 2026 Jobloria.click · Bản quyền thuộc về Jobloria.</p>
          <p>Kết nối kỹ sư CNTT với doanh nghiệp công nghệ tại Việt Nam.</p>
        </div>
      </div>
    </footer>
  );
};

export default AppFooter;
