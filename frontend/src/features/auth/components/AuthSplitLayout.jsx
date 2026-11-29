import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { StatusTrack } from '@/components/ui';
import logo from '@/assets/logo.png';

/**
 * Khung chia 2 cột chuẩn Jobloria cho toàn bộ 5 trang Xác thực:
 * /login, /register, /verify-otp, /forgot-password, /reset-password.
 */
export const AuthSplitLayout = ({
  eyebrow = 'Cổng việc làm CNTT Việt Nam',
  headline = 'Quản lý CV và theo dõi đơn ứng tuyển tập trung tại một nơi',
  bullets = [
    'Lưu trữ nhiều phiên bản CV để ứng tuyển nhanh',
    'Nhận thông báo khi nhà tuyển dụng xem CV hoặc mời phỏng vấn',
    'Lưu tin tuyển dụng và theo dõi doanh nghiệp yêu thích',
  ],
  showcaseTitle = 'Senior Backend Engineer (Go)',
  showcaseMeta = 'TP. Hồ Chí Minh · Hybrid',
  showcaseStatus = 'INTERVIEW',
  showcaseHistory = [
    { status: 'APPLIED', timestamp: '24/11' },
    { status: 'VIEWED', timestamp: '24/11' },
    { status: 'REVIEWING', timestamp: '25/11' },
    { status: 'INTERVIEW', timestamp: '27/11' },
  ],
  children,
}) => {
  return (
    <div className="min-h-screen w-full bg-[#F4F7F9] text-[#152329] grid grid-cols-1 lg:grid-cols-12 font-sans">
      {/* Left: Form Column */}
      <div className="lg:col-span-6 bg-white flex flex-col justify-between px-6 sm:px-12 py-8 border-r border-[#E5E9F0]">
        <div>
          <Link to="/" className="inline-flex items-center hover:opacity-90 transition-opacity">
            <img src={logo} alt="Jobloria" className="h-9 w-auto object-contain" />
          </Link>
        </div>

        <div className="w-full max-w-[420px] mx-auto my-auto py-8">{children}</div>

        <p className="text-[12px] text-[#6A7C85] text-center lg:text-left">
          © 2026 Jobloria ·{' '}
          <Link to="/privacy" className="hover:text-[#005F78] underline">
            Bảo mật
          </Link>{' '}
          ·{' '}
          <Link to="/terms" className="hover:text-[#005F78] underline">
            Điều khoản
          </Link>
        </p>
      </div>

      {/* Right: Nordic Petrol Showcase Column */}
      <div
        className="hidden lg:flex lg:col-span-6 text-white flex-col justify-between p-12"
        style={{
          backgroundImage: 'linear-gradient(135deg, #002F3D 0%, #004E64 52%, #006D87 100%)',
        }}
      >
        <p className="text-[12px] font-semibold uppercase tracking-wider text-[#9FC5D1]">
          {eyebrow}
        </p>

        <div className="space-y-7 max-w-lg">
          <div className="space-y-3">
            <h2 className="text-[28px] leading-[1.25] font-bold tracking-tight">{headline}</h2>
            <ul className="space-y-2.5 text-[14px] text-[#CBE0E7]">
              {bullets.map((item, idx) => (
                <li key={idx} className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#D98218] shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white text-[#152329] rounded-[4px] border border-white/15 p-5 shadow-lg space-y-4">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#E5E9F0]">
              <div className="min-w-0">
                <p className="text-[14px] font-semibold text-[#152329] truncate">
                  {showcaseTitle}
                </p>
                <p className="text-[12px] text-[#6A7C85] mt-0.5">{showcaseMeta}</p>
              </div>
              <StatusTrack status={showcaseStatus} variant="compact" />
            </div>
            <StatusTrack
              status={showcaseStatus}
              history={showcaseHistory}
              variant="full"
            />
          </div>
        </div>

        <p className="text-[12px] text-[#9FC5D1]">jobloria.click</p>
      </div>
    </div>
  );
};

export default AuthSplitLayout;
