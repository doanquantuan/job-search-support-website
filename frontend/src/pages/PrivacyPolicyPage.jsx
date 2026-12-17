import React from "react";
import { Link } from "react-router-dom";
import { AppHeader } from "@/components/common/AppHeader";
import { AppFooter } from "@/components/common/AppFooter";
import { SectionCard } from "@/components/common/SectionCard";

export const PrivacyPolicyPage = () => {
  return (
    <div className="min-h-screen bg-[#F4F7F9] flex flex-col font-sans text-[#152329]">
      <AppHeader />

      <main className="flex-1 max-w-[760px] w-full mx-auto px-4 py-8">
        <SectionCard
          title="Chính sách bảo mật"
          subtitle="Cập nhật lần cuối: 28/11/2026 · Áp dụng cho nền tảng Jobloria (jobloria.click)"
          size="lg"
          bodyClassName="p-6 sm:p-8 space-y-6"
        >

          <section className="space-y-2 text-[14px] text-[#465860] leading-relaxed max-w-[56ch] [text-wrap:pretty]">
            <h2 className="text-[20px] leading-[26px] font-semibold text-[#152329]">
              1. Thông tin chúng tôi thu thập
            </h2>
            <p>
              Khi bạn đăng ký tài khoản hoặc sử dụng dịch vụ tìm việc và tuyển dụng trên Jobloria, chúng tôi thu thập các thông tin sau:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <strong>Thông tin tài khoản:</strong> Họ tên, địa chỉ email, ảnh đại diện (bao gồm thông tin cơ bản khi bạn đăng nhập qua Google OAuth hoặc Facebook).
              </li>
              <li>
                <strong>Hồ sơ ứng viên &amp; CV:</strong> Số điện thoại, kinh nghiệm làm việc, học vấn, kỹ năng và tệp CV bạn chủ động tải lên.
              </li>
              <li>
                <strong>Thông tin doanh nghiệp (Nhà tuyển dụng):</strong> Tên công ty, mã số thuế/giấy phép kinh doanh, địa chỉ và tin tuyển dụng.
              </li>
            </ul>
          </section>

          <section className="space-y-2 text-[14px] text-[#465860] leading-relaxed max-w-[56ch] [text-wrap:pretty]">
            <h2 className="text-[20px] leading-[26px] font-semibold text-[#152329]">
              2. Mục đích sử dụng thông tin
            </h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Xác thực danh tính, duy trì phiên đăng nhập và bảo vệ tài khoản của bạn.</li>
              <li>Kết nối hồ sơ ứng viên với nhà tuyển dụng khi bạn chủ động nộp đơn ứng tuyển.</li>
              <li>Gửi thông báo về trạng thái ứng tuyển, việc làm phù hợp và phản hồi từ doanh nghiệp.</li>
              <li>Cải thiện chất lượng tìm kiếm việc làm và ngăn chặn hành vi gian lận, tin tuyển dụng vi phạm.</li>
            </ul>
          </section>

          <section className="space-y-2 text-[14px] text-[#465860] leading-relaxed max-w-[56ch] [text-wrap:pretty]">
            <h2 className="text-[20px] leading-[26px] font-semibold text-[#152329]">
              3. Chia sẻ và bảo vệ dữ liệu
            </h2>
            <p>
              Jobloria không bán hoặc cho thuê dữ liệu cá nhân của người dùng cho bên thứ ba. Hồ sơ và CV của bạn chỉ được chia sẻ với nhà tuyển dụng tại các vị trí bạn chủ động ứng tuyển hoặc khi bạn cho phép công khai hồ sơ. Mật khẩu và phiên đăng nhập được mã hóa theo tiêu chuẩn bảo mật hiện hành.
            </p>
          </section>

          <section className="space-y-2 text-[14px] text-[#465860] leading-relaxed max-w-[56ch] [text-wrap:pretty]">
            <h2 className="text-[20px] leading-[26px] font-semibold text-[#152329]">
              4. Quyền của người dùng
            </h2>
            <p>
              Bạn có quyền xem, chỉnh sửa thông tin cá nhân, gỡ bỏ CV đã tải lên hoặc yêu cầu xóa tài khoản bất cứ lúc nào thông qua trang{" "}
              <Link to="/profile" className="text-primary font-medium hover:underline">
                Hồ sơ cá nhân
              </Link>{" "}
              hoặc liên hệ đội ngũ hỗ trợ.
            </p>
          </section>

          <section className="space-y-2 text-[14px] text-[#465860] leading-relaxed max-w-[56ch] [text-wrap:pretty]">
            <h2 className="text-[20px] leading-[26px] font-semibold text-[#152329]">
              5. Thông tin liên hệ
            </h2>
            <p>
              Nếu có câu hỏi liên quan đến chính sách bảo mật hoặc quyền riêng tư, vui lòng liên hệ qua email:{" "}
              <a href="mailto:support@jobloria.click" className="text-primary font-medium hover:underline">
                support@jobloria.click
              </a>
              .
            </p>
          </section>

          <div className="pt-4 border-t border-[#E5E9F0] flex items-center justify-between text-[13px] text-[#4F616A]">
            <Link to="/terms" className="text-[#005F78] font-medium hover:text-[#9A5506] hover:underline">
              Xem Điều khoản sử dụng →
            </Link>
            <Link to="/" className="hover:text-[#152329]">
              Về trang chủ
            </Link>
          </div>
        </SectionCard>
      </main>

      <AppFooter />
    </div>
  );
};

export default PrivacyPolicyPage;
