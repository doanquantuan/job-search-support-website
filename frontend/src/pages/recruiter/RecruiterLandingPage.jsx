import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { slideCrossfade } from '@/lib/motionVariants';
import {
  Users,
  Search,
  Award,
  Zap,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Phone,
  Mail,
  Send,
  PlusCircle,
  LayoutDashboard,
  CheckCircle2,
  ArrowRight,
  Clock,
  BarChart3,
} from 'lucide-react';
import { RecruiterHeader } from '@/features/recruiter/components/RecruiterHeader';
import { RecruiterFooter } from '@/features/recruiter/components/RecruiterFooter';
import { SelectDropdown } from '@/components/common/SelectDropdown';
import { SectionCard } from '@/components/common/SectionCard';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useAuthStore } from '@/store/useAuthStore';
import { toast } from '@/store/useToastStore';
import { jobApi } from '@/features/job/services/jobApi';
import { applicationApi } from '@/features/job/services/applicationApi';

const HIRING_NEED_OPTIONS = [
  { value: '1 - 5 vị trí', label: '1 - 5 vị trí tuyển dụng' },
  { value: '5 - 15 vị trí', label: '5 - 15 vị trí tuyển dụng' },
  { value: 'Trên 15 vị trí', label: 'Trên 15 vị trí (Tuyển dụng số lượng lớn)' },
  { value: 'Cần tư vấn gói giải pháp', label: 'Cần tư vấn giải pháp toàn diện' },
];

const SOLUTIONS = [
  {
    icon: Zap,
    title: 'Đăng tin nhanh chóng & tiếp cận đúng đối tượng',
    desc: 'Tạo tin tuyển dụng với biểu mẫu chuẩn hóa, phân loại rõ cấp bậc, kỹ năng và địa điểm để tiếp cận ứng viên phù hợp.',
  },
  {
    icon: Search,
    title: 'Sàng lọc hồ sơ CV đa chiều',
    desc: 'Phân loại hồ sơ ứng viên theo kỹ năng chuyên môn, kinh nghiệm, vị trí và trạng thái xử lý ngay trên một màn hình.',
  },
  {
    icon: Users,
    title: 'Quản lý ứng tuyển ATS tinh gọn',
    desc: 'Theo dõi tiến trình từng ứng viên (Mới nộp, Đã xem, Đang đánh giá, Phỏng vấn, Trúng tuyển) và phản hồi kịp thời.',
  },
  {
    icon: Award,
    title: 'Định vị thương hiệu tuyển dụng',
    desc: 'Trang hồ sơ công ty có xác thực pháp lý, giới thiệu môi trường làm việc và chế độ đãi ngộ rõ ràng tới ứng viên.',
  },
];

const STEPS = [
  {
    num: '01',
    title: 'Đăng ký tài khoản',
    desc: 'Tạo tài khoản Nhà tuyển dụng bằng email công việc và kích hoạt qua mã xác thực OTP.',
  },
  {
    num: '02',
    title: 'Xác thực doanh nghiệp',
    desc: 'Cập nhật thông tin công ty và tải giấy phép đăng ký kinh doanh để kích hoạt quyền đăng tin.',
  },
  {
    num: '03',
    title: 'Đăng tin & tiếp nhận CV',
    desc: 'Đăng tin tuyển dụng với mô tả công việc, mức lương và yêu cầu kỹ năng rõ ràng.',
  },
  {
    num: '04',
    title: 'Sàng lọc & tuyển chọn',
    desc: 'Duyệt CV trực tiếp trong bảng ATS, mời phỏng vấn và cập nhật kết quả cho ứng viên.',
  },
];

const FAQS = [
  {
    question: 'Đăng tin tuyển dụng trên Jobloria có được hỗ trợ như thế nào?',
    answer:
      'Jobloria cung cấp các giải pháp tuyển dụng linh hoạt cho mọi doanh nghiệp. Bạn có thể để lại thông tin trong mục Liên hệ để chuyên viên hỗ trợ tư vấn chi tiết theo quy mô nhân sự.',
  },
  {
    question: 'Sau bao lâu thì tin tuyển dụng được duyệt và hiển thị?',
    answer:
      'Với các doanh nghiệp đã hoàn tất xác thực hồ sơ pháp lý, tin tuyển dụng có thể xuất bản và hiển thị ngay trên hệ thống tìm việc của ứng viên.',
  },
  {
    question: 'Làm thế nào để xác thực tài khoản Nhà tuyển dụng?',
    answer:
      'Sau khi đăng ký và đăng nhập, bạn vào mục Xác thực công ty, điền mã số thuế và tải lên Giấy phép Đăng ký Kinh doanh (PDF/ảnh). Đội ngũ quản trị sẽ xét duyệt và thông báo kết quả trực tiếp.',
  },
  {
    question: 'Jobloria hỗ trợ quản lý hồ sơ ứng viên như thế nào?',
    answer:
      'Hệ thống ATS cho phép xem trực tiếp file CV của ứng viên, ghi chú nội bộ cho HR, cập nhật trạng thái từng vòng phỏng vấn và đồng bộ thông báo thời gian thực tới ứng viên.',
  },
];

export const RecruiterLandingPage = () => {
  const { user, isAuthenticated, logout } = useAuthStore();
  const location = useLocation();
  const [openFaq, setOpenFaq] = useState(0);
  const [currentSlideIdx, setCurrentSlideIdx] = useState(0);

  const isRecruiter = Boolean(isAuthenticated && user?.role === 'RECRUITER');

  const [liveData, setLiveData] = useState({
    publishedJobsCount: 0,
    totalApplicationsCount: 0,
    recentApplications: [],
  });
  const [loadingLive, setLoadingLive] = useState(false);

  useEffect(() => {
    if (user && user.role === 'JOB_SEEKER') {
      logout();
    }
  }, [user, logout]);

  // Tải dữ liệu thật cho khung phải khi đã đăng nhập tài khoản Recruiter
  useEffect(() => {
    if (!isRecruiter) {
      setLoadingLive(false);
      return;
    }

    let isMounted = true;
    setLoadingLive(true);

    Promise.all([
      jobApi.getMyJobs({ status: 'PUBLISHED', limit: 100 }).catch(() => ({ data: [] })),
      applicationApi.getJobApplications('all', { limit: 3 }).catch(() => ({ data: [] })),
    ])
      .then(([jobsRes, appsRes]) => {
        if (!isMounted) return;
        const jobsArr = Array.isArray(jobsRes?.data)
          ? jobsRes.data.filter((j) => !j?.status || j.status === 'PUBLISHED')
          : [];
        const appsArr = Array.isArray(appsRes?.data)
          ? appsRes.data
          : Array.isArray(appsRes)
          ? appsRes
          : [];
        const totalApps =
          appsRes?.pagination?.total ??
          appsRes?.total ??
          appsArr.length;

        setLiveData({
          publishedJobsCount: jobsRes?.pagination?.total ?? jobsArr.length,
          totalApplicationsCount: totalApps,
          recentApplications: appsArr.slice(0, 2),
        });
      })
      .finally(() => {
        if (isMounted) setLoadingLive(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isRecruiter]);

  const heroSlides = [
    {
      id: 'ats-overview',
      eyebrow: 'Cổng tuyển dụng doanh nghiệp Jobloria',
      titleLine1: 'Quản lý tuyển dụng tập trung,',
      titleLine2: 'kết nối đúng nhân tài',
      desc: 'Đăng tin tuyển dụng nhanh chóng, xác thực uy tín doanh nghiệp và theo dõi toàn bộ tiến trình ứng viên trên một bảng điều khiển thống nhất.',
      primaryCta: isRecruiter
        ? { label: 'Đăng tin tuyển dụng', to: '/recruiter/jobs/create', icon: PlusCircle }
        : { label: 'Đăng ký doanh nghiệp', to: '/recruiter/register', icon: PlusCircle },
      secondaryCta: isRecruiter
        ? { label: 'Bảng điều khiển', to: '/recruiter/dashboard', icon: LayoutDashboard }
        : { label: 'Đăng nhập tuyển dụng', to: '/recruiter/login', icon: LayoutDashboard },
      highlights: [
        'Miễn phí đăng tin tiêu chuẩn',
        'Cập nhật hồ sơ tức thì',
        'Hồ sơ doanh nghiệp xác thực',
      ],
    },
    {
      id: 'analytics-brand',
      eyebrow: 'Giải pháp thương hiệu & thống kê tuyển dụng',
      titleLine1: 'Xây dựng thương hiệu tuyển dụng,',
      titleLine2: 'sàng lọc hồ sơ chuẩn xác',
      desc: 'Chuẩn hóa hồ sơ pháp lý doanh nghiệp, quản lý ứng viên theo từng vòng phỏng vấn Kanban và theo dõi lượt xem, tỷ lệ chuyển đổi theo từng tin đăng.',
      primaryCta: isRecruiter
        ? { label: 'Xem báo cáo thống kê', to: '/recruiter/analytics', icon: BarChart3 }
        : { label: 'Tạo tài khoản ngay', to: '/recruiter/register', icon: PlusCircle },
      secondaryCta: { label: 'Nhận tư vấn 1-1', href: '#contact', icon: Send },
      highlights: [
        'Xác thực giấy phép kinh doanh',
        'Quản lý vòng phỏng vấn Kanban',
        'Thống kê hiệu quả theo từng tin',
      ],
    },
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlideIdx((prev) => (prev + 1) % heroSlides.length);
    }, 7000);
    return () => clearInterval(timer);
  }, [heroSlides.length]);

  const handlePrevSlide = () => {
    setCurrentSlideIdx((prev) => (prev - 1 + heroSlides.length) % heroSlides.length);
  };

  const handleNextSlide = () => {
    setCurrentSlideIdx((prev) => (prev + 1) % heroSlides.length);
  };

  useEffect(() => {
    if (location.hash) {
      const id = location.hash.replace('#', '');
      const element = document.getElementById(id);
      if (element) {
        setTimeout(() => {
          element.scrollIntoView({ behavior: 'smooth' });
        }, 80);
      }
    }
  }, [location.hash]);

  const [contactForm, setContactForm] = useState({
    companyName: '',
    contactName: user?.fullName || '',
    phone: user?.phone || '',
    email: user?.email || '',
    hiringNeeds: '1 - 5 vị trí',
    note: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleContactSubmit = (e) => {
    e.preventDefault();
    if (!contactForm.companyName || !contactForm.phone || !contactForm.email) {
      toast.error(
        'Thiếu thông tin',
        'Vui lòng điền đầy đủ Tên công ty, Số điện thoại và Email liên hệ.'
      );
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      toast.success(
        'Gửi yêu cầu thành công!',
        'Chuyên viên tư vấn tuyển dụng của Jobloria sẽ liên hệ với bạn trong vòng 30 phút.'
      );
      setContactForm({
        companyName: '',
        contactName: user?.fullName || '',
        phone: user?.phone || '',
        email: user?.email || '',
        hiringNeeds: '1 - 5 vị trí',
        note: '',
      });
    }, 700);
  };

  const activeSlide = heroSlides[currentSlideIdx];
  const PrimaryIcon = activeSlide.primaryCta.icon;
  const SecondaryIcon = activeSlide.secondaryCta.icon;

  return (
    <div className="min-h-screen bg-[#F4F7F9] flex flex-col font-sans text-[#152329]">
      <RecruiterHeader />

      <main className="flex-1">
        {/* Hero Band (2 slides, Nordic Petrol gradient, uniform 4px radius) */}
        <section
          className="w-full text-white border-b border-[#00222C]"
          style={{
            backgroundImage: 'linear-gradient(270deg, #006D87 0%, #002F3D 74%)',
          }}
        >
          <div className="max-w-[1384px] mx-auto px-4 sm:px-6 pt-10 pb-8 sm:pt-14 sm:pb-10">
            <div
              className={`grid grid-cols-1 gap-8 lg:gap-10 items-center ${
                isRecruiter ? 'lg:grid-cols-12' : ''
              }`}
            >
              {/* Cột trái: Nội dung slide */}
              <div className={isRecruiter ? 'lg:col-span-7' : 'max-w-3xl'}>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeSlide.id}
                    variants={slideCrossfade}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="space-y-5"
                  >
                    <p className="text-[12px] font-semibold uppercase tracking-wider text-[#9FC5D1]">
                      {activeSlide.eyebrow}
                    </p>

                    <h1 className="text-[28px] sm:text-[36px] lg:text-[40px] leading-[1.2] font-bold tracking-tight text-white">
                      <span className="block">{activeSlide.titleLine1}</span>
                      <span className="block text-[#F6B458] mt-1 pb-0.5">
                        {activeSlide.titleLine2}
                      </span>
                    </h1>

                    <p className="text-[14px] sm:text-[15px] text-[#CBE0E7] leading-relaxed max-w-xl">
                      {activeSlide.desc}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <Link
                        to={activeSlide.primaryCta.to}
                        className="h-10 px-5 rounded-[4px] bg-[#D98218] hover:bg-[#BF6F0E] text-white text-[14px] font-semibold inline-flex items-center gap-2 transition-colors"
                      >
                        <PrimaryIcon className="w-4 h-4 shrink-0" />
                        <span>{activeSlide.primaryCta.label}</span>
                      </Link>

                      {activeSlide.secondaryCta.href ? (
                        <a
                          href={activeSlide.secondaryCta.href}
                          className="h-10 px-4 rounded-[4px] border border-white/30 bg-white/10 hover:bg-white/20 text-white text-[14px] font-medium inline-flex items-center gap-2 transition-colors"
                        >
                          <SecondaryIcon className="w-4 h-4 shrink-0" />
                          <span>{activeSlide.secondaryCta.label}</span>
                        </a>
                      ) : (
                        <Link
                          to={activeSlide.secondaryCta.to}
                          className="h-10 px-4 rounded-[4px] border border-white/30 bg-white/10 hover:bg-white/20 text-white text-[14px] font-medium inline-flex items-center gap-2 transition-colors"
                        >
                          <SecondaryIcon className="w-4 h-4 shrink-0" />
                          <span>{activeSlide.secondaryCta.label}</span>
                        </Link>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-[13px] text-[#CBE0E7]">
                      {activeSlide.highlights.map((item) => (
                        <span key={item} className="inline-flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-[#F6B458] shrink-0" />
                          <span>{item}</span>
                        </span>
                      ))}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Cột phải: Chỉ hiển thị dữ liệu thật khi đã đăng nhập Recruiter; ẩn hoàn toàn với khách */}
              {isRecruiter && (
                <div className="lg:col-span-5">
                  <div className="bg-white text-[#152329] rounded-[4px] border border-[#D5E2E7] overflow-hidden">
                    <div className="px-5 py-3.5 bg-[#EFF6F8] border-b border-[#D5E2E7] flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="text-[15px] font-semibold text-[#152329] truncate">
                          Hồ sơ ứng tuyển gần đây
                        </h2>
                        <p className="text-[12px] text-[#6A7C85] truncate">
                          Dữ liệu trực tiếp từ doanh nghiệp của bạn
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#152329] shrink-0">
                        <span className="w-2 h-2 rounded-full bg-[#1E7B44]" />
                        <span>Trực tuyến</span>
                      </span>
                    </div>

                    {loadingLive ? (
                      <div className="p-5 space-y-4 animate-pulse">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="h-12 bg-[#EFF6F8] rounded-[4px]" />
                          <div className="h-12 bg-[#EFF6F8] rounded-[4px]" />
                        </div>
                        <div className="h-12 bg-[#F7FAFB] rounded-[4px]" />
                      </div>
                    ) : (
                      <>
                        {/* Dải 2 chỉ số thật */}
                        <div className="grid grid-cols-2 divide-x divide-[#E5E9F0] border-b border-[#E5E9F0]">
                          <div className="px-5 py-3.5">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6A7C85]">
                              Tin đang tuyển
                            </p>
                            <p className="text-[24px] leading-[30px] font-bold text-[#005F78] tabular-nums mt-0.5">
                              {liveData.publishedJobsCount}
                            </p>
                          </div>
                          <div className="px-5 py-3.5">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6A7C85]">
                              Hồ sơ đã tiếp nhận
                            </p>
                            <p className="text-[24px] leading-[30px] font-bold text-[#1E7B44] tabular-nums mt-0.5">
                              {liveData.totalApplicationsCount}
                            </p>
                          </div>
                        </div>

                        {/* Danh sách hồ sơ thật mới nhất */}
                        {liveData.recentApplications.length === 0 ? (
                          <div className="px-5 py-5 text-[13px] text-[#6A7C85]">
                            Chưa có hồ sơ ứng tuyển mới.{' '}
                            <Link
                              to="/recruiter/jobs/create"
                              className="text-[#005F78] font-semibold hover:underline"
                            >
                              Đăng tin tuyển dụng ngay
                            </Link>
                          </div>
                        ) : (
                          <div className="divide-y divide-[#E5E9F0]">
                            {liveData.recentApplications.map((app) => {
                              const appId = app.id || app.applicationId;
                              return (
                                <Link
                                  key={appId}
                                  to="/recruiter/applications"
                                  className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAFBFD] transition-colors"
                                >
                                  <div className="min-w-0">
                                    <p className="text-[14px] font-semibold text-[#152329] truncate">
                                      {app.candidateName || app.jobSeekerName || 'Ứng viên'}
                                    </p>
                                    <p className="text-[12px] text-[#6A7C85] truncate mt-0.5">
                                      {app.jobTitle || 'Vị trí tuyển dụng'}
                                      {app.cvTitle ? ` · ${app.cvTitle}` : ''}
                                    </p>
                                  </div>
                                  <StatusBadge
                                    status={app.applicationStatus || 'APPLIED'}
                                    size="sm"
                                  />
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </>
                    )}

                    <div className="px-5 py-3 bg-[#FAFBFD] border-t border-[#E5E9F0] flex items-center justify-between gap-3 text-[12px]">
                      <span className="inline-flex items-center gap-1.5 text-[#6A7C85]">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Đồng bộ thời gian thực</span>
                      </span>
                      <Link
                        to="/recruiter/applications"
                        className="font-semibold text-[#005F78] hover:text-[#D98218] inline-flex items-center gap-1 transition-colors"
                      >
                        <span>Mở bảng ứng viên</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Điều khiển trượt slide (đồng bộ 100% rounded-[4px]) */}
            <div className="mt-8 pt-4 border-t border-white/15 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                {heroSlides.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setCurrentSlideIdx(idx)}
                    className={`h-1.5 rounded-[4px] transition-all cursor-pointer ${
                      currentSlideIdx === idx
                        ? 'w-8 bg-[#D98218]'
                        : 'w-3 bg-white/35 hover:bg-white/60'
                    }`}
                    aria-label={`Slide ${idx + 1}`}
                  />
                ))}
                <span className="ml-2 text-[12px] text-[#9FC5D1] tabular-nums">
                  0{currentSlideIdx + 1} / 0{heroSlides.length}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handlePrevSlide}
                  className="w-8 h-8 rounded-[4px] border border-white/25 bg-[#00222C]/40 hover:bg-[#00222C]/75 text-white flex items-center justify-center transition-colors cursor-pointer"
                  aria-label="Slide trước"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextSlide}
                  className="w-8 h-8 rounded-[4px] border border-white/25 bg-[#00222C]/40 hover:bg-[#00222C]/75 text-white flex items-center justify-center transition-colors cursor-pointer"
                  aria-label="Slide tiếp theo"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Giải pháp tuyển dụng (Danh sách nội tuyến trong 1 SectionCard thay cho 4 thẻ lặp) */}
        <section
          id="solutions"
          className="max-w-[1384px] mx-auto px-4 sm:px-6 py-10 sm:py-12 scroll-mt-16"
        >
          <SectionCard
            title="Công cụ tuyển dụng tập trung cho đội ngũ HR"
            subtitle="Bộ công cụ đồng bộ giúp doanh nghiệp đăng tin rõ ràng, sàng lọc hồ sơ nhanh và theo dõi hiệu suất tuyển dụng minh bạch."
            size="md"
            bodyClassName="p-0"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 divide-[#E5E9F0]">
              {SOLUTIONS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className={`p-6 flex items-start gap-4 ${
                      idx % 2 === 1 ? 'md:border-l md:border-[#E5E9F0]' : ''
                    } ${idx >= 2 ? 'md:border-t md:border-[#E5E9F0]' : ''}`}
                  >
                    <Icon className="w-5 h-5 text-[#005F78] shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <h3 className="font-semibold text-[15px] leading-[22px] text-[#152329]">
                        {item.title}
                      </h3>
                      <p className="text-[13px] text-[#465860] leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </SectionCard>
        </section>

        {/* Quy trình 4 bước */}
        <section className="bg-white border-y border-[#E5E9F0] py-10 sm:py-12">
          <div className="max-w-[1384px] mx-auto px-4 sm:px-6">
            <div className="max-w-2xl mb-6 space-y-1">
              <p className="text-[12px] font-semibold uppercase tracking-wider text-[#005F78]">
                Quy trình triển khai
              </p>
              <h2 className="text-[22px] sm:text-[26px] leading-[1.25] font-bold text-[#152329] tracking-tight">
                Bắt đầu tuyển dụng trong 4 bước
              </h2>
              <p className="text-[14px] text-[#465860]">
                Khởi tạo hồ sơ doanh nghiệp và kích hoạt tin tuyển dụng đầu tiên chỉ trong vài phút.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 border border-[#D5E2E7] rounded-[4px] divide-y md:divide-y-0 md:divide-x divide-[#E5E9F0] bg-[#FAFBFD]">
              {STEPS.map((step) => (
                <div key={step.num} className="p-5 sm:p-6 space-y-2">
                  <span className="inline-block text-[12px] font-bold uppercase tracking-wide tabular-nums text-[#005F78]">
                    Bước {step.num}
                  </span>
                  <h3 className="font-semibold text-[15px] text-[#152329]">
                    {step.title}
                  </h3>
                  <p className="text-[13px] text-[#465860] leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Form Nhận Tư Vấn */}
        <section
          id="contact"
          className="max-w-[1384px] mx-auto px-4 sm:px-6 py-10 sm:py-12 scroll-mt-16"
        >
          <div
            className="text-white rounded-[4px] p-6 sm:p-8 border border-[#003B4C]"
            style={{
              backgroundImage: 'linear-gradient(270deg, #006D87 0%, #002F3D 74%)',
            }}
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              {/* Cột trái */}
              <div className="lg:col-span-5 space-y-4">
                <p className="text-[12px] font-semibold uppercase tracking-wider text-[#F6B458]">
                  Tư vấn doanh nghiệp 1-1
                </p>
                <h3 className="text-[22px] sm:text-[26px] font-bold leading-tight">
                  Cần giải pháp tuyển dụng phù hợp quy mô công ty?
                </h3>
                <p className="text-[14px] text-[#CBE0E7] leading-relaxed">
                  Để lại thông tin doanh nghiệp, chuyên viên của Jobloria sẽ liên hệ phân tích nhu cầu và hỗ trợ kích hoạt tài khoản nhanh chóng.
                </p>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-[13px] text-[#CBE0E7]">
                  <span className="inline-flex items-center gap-2">
                    <Phone className="w-4 h-4 text-[#F6B458] shrink-0" />
                    <strong className="text-white tabular-nums">1900 6868 (Ext: 2)</strong>
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <Mail className="w-4 h-4 text-[#F6B458] shrink-0" />
                    <strong className="text-white">recruiter@jobloria.vn</strong>
                  </span>
                </div>
              </div>

              {/* Cột phải: Form */}
              <div className="lg:col-span-7 bg-white text-[#152329] rounded-[4px] border border-[#D5E2E7] p-5 sm:p-6">
                <form onSubmit={handleContactSubmit} className="space-y-4">
                  <div>
                    <label className="text-[13px] font-semibold text-[#152329] block mb-1.5">
                      Tên doanh nghiệp / Công ty <span className="text-[#C83E2B]">*</span>
                    </label>
                    <input
                      type="text"
                      value={contactForm.companyName}
                      onChange={(e) =>
                        setContactForm({ ...contactForm, companyName: e.target.value })
                      }
                      placeholder="Ví dụ: Công ty Cổ phần Công nghệ XYZ"
                      className="w-full h-10 px-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[14px] text-[#152329] placeholder:text-[#6A7C85] focus:outline-none focus:border-[#005F78]"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="text-[13px] font-semibold text-[#152329] block mb-1.5">
                        Số điện thoại <span className="text-[#C83E2B]">*</span>
                      </label>
                      <input
                        type="tel"
                        value={contactForm.phone}
                        onChange={(e) =>
                          setContactForm({ ...contactForm, phone: e.target.value })
                        }
                        placeholder="Ví dụ: 0912 345 678"
                        className="w-full h-10 px-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[14px] text-[#152329] placeholder:text-[#6A7C85] focus:outline-none focus:border-[#005F78]"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-[13px] font-semibold text-[#152329] block mb-1.5">
                        Email công việc <span className="text-[#C83E2B]">*</span>
                      </label>
                      <input
                        type="email"
                        value={contactForm.email}
                        onChange={(e) =>
                          setContactForm({ ...contactForm, email: e.target.value })
                        }
                        placeholder="hr@company.com"
                        className="w-full h-10 px-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[14px] text-[#152329] placeholder:text-[#6A7C85] focus:outline-none focus:border-[#005F78]"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[13px] font-semibold text-[#152329] block mb-1.5">
                      Quy mô vị trí cần tuyển
                    </label>
                    <SelectDropdown
                      value={contactForm.hiringNeeds}
                      onChange={(val) =>
                        setContactForm({ ...contactForm, hiringNeeds: val })
                      }
                      options={HIRING_NEED_OPTIONS}
                      placeholder="Chọn quy mô tuyển dụng"
                      buttonClassName="w-full"
                      menuWidthClass="w-full"
                      ariaLabel="Quy mô vị trí cần tuyển"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full h-10 px-5 rounded-[4px] bg-[#D98218] hover:bg-[#BF6F0E] disabled:opacity-60 text-white font-semibold text-[14px] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    {isSubmitting ? (
                      <span>Đang gửi thông tin...</span>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>Gửi yêu cầu tư vấn ngay</span>
                      </>
                    )}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </section>

        {/* Câu hỏi thường gặp */}
        <section className="max-w-[1384px] mx-auto px-4 sm:px-6 pb-14">
          <div className="max-w-2xl mb-6 space-y-1">
            <p className="text-[12px] font-semibold uppercase tracking-wider text-[#005F78]">
              Giải đáp thắc mắc
            </p>
            <h2 className="text-[22px] sm:text-[26px] font-bold text-[#152329] tracking-tight">
              Những câu hỏi thường gặp
            </h2>
          </div>

          <div className="bg-white border border-[#D5E2E7] rounded-[4px] divide-y divide-[#E5E9F0]">
            {FAQS.map((faq, index) => {
              const isOpen = openFaq === index;
              return (
                <div key={index}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left font-semibold text-[15px] text-[#152329] hover:text-[#005F78] transition-colors cursor-pointer"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform duration-150 ${
                        isOpen ? 'rotate-180 text-[#005F78]' : 'text-[#6A7C85]'
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        key="faq-content"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: 'easeInOut' }}
                        className="overflow-hidden"
                      >
                        <div className="px-5 pb-4 text-[14px] text-[#465860] leading-relaxed">
                          {faq.answer}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <RecruiterFooter />
    </div>
  );
};

export default RecruiterLandingPage;
