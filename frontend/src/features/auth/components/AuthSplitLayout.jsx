import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  KeyRound,
  MailCheck,
  ShieldCheck,
  Users,
} from 'lucide-react';
import logo from '@/assets/logo.png';

const AUTH_PANEL_PRESETS = {
  'recruiter-register': {
    topLink: { label: 'Trang giải pháp tuyển dụng', to: '/recruiter' },
    switchLink: { label: 'Đăng ký cho Ứng viên', to: '/register' },
    headline: 'Thiết lập tài khoản doanh nghiệp và tiếp nhận ứng viên',
    lead: 'Khởi tạo hồ sơ tuyển dụng chính thức cho công ty công nghệ để đăng tin và quản lý hồ sơ ứng tuyển tập trung.',
    panelTitle: 'Lộ trình kích hoạt cổng tuyển dụng',
    panelTag: 'Doanh nghiệp',
    steps: [
      {
        icon: MailCheck,
        title: 'Đăng ký bằng email công việc',
        desc: 'Kích hoạt tài khoản nhà tuyển dụng nhanh qua mã xác thực OTP gửi về hộp thư.',
      },
      {
        icon: ShieldCheck,
        title: 'Xác thực thông tin doanh nghiệp',
        desc: 'Cập nhật hồ sơ công ty, mã số thuế và giấy phép kinh doanh để mở quyền xuất bản tin.',
      },
      {
        icon: Users,
        title: 'Đăng tin và xử lý hồ sơ trên bảng ATS',
        desc: 'Tiếp nhận CV ứng tuyển, đánh giá theo từng vòng và phản hồi trực tiếp tới ứng viên.',
      },
    ],
    footerLeft: 'Xác thực tư cách pháp nhân rõ ràng',
    footerRight: 'Quản lý đội ngũ & tin đăng tập trung',
  },
  recovery: {
    topLink: { label: 'Trang chủ Jobloria', to: '/' },
    switchLink: { label: 'Quay lại đăng nhập', to: '/login' },
    headline: 'Khôi phục quyền truy cập tài khoản an toàn',
    lead: 'Xác minh quyền sở hữu email qua mã OTP dùng một lần để đặt lại mật khẩu mà vẫn giữ nguyên toàn bộ dữ liệu hồ sơ.',
    panelTitle: 'Quy trình khôi phục bảo mật',
    panelTag: 'Bảo mật tài khoản',
    steps: [
      {
        icon: MailCheck,
        title: 'Xác nhận địa chỉ email đã đăng ký',
        desc: 'Hệ thống kiểm tra tài khoản hợp lệ và gửi mã xác thực 6 chữ số về hộp thư của bạn.',
      },
      {
        icon: ShieldCheck,
        title: 'Nhập mã OTP một lần có thời hạn',
        desc: 'Đảm bảo chỉ chủ tài khoản mới có quyền tạo phiên đặt lại mật khẩu mới.',
      },
      {
        icon: KeyRound,
        title: 'Bảo toàn toàn bộ CV và lịch sử',
        desc: 'Hồ sơ năng lực, tin đã lưu và tiến trình ứng tuyển vẫn được giữ nguyên sau khi đổi mật khẩu.',
      },
    ],
    footerLeft: 'Mã xác thực dùng một lần',
    footerRight: 'Dữ liệu tài khoản được bảo toàn',
  },
};

/**
 * Khung chia hai cột cho trang OTP và khôi phục mật khẩu.
 */
export const AuthSplitLayout = ({
  variant = 'recovery',
  headline,
  lead,
  panelTitle,
  panelTag,
  steps,
  footerLeft,
  footerRight,
  topLink,
  switchLink,
  children,
}) => {
  const preset = AUTH_PANEL_PRESETS[variant] || AUTH_PANEL_PRESETS.recovery;
  const resolvedTopLink = topLink || preset.topLink;
  const resolvedSwitchLink = switchLink || preset.switchLink;
  const resolvedHeadline = headline || preset.headline;
  const resolvedLead = lead || preset.lead;
  const resolvedPanelTitle = panelTitle || preset.panelTitle;
  const resolvedPanelTag = panelTag || preset.panelTag;
  const resolvedSteps = steps || preset.steps;
  const resolvedFooterLeft = footerLeft || preset.footerLeft;
  const resolvedFooterRight = footerRight || preset.footerRight;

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

        <p className="text-[12px] text-[#4F616A] text-center lg:text-left">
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

      {/* Right: Nordic Petrol Architectural Workflow Column (Zero Mock Data) */}
      <div className="hidden lg:flex lg:col-span-6 bg-[#003B4C] text-white flex-col justify-between p-10 xl:p-12">
        <div className="flex items-center justify-between gap-4 text-[13px]">
          <Link
            to={resolvedTopLink.to}
            className="inline-flex items-center gap-1.5 text-[#DCECF1] hover:text-white transition-colors font-medium"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
            <span>{resolvedTopLink.label}</span>
          </Link>

          <Link
            to={resolvedSwitchLink.to}
            className="inline-flex items-center gap-1 text-[#F6B458] hover:text-white transition-colors font-medium"
          >
            <span>{resolvedSwitchLink.label}</span>
            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
          </Link>
        </div>

        <div className="w-full max-w-[500px] mx-auto my-auto py-8 space-y-7">
          <div className="space-y-3">
            <h2 className="text-[28px] xl:text-[30px] leading-[1.24] font-semibold tracking-[-0.02em] text-white text-balance">
              {resolvedHeadline}
            </h2>
            <p className="text-[14px] xl:text-[15px] leading-[1.6] text-[#DCECF1] [text-wrap:pretty]">
              {resolvedLead}
            </p>
          </div>

          <div className="bg-[#002B38] border border-[#195668] rounded-[4px] overflow-hidden">
            <div className="px-5 py-3.5 bg-[#00222C] border-b border-[#195668] flex items-center justify-between gap-3">
              <span className="text-[13px] font-semibold text-white">
                {resolvedPanelTitle}
              </span>
              <span className="text-[12px] font-medium text-[#F6B458] shrink-0">
                {resolvedPanelTag}
              </span>
            </div>

            <div className="divide-y divide-[#134756]">
              {resolvedSteps.map((step) => {
                const Icon = step.icon;
                return (
                  <div key={step.title} className="px-5 py-4 flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-[4px] bg-[#003B4C] border border-[#1E6275] flex items-center justify-center text-[#F6B458] shrink-0 mt-0.5">
                      <Icon className="w-4 h-4" strokeWidth={1.75} />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-[14px] font-semibold text-white leading-snug">
                        {step.title}
                      </p>
                      <p className="text-[13px] text-[#CBE0E7] leading-relaxed [text-wrap:pretty]">
                        {step.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="px-5 py-3 bg-[#00222C] border-t border-[#195668] flex items-center justify-between gap-4 text-[12px] text-[#CBE0E7]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#F6B458] shrink-0" strokeWidth={1.75} />
                <span>{resolvedFooterLeft}</span>
              </span>
              <span className="text-[#DCECF1]">{resolvedFooterRight}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-[12px] text-[#CBE0E7]">
          <span>jobloria.click</span>
          <span>Nền tảng tuyển dụng CNTT Việt Nam</span>
        </div>
      </div>
    </div>
  );
};

export default AuthSplitLayout;
