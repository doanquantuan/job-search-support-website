import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  fadeInUp,
  staggerContainer,
  slideCrossfade,
} from '@/lib/motionVariants';
import { useScrollAnimation } from '@/hooks/useScrollAnimation';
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
} from 'lucide-react';
import { RecruiterHeader } from '@/features/recruiter/components/RecruiterHeader';
import { RecruiterFooter } from '@/features/recruiter/components/RecruiterFooter';
import { SelectDropdown } from '@/components/common/SelectDropdown';
import { useAuthStore } from '@/store/useAuthStore';
import { toast } from '@/store/useToastStore';

const RECRUITER_BANNERS = [
  {
    id: 1,
    title: 'Tuyển Dụng Nhân Tài Nhanh Chóng & Chuẩn Xác Cùng Jobloria',
    imageUrl: '/banners/banner-recruiter-1.svg',
    target: '#contact',
  },
  {
    id: 2,
    title: 'Xây Dựng Thương Hiệu Tuyển Dụng & Thu Hút Nhân Tài Đẳng Cấp',
    imageUrl: '/banners/banner-recruiter-2.svg',
    target: '#contact',
  },
];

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
    meta: 'Tối ưu quy trình đăng tin',
  },
  {
    icon: Search,
    title: 'Sàng lọc hồ sơ CV đa chiều',
    desc: 'Phân loại hồ sơ ứng viên theo kỹ năng chuyên môn, kinh nghiệm, vị trí và trạng thái xử lý ngay trên một màn hình.',
    meta: 'Lọc hồ sơ trực quan',
  },
  {
    icon: Users,
    title: 'Quản lý ứng tuyển ATS tinh gọn',
    desc: 'Theo dõi tiến trình từng ứng viên (Đã nộp, Đã xem, Đang duyệt, Phỏng vấn, Trúng tuyển) và phản hồi kịp thời.',
    meta: 'Quy trình tuyển dụng minh bạch',
  },
  {
    icon: Award,
    title: 'Định vị thương hiệu tuyển dụng',
    desc: 'Trang hồ sơ công ty có xác thực pháp lý, giới thiệu môi trường làm việc và chế độ đãi ngộ rõ ràng tới ứng viên.',
    meta: 'Hồ sơ doanh nghiệp xác thực',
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
  const { user, logout } = useAuthStore();
  const location = useLocation();
  const [openFaq, setOpenFaq] = useState(0);
  const [currentBannerIdx, setCurrentBannerIdx] = useState(0);

  useEffect(() => {
    if (user && user.role === 'JOB_SEEKER') {
      logout();
    }
  }, [user, logout]);

  const solutionsScroll = useScrollAnimation(0.1);
  const stepsScroll = useScrollAnimation(0.1);
  const contactScroll = useScrollAnimation(0.15);
  const faqScroll = useScrollAnimation(0.1);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentBannerIdx((prev) => (prev + 1) % RECRUITER_BANNERS.length);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  const handlePrevBanner = () => {
    setCurrentBannerIdx((prev) => (prev - 1 + RECRUITER_BANNERS.length) % RECRUITER_BANNERS.length);
  };

  const handleNextBanner = () => {
    setCurrentBannerIdx((prev) => (prev + 1) % RECRUITER_BANNERS.length);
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
      toast.error('Thiếu thông tin', 'Vui lòng điền đầy đủ Tên công ty, Số điện thoại và Email liên hệ.');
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

  return (
    <div className="min-h-screen bg-[#F4F7F9] flex flex-col font-sans text-[#152329]">
      <RecruiterHeader />

      <main className="flex-1">
        {/* Hero Banner */}
        <section className="w-full pb-8 sm:pb-10">
          <div className="w-full relative overflow-hidden bg-[#002F3D] group">
            <div className="relative w-full aspect-[21/9] sm:aspect-[24/9] md:aspect-[28/9] min-h-[240px] sm:min-h-[380px] md:min-h-[440px] max-h-[520px]">
              <AnimatePresence mode="wait">
                <motion.img
                  key={currentBannerIdx}
                  src={RECRUITER_BANNERS[currentBannerIdx].imageUrl}
                  alt={RECRUITER_BANNERS[currentBannerIdx].title}
                  variants={slideCrossfade}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="absolute inset-0 w-full h-full object-cover object-center"
                />
              </AnimatePresence>

              <button
                type="button"
                onClick={handlePrevBanner}
                className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-[4px] bg-[#00222C]/65 hover:bg-[#00222C]/90 text-white flex items-center justify-center transition-colors cursor-pointer z-10"
                aria-label="Slide trước"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={handleNextBanner}
                className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-[4px] bg-[#00222C]/65 hover:bg-[#00222C]/90 text-white flex items-center justify-center transition-colors cursor-pointer z-10"
                aria-label="Slide tiếp theo"
              >
                <ChevronRight className="w-5 h-5" />
              </button>

              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 z-10">
                {RECRUITER_BANNERS.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCurrentBannerIdx(idx)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      currentBannerIdx === idx
                        ? 'w-7 bg-[#D98218]'
                        : 'w-2 bg-white/50 hover:bg-white/80'
                    }`}
                    aria-label={`Slide ${idx + 1}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Giải pháp tuyển dụng */}
        <section
          id="solutions"
          ref={solutionsScroll.ref}
          className="max-w-[1384px] mx-auto px-4 sm:px-6 py-10 sm:py-12 scroll-mt-16"
        >
          <div className="max-w-2xl mb-8 space-y-2">
            <p className="text-[12px] font-semibold uppercase tracking-wider text-[#005F78]">
              Giải pháp doanh nghiệp
            </p>
            <h2 className="text-[24px] sm:text-[28px] leading-[1.25] font-bold text-[#152329] tracking-tight">
              Công cụ tuyển dụng tập trung cho đội ngũ HR
            </h2>
            <p className="text-[14px] text-[#465860] leading-relaxed">
              Bộ công cụ đồng bộ giúp doanh nghiệp đăng tin rõ ràng, sàng lọc hồ sơ nhanh và theo dõi hiệu suất tuyển dụng minh bạch.
            </p>
          </div>

          <motion.div
            variants={staggerContainer(0.08, 0.05)}
            initial="hidden"
            animate={solutionsScroll.isInView ? 'visible' : 'hidden'}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5"
          >
            {SOLUTIONS.map((item) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  variants={fadeInUp}
                  className="bg-white border border-[#D5E2E7] hover:border-[#005F78] transition-colors p-6 rounded-[4px] flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <Icon className="w-6 h-6 text-[#005F78]" />
                    <h3 className="font-semibold text-[16px] leading-[22px] text-[#152329]">
                      {item.title}
                    </h3>
                    <p className="text-[13px] text-[#465860] leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                  <div className="pt-4 mt-5 border-t border-[#E5E9F0] text-[12px] font-semibold text-[#005F78]">
                    {item.meta}
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </section>

        {/* Quy trình 4 bước */}
        <section ref={stepsScroll.ref} className="bg-white border-y border-[#E5E9F0] py-12">
          <div className="max-w-[1384px] mx-auto px-4 sm:px-6">
            <div className="max-w-2xl mb-8 space-y-1.5">
              <p className="text-[12px] font-semibold uppercase tracking-wider text-[#005F78]">
                Quy trình triển khai
              </p>
              <h2 className="text-[24px] sm:text-[28px] leading-[1.25] font-bold text-[#152329] tracking-tight">
                Bắt đầu tuyển dụng trong 4 bước
              </h2>
              <p className="text-[14px] text-[#465860]">
                Khởi tạo hồ sơ doanh nghiệp và kích hoạt tin tuyển dụng đầu tiên chỉ trong vài phút.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 border border-[#D5E2E7] rounded-[4px] divide-y md:divide-y-0 md:divide-x divide-[#E5E9F0] bg-[#FAFBFD]">
              {STEPS.map((step) => (
                <div key={step.num} className="p-6 space-y-2.5">
                  <span className="inline-block text-[13px] font-bold tabular-nums text-[#005F78]">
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
          ref={contactScroll.ref}
          className="max-w-[1384px] mx-auto px-4 sm:px-6 py-12 scroll-mt-16"
        >
          <div
            className="text-white rounded-[4px] p-6 sm:p-10 border border-[#003B4C]"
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
                <h3 className="text-[24px] sm:text-[28px] font-bold leading-tight">
                  Cần giải pháp tuyển dụng phù hợp quy mô công ty?
                </h3>
                <p className="text-[14px] text-[#CBE0E7] leading-relaxed">
                  Để lại thông tin doanh nghiệp, chuyên viên của Jobloria sẽ liên hệ phân tích nhu cầu và hỗ trợ kích hoạt tài khoản nhanh chóng.
                </p>

                <div className="space-y-2 pt-2 text-[13px] text-[#CBE0E7]">
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-[#D98218] shrink-0" />
                    <span>
                      Hotline tuyển dụng: <strong className="text-white tabular-nums">1900 6868 (Ext: 2)</strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-[#D98218] shrink-0" />
                    <span>
                      Email: <strong className="text-white">recruiter@jobloria.vn</strong>
                    </span>
                  </div>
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
                      onChange={(e) => setContactForm({ ...contactForm, companyName: e.target.value })}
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
                        onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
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
                        onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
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
                      onChange={(val) => setContactForm({ ...contactForm, hiringNeeds: val })}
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
        <section ref={faqScroll.ref} className="max-w-[1384px] mx-auto px-4 sm:px-6 pb-14">
          <div className="max-w-2xl mb-6 space-y-1.5">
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
