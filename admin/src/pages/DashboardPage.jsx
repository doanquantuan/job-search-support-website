import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  BadgeCheck,
  Building2,
  Briefcase,
  AlertTriangle,
  FileCheck,
  Download,
  Printer,
  RefreshCw,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  RecruitmentTrendChart,
  UserRoleDistributionChart,
  AtsFunnelChart,
  ModerationStatusChart,
  TopIndustriesChart,
  TopJobsPerformanceCard,
} from "@/components/dashboard/DashboardCharts";
import apiClient from "@/lib/apiClient";
import { formatNumber } from "@/lib/utils";
import { useToastStore } from "@/store/useToastStore";

const getPaginationTotal = (settledResult, field = "total") => {
  if (settledResult.status !== "fulfilled") return 0;
  const data = settledResult.value.data?.data;
  if (!data) return 0;
  return data.pagination?.[field] ?? data.pagination?.total ?? data.total ?? 0;
};

const REPORT_PERIODS = {
  "7d": "7 ngày",
  "30d": "30 ngày",
  quarter: "3 tháng",
  year: "Năm nay",
};

export function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [timeRange, setTimeRange] = useState("30d");
  const [loadedRange, setLoadedRange] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeCompanies: 0,
    pendingCompanies: 0,
    totalJobs: 0,
    totalReports: 0,
  });
  const [userBreakdown, setUserBreakdown] = useState({
    jobSeekers: 0,
    recruiters: 0,
    admins: 0,
    blocked: 0,
  });
  const [moderation, setModeration] = useState({
    companies: { approved: 0, pending: 0, rejected: 0 },
    jobs: { published: 0, draft: 0, closed: 0 },
    reports: { resolved: 0, pending: 0, rejected: 0 },
  });
  const [analytics, setAnalytics] = useState({
    kpis: {
      applications: 0,
      hired: 0,
    },
    chart: [],
    funnel: [],
    jobPerformances: [],
  });
  const toast = useToastStore();
  const [pendingCompanies, setPendingCompanies] = useState([]);

  const fetchOverviewData = useCallback(async () => {
    setLoading(true);
    try {
      const [
        jobSeekersRes,
        recruitersRes,
        adminsRes,
        blockedUsersRes,
        approvedCompaniesRes,
        pendingCompaniesRes,
        rejectedCompaniesRes,
        publishedJobsRes,
        draftJobsRes,
        closedJobsRes,
        pendingReportsRes,
        resolvedReportsRes,
        rejectedReportsRes,
      ] = await Promise.allSettled([
        apiClient.get("/admin/users", { params: { role: "JOB_SEEKER", limit: 1 } }),
        apiClient.get("/admin/users", { params: { role: "RECRUITER", limit: 1 } }),
        apiClient.get("/admin/users", { params: { role: "ADMIN", limit: 1 } }),
        apiClient.get("/admin/users", { params: { status: "BLOCKED", limit: 1 } }),
        apiClient.get("/companies/admin", { params: { verificationStatus: "APPROVED", limit: 1 } }),
        apiClient.get("/companies/admin", { params: { verificationStatus: "PENDING", limit: 5 } }),
        apiClient.get("/companies/admin", { params: { verificationStatus: "REJECTED", limit: 1 } }),
        apiClient.get("/jobs", { params: { status: "PUBLISHED", limit: 1 } }),
        apiClient.get("/jobs", { params: { status: "DRAFT", limit: 1 } }),
        apiClient.get("/jobs", { params: { status: "CLOSED", limit: 1 } }),
        apiClient.get("/job-reports", { params: { status: "PENDING", limit: 1 } }),
        apiClient.get("/job-reports", { params: { status: "RESOLVED", limit: 1 } }),
        apiClient.get("/job-reports", { params: { status: "REJECTED", limit: 1 } }),
      ]);

      const jobSeekers = getPaginationTotal(jobSeekersRes, "totalItems");
      const recruiters = getPaginationTotal(recruitersRes, "totalItems");
      const admins = getPaginationTotal(adminsRes, "totalItems");
      const blocked = getPaginationTotal(blockedUsersRes, "totalItems");
      const totalUsers = jobSeekers + recruiters + admins;

      const approvedCompanies = getPaginationTotal(approvedCompaniesRes);
      const pendingCompData =
        pendingCompaniesRes.status === "fulfilled"
          ? pendingCompaniesRes.value.data?.data
          : null;
      const pendingCompaniesCount = pendingCompData?.pagination?.total || 0;
      const pendingList = pendingCompData?.companies || pendingCompData?.data || [];
      const rejectedCompanies = getPaginationTotal(rejectedCompaniesRes);

      const publishedJobs = getPaginationTotal(publishedJobsRes);
      const draftJobs = getPaginationTotal(draftJobsRes);
      const closedJobs = getPaginationTotal(closedJobsRes);

      const pendingReports = getPaginationTotal(pendingReportsRes);
      const resolvedReports = getPaginationTotal(resolvedReportsRes);
      const rejectedReports = getPaginationTotal(rejectedReportsRes);
      const totalReports = pendingReports + resolvedReports + rejectedReports;

      setStats({
        totalUsers,
        activeCompanies: approvedCompanies,
        pendingCompanies: pendingCompaniesCount,
        totalJobs: publishedJobs,
        totalReports,
      });

      setUserBreakdown({ jobSeekers, recruiters, admins, blocked });

      setModeration({
        companies: {
          approved: approvedCompanies,
          pending: pendingCompaniesCount,
          rejected: rejectedCompanies,
        },
        jobs: {
          published: publishedJobs,
          draft: draftJobs,
          closed: closedJobs,
        },
        reports: {
          resolved: resolvedReports,
          pending: pendingReports,
          rejected: rejectedReports,
        },
      });

      setPendingCompanies(pendingList);
    } catch (err) {
      console.warn("Lỗi nạp dữ liệu Dashboard từ backend:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchAnalyticsData = useCallback(async (range) => {
    setAnalyticsLoading(true);
    try {
      const res = await apiClient.get("/applications/recruiter/analytics", {
        params: { timeRange: range },
      });
      const data = res.data?.data;
      if (data) {
        setAnalytics({
          kpis: data.kpis || {},
          chart: Array.isArray(data.chart) ? data.chart : [],
          funnel: Array.isArray(data.funnel) ? data.funnel : [],
          jobPerformances: Array.isArray(data.jobPerformances) ? data.jobPerformances : [],
        });
        setLoadedRange(range);
      }
    } catch (err) {
      console.warn("Lỗi nạp dữ liệu phân tích tuyển dụng:", err);
    } finally {
      setAnalyticsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverviewData();
  }, [fetchOverviewData]);

  useEffect(() => {
    fetchAnalyticsData(timeRange);
  }, [fetchAnalyticsData, timeRange]);

  const handleRefreshAll = () => {
    fetchOverviewData();
    fetchAnalyticsData(timeRange);
  };

  const handleQuickApprove = async (companyId, companyName) => {
    try {
      await apiClient.patch(`/companies/${companyId}/verification`, {
        status: "APPROVED",
        adminNote: "Phê duyệt nhanh từ màn hình Dashboard",
      });

      toast.success(`Đã xác thực thành công cho ${companyName}.`);
      setPendingCompanies((prev) =>
        prev.filter((c) => (c.companyId || c.id) !== companyId)
      );
      setStats((prev) => ({
        ...prev,
        activeCompanies: prev.activeCompanies + 1,
        pendingCompanies: Math.max(0, prev.pendingCompanies - 1),
      }));
      setModeration((prev) => ({
        ...prev,
        companies: {
          ...prev.companies,
          approved: prev.companies.approved + 1,
          pending: Math.max(0, prev.companies.pending - 1),
        },
      }));
    } catch (err) {
      toast.error(err.response?.data?.message || "Không thể xác thực công ty.");
    }
  };

  const reportRows = [
    ["Tổng quan", "Người dùng", stats.totalUsers],
    ["Tổng quan", "Công ty đã xác thực", stats.activeCompanies],
    ["Tổng quan", "Công ty chờ xác thực", stats.pendingCompanies],
    ["Tổng quan", "Tin đang tuyển", stats.totalJobs],
    ["Tổng quan", "Báo cáo vi phạm", stats.totalReports],
    ["Tuyển dụng", "Hồ sơ ứng tuyển", analytics.kpis.applications ?? 0],
    ["Tuyển dụng", "Hồ sơ trúng tuyển", analytics.kpis.hired ?? 0],
  ];
  const reportHeaders = ["Phạm vi", "Chỉ số", "Số lượng"];
  const period = REPORT_PERIODS[timeRange];
  const exportDisabled = loading || analyticsLoading || loadedRange !== timeRange || exporting;

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const { default: writeExcelFile } = await import("write-excel-file/browser");
      const sheet = [
        [{ value: "Báo cáo tổng quan Jobloria", fontWeight: "bold" }],
        [{ value: "Kỳ thống kê tuyển dụng" }, { value: period }],
        reportHeaders.map((value) => ({ value, fontWeight: "bold" })),
        ...reportRows.map((row) => row.map((value) => ({ value }))),
      ];
      await writeExcelFile(sheet, { columns: [{ width: 27 }, { width: 30 }, { width: 14 }] })
        .toFile(`bao-cao-jobloria-${timeRange}.xlsx`);
    } catch {
      toast.error("Không thể xuất báo cáo Excel.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <section
        id="dashboard-print-report"
        className="hidden print:fixed print:inset-0 print:block print:bg-white print:p-8 print:text-black"
      >
        <h1 className="text-2xl font-bold">Báo cáo tổng quan Jobloria</h1>
        <p className="my-4">Kỳ thống kê tuyển dụng {period}</p>
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr>{reportHeaders.map((header) => <th key={header} className="border p-2">{header}</th>)}</tr>
          </thead>
          <tbody>
            {reportRows.map(([group, label, value]) => (
              <tr key={label}>
                <td className="border p-2">{group}</td>
                <td className="border p-2">{label}</td>
                <td className="border p-2">{formatNumber(value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight uppercase">Tổng quan quản trị</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" disabled={exportDisabled} onClick={handleExportExcel}>
            <Download className="mr-1.5 h-4 w-4" /> Xuất Excel
          </Button>
          <Button variant="outline" size="sm" disabled={exportDisabled} onClick={() => window.print()}>
            <Printer className="mr-1.5 h-4 w-4" /> In / Lưu PDF
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefreshAll}
            disabled={loading || analyticsLoading}
            className="h-9 gap-1.5 text-xs shadow-sm"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading || analyticsLoading ? "animate-spin" : ""}`} />
            <span>Cập nhật số liệu</span>
          </Button>
          <Button asChild size="sm" className="h-9 gap-1.5 text-xs font-semibold shadow-sm">
            <Link to="/companies?status=PENDING">
              <FileCheck className="h-4 w-4" />
              <span>Xác thực công ty ({stats.pendingCompanies})</span>
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <Link
          to="/users"
          className="group relative overflow-hidden rounded-xl bg-[#1B365D] p-4 text-white shadow-sm flex flex-col gap-3"
        >
          <div className="relative z-10 flex items-center gap-2.5">
            <span className="text-xs font-semibold text-white/90 leading-snug">
              Tổng người dùng
            </span>
          </div>

          <div className="relative z-10 text-3xl font-bold tracking-tight leading-none tabular-nums text-white">
            {loading ? (
              <span className="inline-block h-8 w-20 rounded-md bg-white/20" />
            ) : (
              formatNumber(stats.totalUsers)
            )}
          </div>
        </Link>

        <Link
          to="/companies?status=APPROVED"
          className="group relative overflow-hidden rounded-xl bg-card border border-border/80 p-4 pl-5 shadow-sm flex flex-col gap-3"
        >
          <span className="absolute left-0 top-3.5 bottom-3.5 w-1 rounded-r-full bg-[#005A9C]" />

          <div className="relative z-10 flex items-center gap-2.5">
            <span className="text-xs font-semibold text-foreground/80 leading-snug">
              Tổng công ty đang hoạt động
            </span>
          </div>

          <div className="relative z-10 text-3xl font-bold tracking-tight leading-none tabular-nums text-[#005A9C] dark:text-blue-400">
            {loading ? (
              <span className="inline-block h-8 w-16 rounded-md bg-muted" />
            ) : (
              formatNumber(stats.activeCompanies)
            )}
          </div>
        </Link>

        <Link
          to="/companies?status=PENDING"
          className="group relative overflow-hidden rounded-xl bg-card border border-border/80 p-4 pl-5 shadow-sm flex flex-col gap-3"
        >
          <span className="absolute left-0 top-3.5 bottom-3.5 w-1 rounded-r-full bg-amber-500" />

          <div className="relative z-10 flex items-center gap-2.5">
            <span className="text-xs font-semibold text-foreground/80 leading-snug">
              Công ty chờ xác thực
            </span>
          </div>

          <div className="relative z-10 text-3xl font-bold tracking-tight leading-none tabular-nums text-[#9A5506] dark:text-amber-400">
            {loading ? (
              <span className="inline-block h-8 w-16 rounded-md bg-muted" />
            ) : (
              formatNumber(stats.pendingCompanies)
            )}
          </div>
        </Link>

        <Link
          to="/jobs"
          className="group relative overflow-hidden rounded-xl bg-card border border-border/80 p-4 pl-5 shadow-sm flex flex-col gap-3"
        >
          <span className="absolute left-0 top-3.5 bottom-3.5 w-1 rounded-r-full bg-[#1E7B44]" />

          <div className="relative z-10 flex items-center gap-2.5">
            <span className="text-xs font-semibold text-foreground/80 leading-snug">
              Tin tuyển dụng
            </span>
          </div>

          <div className="relative z-10 text-3xl font-bold tracking-tight leading-none tabular-nums text-foreground">
            {loading ? (
              <span className="inline-block h-8 w-16 rounded-md bg-muted" />
            ) : (
              formatNumber(stats.totalJobs)
            )}
          </div>
        </Link>

        <Link
          to="/reports"
          className="group relative overflow-hidden rounded-xl bg-card border border-border/80 p-4 pl-5 shadow-sm flex flex-col gap-3"
        >
          <span className="absolute left-0 top-3.5 bottom-3.5 w-1 rounded-r-full bg-destructive" />

          <div className="relative z-10 flex items-center gap-2.5">
            <span className="text-xs font-semibold text-foreground/80 leading-snug">
              Báo cáo vi phạm
            </span>
          </div>

          <div className="relative z-10 text-3xl font-bold tracking-tight leading-none tabular-nums text-destructive">
            {loading ? (
              <span className="inline-block h-8 w-16 rounded-md bg-muted" />
            ) : (
              formatNumber(stats.totalReports)
            )}
          </div>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <RecruitmentTrendChart
          data={analytics.chart}
          kpis={analytics.kpis}
          timeRange={timeRange}
          onTimeRangeChange={setTimeRange}
          loading={analyticsLoading}
        />

        <Card className="shadow-sm border-border/80 lg:col-span-5 flex flex-col">
          <CardHeader className="px-6 py-4 border-b border-border/60 flex flex-row items-center justify-between gap-3 space-y-0">
            <CardTitle className="text-base font-bold text-foreground">
              Công ty vừa nộp hồ sơ
            </CardTitle>
            <Link
              to="/companies?status=PENDING"
              className="text-[13px] text-primary hover:underline font-normal shrink-0"
            >
              Xem tất cả ({stats.pendingCompanies})
            </Link>
          </CardHeader>
          <CardContent className="p-0 flex-1">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="px-6 text-[13px] font-semibold text-muted-foreground">
                    Công ty
                  </TableHead>
                  <TableHead className="px-6 text-[13px] font-semibold text-muted-foreground text-right">
                    Thao tác
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={2} className="h-28 text-center text-xs text-muted-foreground">
                      Đang tải...
                    </TableCell>
                  </TableRow>
                ) : pendingCompanies.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={2} className="h-28 text-center text-xs text-muted-foreground">
                      Không có hồ sơ chờ xác thực.
                    </TableCell>
                  </TableRow>
                ) : (
                  pendingCompanies.map((c) => {
                    const compId = c.companyId || c.id;
                    const compName = c.companyName || c.name;
                    return (
                      <TableRow key={compId} className="hover:bg-muted/20">
                        <TableCell className="px-6 py-3">
                          <div className="font-medium text-xs text-foreground max-w-[220px] truncate">
                            {compName}
                          </div>
                          <div className="text-[13px] text-muted-foreground tabular-nums mt-0.5">
                            {c.taxCode || "---"} · {c.province || c.location || "Việt Nam"}
                          </div>
                        </TableCell>
                        <TableCell className="px-6 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleQuickApprove(compId, compName)}
                            className="text-xs font-normal text-[#1E7B44] dark:text-emerald-400 hover:underline"
                          >
                            Xác thực
                          </button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <UserRoleDistributionChart userBreakdown={userBreakdown} />
        <AtsFunnelChart funnel={analytics.funnel} />
        <ModerationStatusChart moderation={moderation} />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <TopIndustriesChart jobPerformances={analytics.jobPerformances} />
        <TopJobsPerformanceCard jobPerformances={analytics.jobPerformances} />
      </div>
    </div>
  );
}

export default DashboardPage;
