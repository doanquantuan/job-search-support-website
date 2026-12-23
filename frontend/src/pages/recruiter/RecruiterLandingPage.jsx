import { useEffect } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ArrowRight, Mail, Phone } from 'lucide-react';
import { RecruiterHeader } from '@/features/recruiter/components/RecruiterHeader';
import { AppFooter } from '@/components/common/AppFooter';
import { useAuthStore } from '@/store/useAuthStore';

const CAPABILITIES = [
  {
    num: '01',
    title: 'Đăng tin tuyển dụng',
    description: 'Tạo tin theo vị trí, kỹ năng và mức lương rõ ràng để ứng viên IT dễ tìm thấy.',
  },
  {
    num: '02',
    title: 'Quản lý hồ sơ ứng viên',
    description: 'Xem trực tiếp CV đính kèm và cập nhật trạng thái từng vòng phỏng vấn.',
  },
  {
    num: '03',
    title: 'Hồ sơ công ty',
    description: 'Cập nhật thông tin doanh nghiệp, văn phòng và phúc lợi tới ứng viên.',
  },
];

export function RecruiterLandingPage() {
  const { user, isAuthenticated, logout } = useAuthStore();
  const { hash } = useLocation();
  const isRecruiter = isAuthenticated && user?.role === 'RECRUITER';

  useEffect(() => {
    if (user?.role === 'JOB_SEEKER') logout();
  }, [user, logout]);

  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [hash]);

  if (isRecruiter) return <Navigate to="/recruiter/dashboard" replace />;

  return (
    <div className="recruiter-landing flex min-h-screen flex-col bg-[#F4F7F9] text-[#152329] font-sans">
      <RecruiterHeader />

      <main className="flex-1">
        {/* Minimal Hero */}
        <section className="bg-[#003B4C] text-white border-b border-white/10">
          <div className="mx-auto max-w-[1384px] px-4 py-12 sm:px-6 sm:py-16">
            <div className="max-w-2xl space-y-4">
              <h1 className="text-[28px] sm:text-[36px] leading-[1.2] font-bold tracking-tight text-white">
                Đăng tin tuyển dụng IT và quản lý ứng viên
              </h1>
              <p className="text-[15px] text-[#DCECF1] leading-relaxed">
                Tạo tin tuyển dụng theo kỹ năng, xem CV trực tiếp và theo dõi từng vòng phỏng vấn trên cùng một hệ thống.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to="/recruiter/register"
                  className="inline-flex h-10 items-center gap-2 rounded-[4px] bg-[#D98218] px-5 text-[14px] font-semibold text-white hover:bg-[#BF6F0E] transition-colors"
                >
                  <span>Đăng ký doanh nghiệp</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/recruiter/login"
                  className="inline-flex h-10 items-center rounded-[4px] border border-white/30 bg-white/10 px-5 text-[14px] font-semibold text-white hover:bg-white/20 transition-colors"
                >
                  Đăng nhập
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Editorial 2-column layout directly on canvas — no card boxes */}
        <section
          id="solutions"
          className="mx-auto max-w-[1384px] px-4 py-12 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start scroll-mt-20"
        >
          {/* Left: Numbered typographic list */}
          <div className="lg:col-span-7 divide-y divide-[#D5E2E7] border-y border-[#D5E2E7]">
            {CAPABILITIES.map(({ num, title, description }) => (
              <div key={num} className="py-5 flex items-baseline gap-5">
                <span className="text-[13px] font-bold tabular-nums text-[#005F78] shrink-0">
                  {num}
                </span>
                <div>
                  <h2 className="text-[16px] font-semibold text-[#152329]">{title}</h2>
                  <p className="text-[14px] text-[#465860] mt-1 leading-relaxed">{description}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Right: Clean left-accented contact block */}
          <div
            id="contact"
            className="lg:col-span-5 border-l-2 border-[#005F78] pl-6 py-1 space-y-3 scroll-mt-20"
          >
            <h2 className="text-[16px] font-semibold text-[#152329]">
              Hỗ trợ Nhà tuyển dụng
            </h2>
            <p className="text-[14px] text-[#465860] leading-relaxed">
              Làm việc từ Thứ 2 – Thứ 6 (08:30 – 17:30), hỗ trợ xác thực doanh nghiệp và đăng tin.
            </p>
            <div className="space-y-2 pt-1 text-[14px]">
              <div className="flex items-center gap-2.5 text-[#152329]">
                <Phone className="w-4 h-4 text-[#D98218] shrink-0" />
                <strong className="tabular-nums">1900 6868 (Phím 2)</strong>
              </div>
              <div>
                <a
                  href="mailto:recruiter@jobloria.vn"
                  className="inline-flex items-center gap-2.5 font-semibold text-[#005F78] hover:underline"
                >
                  <Mail className="w-4 h-4 text-[#D98218] shrink-0" />
                  <span>recruiter@jobloria.vn</span>
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <AppFooter />
    </div>
  );
}

export default RecruiterLandingPage;
