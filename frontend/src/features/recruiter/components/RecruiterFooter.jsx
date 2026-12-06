import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, ShieldCheck, ExternalLink } from 'lucide-react';
import logo from '@/assets/logo.png';

export const RecruiterFooter = () => {
  return (
    <footer className="bg-[#00222C] text-[#CBE0E7] pt-12 pb-8 border-t border-white/10 font-sans text-[13px]">
      <div className="max-w-[1384px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 pb-10 border-b border-white/10">
          {/* Cột 1: Thông tin Doanh nghiệp & Giới thiệu */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <img src={logo} alt="Jobloria" className="h-9 sm:h-10 w-auto object-contain" />
              <span className="px-2 py-0.5 rounded-[4px] bg-white/10 border border-white/15 text-[#9FC5D1] font-semibold text-[11px] uppercase tracking-wide">
                Doanh nghiệp
              </span>
            </div>
            <p className="text-[#9FC5D1] text-[13px] leading-relaxed max-w-sm">
              Nền tảng tuyển dụng thông minh dành cho doanh nghiệp công nghệ, hỗ trợ kết nối ứng viên và tối ưu quy trình tuyển dụng.
            </p>
            <div className="space-y-2 text-[13px] text-[#9FC5D1] pt-1">
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#D98218] shrink-0" />
                <span>
                  Hotline tư vấn dịch vụ: <strong className="text-white tabular-nums">1900 6868 (Phím 2)</strong>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#D98218] shrink-0" />
                <span>
                  Hỗ trợ Nhà tuyển dụng: <strong className="text-white">recruiter@jobloria.vn</strong>
                </span>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#D98218] shrink-0 mt-0.5" />
                <span>Trụ sở chính: Tầng 8, Tòa nhà Văn phòng Công nghệ, Cầu Giấy, Hà Nội</span>
              </div>
            </div>
          </div>

          {/* Cột 2: Giải pháp & Dịch vụ */}
          <div className="space-y-3">
            <h4 className="font-semibold text-white text-[12px] uppercase tracking-wider">
              Dịch vụ tuyển dụng
            </h4>
            <ul className="space-y-2 text-[13px] text-[#9FC5D1]">
              <li>
                <Link to="/recruiter#solutions" className="hover:text-white transition-colors">
                  Đăng tin tuyển dụng nổi bật
                </Link>
              </li>
              <li>
                <Link to="/recruiter#solutions" className="hover:text-white transition-colors">
                  Lọc hồ sơ & Quản lý ATS
                </Link>
              </li>
              <li>
                <Link to="/recruiter#solutions" className="hover:text-white transition-colors">
                  Quảng bá thương hiệu tuyển dụng
                </Link>
              </li>
              <li>
                <Link to="/recruiter#contact" className="hover:text-white transition-colors">
                  Liên hệ tư vấn dịch vụ
                </Link>
              </li>
            </ul>
          </div>

          {/* Cột 3: Hỗ trợ & Quy định */}
          <div className="space-y-3">
            <h4 className="font-semibold text-white text-[12px] uppercase tracking-wider">
              Quy định & Hỗ trợ
            </h4>
            <ul className="space-y-2 text-[13px] text-[#9FC5D1]">
              <li>
                <Link to="/terms" className="hover:text-white transition-colors">
                  Quy định đăng tin tuyển dụng
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-white transition-colors">
                  Chính sách bảo mật dữ liệu HR
                </Link>
              </li>
              <li>
                <Link to="/recruiter/verification" className="hover:text-white transition-colors">
                  Quy trình xác thực doanh nghiệp
                </Link>
              </li>
              <li>
                <Link to="/recruiter#contact" className="hover:text-white transition-colors">
                  Giải quyết khiếu nại & Tranh chấp
                </Link>
              </li>
            </ul>
          </div>

          {/* Cột 4: Chuyển đổi Cổng Ứng viên */}
          <div className="space-y-3">
            <h4 className="font-semibold text-white text-[12px] uppercase tracking-wider">
              Hệ sinh thái Jobloria
            </h4>
            <p className="text-[13px] text-[#9FC5D1] leading-relaxed">
              Bạn đang tìm kiếm việc làm hoặc tạo hồ sơ ứng tuyển cá nhân?
            </p>
            <Link
              to="/"
              className="h-9 px-4 rounded-[4px] border border-white/25 text-white hover:bg-white hover:text-[#00222C] text-[13px] font-semibold inline-flex items-center justify-center gap-2 w-full transition-colors"
            >
              <span>Cổng dành cho Ứng viên</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Bản quyền */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-[#7D9EA9]">
          <p>© {new Date().getFullYear()} Jobloria Smart Recruitment Platform. Bảo lưu mọi quyền.</p>
          <span className="inline-flex items-center gap-1.5 text-[#9FC5D1]">
            <ShieldCheck className="w-4 h-4 text-[#2DA45E]" />
            <span>Nền tảng tuyển dụng được xác thực</span>
          </span>
        </div>
      </div>
    </footer>
  );
};

export default RecruiterFooter;
