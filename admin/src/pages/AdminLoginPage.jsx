import { useId, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  Lock,
  Mail,
  AlertCircle,
  Eye,
  EyeOff,
  RefreshCw,
  ArrowLeft,
  Sun,
  Moon,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAdminAuthStore } from "@/store/useAdminAuthStore";
import { useUIStore } from "@/store/useUIStore";
import logo from "@/assets/logo.png";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const getClientPortalUrl = () => {
  if (import.meta.env.VITE_CLIENT_URL) {
    return import.meta.env.VITE_CLIENT_URL;
  }
  if (typeof window !== "undefined" && window.location.hostname.startsWith("admin.")) {
    return window.location.origin.replace("://admin.", "://");
  }
  return "http://localhost:3000";
};

const getRedirectTarget = (locationState) => {
  const from = locationState?.from;
  if (!from || typeof from.pathname !== "string") return "/";
  if (!from.pathname.startsWith("/") || from.pathname === "/login") return "/";
  return `${from.pathname}${from.search || ""}${from.hash || ""}`;
};

export function AdminLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const emailId = useId();
  const passwordId = useId();

  const { login, isLoading, isAuthenticated, adminUser } = useAdminAuthStore();
  const { isDark, toggleTheme } = useUIStore();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const redirectTo = getRedirectTarget(location.state);
  const clientPortalUrl = getClientPortalUrl();

  if (isAuthenticated && adminUser?.role === "ADMIN") {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError("Vui lòng điền đầy đủ Email và Mật khẩu.");
      return;
    }

    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError("Định dạng email không hợp lệ.");
      return;
    }

    const res = await login(trimmedEmail, password);
    if (res.success) {
      navigate(redirectTo, { replace: true });
    } else {
      setError(res.message);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-background relative">
      <div className="absolute top-4 right-4 z-20">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          className="h-9 w-9 text-muted-foreground hover:text-foreground"
          aria-label={isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
          title={isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
        >
          {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
        </Button>
      </div>

      <main className="w-full max-w-sm space-y-6 relative z-10">
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="flex items-center justify-center px-5 py-3 rounded-lg bg-secondary dark:bg-[#0f2238] border border-border/40 shadow-sm">
            <img src={logo} alt="Jobloria" className="h-9 w-auto object-contain" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Quản trị Jobloria
          </h1>
        </div>

        <Card className="shadow-sm border-border/80 bg-card">
          <CardHeader className="pb-4">
            <CardTitle className="text-2xl font-semibold leading-tight text-center">Đăng nhập</CardTitle>
          </CardHeader>
          <CardContent>
            {error && (
              <div
                role="alert"
                aria-live="polite"
                className="mb-4 flex items-start gap-2.5 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm font-medium leading-relaxed"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor={emailId}
                  className="text-sm font-medium text-foreground block"
                >
                  Email
                </label>
                <div className="relative">
                  <Mail
                    className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none"
                    aria-hidden="true"
                  />
                  <Input
                    id={emailId}
                    type="email"
                    placeholder="admin@jobloria.click"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError("");
                    }}
                    className="pl-9 h-10 text-sm"
                    disabled={isLoading}
                    autoComplete="email"
                    aria-invalid={Boolean(error)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor={passwordId}
                  className="text-sm font-medium text-foreground block"
                >
                  Mật khẩu
                </label>
                <div className="relative">
                  <Lock
                    className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none"
                    aria-hidden="true"
                  />
                  <Input
                    id={passwordId}
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError("");
                    }}
                    className="pl-9 pr-10 h-10 text-sm"
                    disabled={isLoading}
                    autoComplete="current-password"
                    aria-invalid={Boolean(error)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    disabled={isLoading}
                    aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    aria-pressed={showPassword}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50 transition-colors"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                disabled={isLoading}
                className="w-full h-10 text-sm font-semibold shadow-sm gap-2 mt-2"
              >
                {isLoading ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Đang đăng nhập...</span>
                  </>
                ) : (
                  <span>Đăng nhập</span>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="text-center">
          <a
            href={clientPortalUrl}
            className="inline-flex items-center gap-1.5 text-sm text-foreground/75 hover:text-foreground transition-colors font-medium"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Quay lại cổng người dùng</span>
          </a>
        </div>
      </main>
    </div>
  );
}

export default AdminLoginPage;
