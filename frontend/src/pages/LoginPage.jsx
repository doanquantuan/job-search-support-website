import { Link } from "react-router-dom";
import { LoginForm } from "@/features/auth/components/LoginForm";
import { StatusTrack } from "@/components/ui";

export function LoginPage() {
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
          <LoginForm mode="candidate" />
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
            Nộp đơn xong, biết ngay nhà tuyển dụng đã xem chưa.
          </h2>

          <div className="bg-surface text-ink rounded-surface p-5 border border-line space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <div>
                <p className="text-[15px] font-semibold text-ink">
                  Senior Backend Developer (Node.js)
                </p>
                <p className="text-[13px] text-ink-soft">
                  TP. Hồ Chí Minh · Hybrid
                </p>
              </div>
              <StatusTrack status="INTERVIEW" variant="compact" />
            </div>
            <StatusTrack
              status="INTERVIEW"
              history={[
                { status: "APPLIED", timestamp: "24/11 09:12" },
                { status: "VIEWED", timestamp: "24/11 14:05" },
                { status: "REVIEWING", timestamp: "25/11 10:30" },
                { status: "INTERVIEW", timestamp: "27/11 15:00" },
              ]}
              variant="full"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
