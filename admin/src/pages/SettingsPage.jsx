import { useState, useEffect, useCallback } from "react";
import {
  Server,
  User,
  AlertCircle,
  RefreshCw,
  Cpu,
  Sun,
  Moon,
  Mail,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAdminAuthStore } from "@/store/useAdminAuthStore";
import { useUIStore } from "@/store/useUIStore";
import { useToastStore } from "@/store/useToastStore";
import apiClient from "@/lib/apiClient";

const HTTP_SERVICES = [
  { name: "Cổng API Gateway", url: "http://localhost:5008/health", port: 5008 },
  { name: "Dịch vụ xác thực", url: "http://localhost:5001/health", port: 5001 },
  { name: "Dịch vụ người dùng", url: "http://localhost:5002/health", port: 5002 },
  { name: "Dịch vụ doanh nghiệp", url: "http://localhost:5003/health", port: 5003 },
  { name: "Dịch vụ việc làm", url: "http://localhost:5004/health", port: 5004 },
  { name: "Dịch vụ ứng tuyển", url: "http://localhost:5005/health", port: 5005 },
];

export function SettingsPage() {
  const { adminUser } = useAdminAuthStore();
  const { isDark, toggleTheme, isSidebarCollapsed, toggleSidebar } = useUIStore();
  const toast = useToastStore();

  const [servicesHealth, setServicesHealth] = useState(() =>
    HTTP_SERVICES.map((service) => ({
      ...service,
      status: "checking",
      latency: "---",
    }))
  );
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);

  const checkServicesHealth = useCallback(async (notify = false) => {
    setCheckingHealth(true);
    const updated = await Promise.all(
      HTTP_SERVICES.map(async (service) => {
        const start = performance.now();
        try {
          const res = await fetch(service.url, { method: "GET" });
          const latency = `${Math.round(performance.now() - start)}ms`;
          return {
            ...service,
            status: res.ok ? "healthy" : "offline",
            latency,
          };
        } catch {
          return {
            ...service,
            status: "offline",
            latency: "---",
          };
        }
      })
    );
    setServicesHealth(updated);
    setCheckingHealth(false);
    if (notify) {
      toast.success("Đã cập nhật trạng thái kết nối các dịch vụ.");
    }
  }, [toast]);

  useEffect(() => {
    checkServicesHealth(false);
  }, [checkServicesHealth]);

  const handleRequestPasswordReset = async () => {
    if (!adminUser?.email) {
      toast.error("Không tìm thấy email tài khoản quản trị.");
      return;
    }
    setSendingReset(true);
    try {
      const res = await apiClient.post("/auth/forgot-password", {
        email: adminUser.email,
      });
      toast.success(
        res.data?.message || "Đã gửi hướng dẫn đặt lại mật khẩu về email quản trị."
      );
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Không thể gửi yêu cầu đặt lại mật khẩu."
      );
    } finally {
      setSendingReset(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight uppercase">Cài đặt hệ thống</h1>
      </div>

      <Tabs defaultValue="account" className="space-y-6">
        <TabsList className="flex flex-wrap h-auto gap-1">
          <TabsTrigger value="account" className="text-xs gap-1.5 py-1.5 px-3">
            <User className="h-3.5 w-3.5" />
            <span>Tài khoản & Giao diện</span>
          </TabsTrigger>
          <TabsTrigger value="services" className="text-xs gap-1.5 py-1.5 px-3">
            <Server className="h-3.5 w-3.5" />
            <span>Trạng thái dịch vụ</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="account" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="border-border/80">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">Thông tin quản trị viên</CardTitle>
                <CardDescription className="text-xs">
                  Tài khoản đang đăng nhập hiện tại
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                <dl className="space-y-3">
                  <div>
                    <dt className="text-muted-foreground">Họ và tên</dt>
                    <dd className="mt-0.5 font-semibold text-foreground text-sm">
                      {adminUser?.fullName || "Quản trị viên"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Email đăng nhập</dt>
                    <dd className="mt-0.5 text-foreground">
                      {adminUser?.email || "---"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Vai trò</dt>
                    <dd className="mt-1">
                      <Badge variant="secondary" className="text-xs bg-primary/10 text-primary border-primary/20">
                        Quản trị viên
                      </Badge>
                    </dd>
                  </div>
                </dl>

                <div className="pt-3 border-t border-border/60 space-y-2">
                  <div className="font-medium text-foreground">Đặt lại mật khẩu</div>
                  <p className="text-muted-foreground leading-relaxed">
                    Gửi liên kết đặt lại mật khẩu qua email quản trị đang sử dụng.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={sendingReset || !adminUser?.email}
                    onClick={handleRequestPasswordReset}
                    className="h-9 text-xs gap-1.5"
                  >
                    {sendingReset ? (
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Mail className="h-3.5 w-3.5" />
                    )}
                    <span>Gửi email đặt lại mật khẩu</span>
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/80">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">Tùy chọn hiển thị</CardTitle>
                <CardDescription className="text-xs">
                  Áp dụng ngay trên trình duyệt hiện tại
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex items-center justify-between gap-4 p-3 rounded-lg border border-border">
                  <div>
                    <div className="font-semibold text-foreground">Chế độ màu giao diện</div>
                    <div className="text-muted-foreground mt-0.5">
                      {isDark ? "Đang dùng giao diện tối" : "Đang dùng giao diện sáng"}
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={toggleTheme}
                    className="h-9 text-xs gap-1.5 shrink-0"
                  >
                    {isDark ? (
                      <>
                        <Sun className="h-3.5 w-3.5 text-amber-400" />
                        <span>Chế độ sáng</span>
                      </>
                    ) : (
                      <>
                        <Moon className="h-3.5 w-3.5" />
                        <span>Chế độ tối</span>
                      </>
                    )}
                  </Button>
                </div>

                <div className="flex items-center justify-between gap-4 p-3 rounded-lg border border-border">
                  <div>
                    <div className="font-semibold text-foreground">Thanh điều hướng bên trái</div>
                    <div className="text-muted-foreground mt-0.5">
                      {isSidebarCollapsed ? "Đang thu gọn" : "Đang mở rộng"}
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={toggleSidebar}
                    className="h-9 text-xs shrink-0"
                  >
                    {isSidebarCollapsed ? "Mở rộng" : "Thu gọn"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="services" className="space-y-4">
          <Card className="border-border/80">
            <CardHeader className="pb-3 flex flex-row items-center justify-between gap-3">
              <div>
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-primary" />
                  <span>Tình trạng kết nối các dịch vụ</span>
                </CardTitle>
                <CardDescription className="text-xs mt-0.5">
                  Kiểm tra trực tiếp qua điểm cuối /health của từng microservice
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => checkServicesHealth(true)}
                disabled={checkingHealth}
                className="h-8 text-xs gap-1.5 shrink-0"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${checkingHealth ? "animate-spin" : ""}`} />
                <span>Kiểm tra lại</span>
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-border/60">
                {servicesHealth.map((service) => (
                  <div key={service.port} className="flex items-center justify-between p-3.5 hover:bg-muted/20 text-xs">
                    <div className="flex items-center gap-3">
                      <div className="h-9 px-2 min-w-[54px] rounded-lg bg-muted flex items-center justify-center tabular-nums text-xs font-medium text-foreground/80 border border-border">
                        :{service.port}
                      </div>
                      <div>
                        <div className="font-semibold text-foreground flex items-center gap-2 flex-wrap">
                          <span>{service.name}</span>
                          <span className="text-xs font-normal text-muted-foreground">{service.url}</span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          Độ trễ: <span className="tabular-nums font-semibold text-foreground">{service.latency}</span>
                        </div>
                      </div>
                    </div>

                    <div>
                      {service.status === "checking" ? (
                        <Badge variant="secondary" className="text-xs">Đang kiểm tra...</Badge>
                      ) : service.status === "healthy" ? (
                        <Badge variant="success" className="text-xs gap-1.5">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#1E7B44] dark:bg-emerald-400" />
                          Hoạt động tốt
                        </Badge>
                      ) : (
                        <Badge variant="destructive" className="text-xs gap-1">
                          <AlertCircle className="h-3 w-3" />
                          Mất kết nối
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default SettingsPage;
