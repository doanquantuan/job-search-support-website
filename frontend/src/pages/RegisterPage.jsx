import { Link } from "react-router-dom";
import { RegisterForm } from "@/features/auth/components/RegisterForm";
import { StatusTrack } from "@/components/ui";

export function RegisterPage() {
  return (
    <div className="min-h-screen w-full bg-mist text-ink grid grid-cols-1 lg:grid-cols-12">
      {/* Trái: Form căn trái rộng ~400px */}
      <div className="lg:col-span-6 bg-surface flex flex-col justify-between px-6 sm:px-12 py-8">
        <div>
          <Link
            to="/"
            className="inline-flex items-baseline text-[20px] font-bold tracking-tight"
          >
            <span className="text-ink">Job</span>
            <span className="text-petrol-700">loria</span>
          </Link>
        </div>

        <div className="w-full max-w-[400px] my-auto py-8">
          <RegisterForm />
        </div>

        <p className="text-[13px] text-ink-faint">
          © 2026 Jobloria ·{" "}
          <Link to="/privacy" className="hover:text-petrol-700 underline">
            Bảo mật
          </Link>{" "}
          ·{" "}
          <Link to="/terms" className="hover:text-petrol-700 underline">
            Điều khoản
          </Link>
        </p>
      </div>

      {/* Phải: Khối petrol-800 đặc + StatusTrack dựng bằng component thật */}
      <div className="hidden lg:flex lg:col-span-6 bg-petrol-800 text-white flex-col justify-center p-12 xl:p-16">
        <div className="space-y-8 max-w-lg">
          <h2 className="text-[28px] leading-[1.25] font-bold text-white">
            Tìm việc IT có lương rõ ràng và lịch sử xét duyệt.
          </h2>

          <div className="bg-surface text-ink rounded-surface p-5 border border-line space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <div>
                <p className="text-[15px] font-semibold text-ink">
                  Frontend Developer (React / TypeScript)
                </p>
                <p className="text-[13px] text-ink-soft">
                  Hà Nội · Tại văn phòng
                </p>
              </div>
              <StatusTrack status="REVIEWING" variant="compact" />
            </div>
            <StatusTrack
              status="REVIEWING"
              history={[
                { status: "APPLIED", timestamp: "24/11 08:40" },
                { status: "VIEWED", timestamp: "24/11 16:15" },
                { status: "REVIEWING", timestamp: "25/11 11:00" },
              ]}
              variant="full"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default RegisterPage;
