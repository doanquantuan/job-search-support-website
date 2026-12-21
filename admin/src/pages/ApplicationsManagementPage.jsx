import { useState, useEffect, useCallback } from "react";
import {
  ClipboardList,
  Search,
  CheckCircle2,
  Clock,
  UserCheck,
  RefreshCw,
  AlertCircle,
  Download,
  X,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TablePagination } from "@/components/ui/table-pagination";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import apiClient from "@/lib/apiClient";
import { formatDate, exportToCSV } from "@/lib/utils";

export function ApplicationsManagementPage() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters & Pagination
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  // Modal detail
  const [selectedApp, setSelectedApp] = useState(null);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPagination((p) => ({ ...p, page: 1 }));
    }, 400);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Fetch applications from backend
  const fetchApplications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
      };
      if (statusFilter !== "ALL") params.status = statusFilter;

      const res = await apiClient.get("/applications/recruiter/all", { params });
      const resData = res.data?.data;

      if (resData) {
        let list = resData.data || (Array.isArray(resData) ? resData : []);

        // Filter search term locally if backend doesn't support search param on this endpoint
        if (debouncedSearch.trim()) {
          const q = debouncedSearch.trim().toLowerCase();
          list = list.filter((a) => {
            const candName = a.candidateName || a.jobSeeker?.user?.fullName || "";
            const candEmail = a.candidateEmail || a.jobSeeker?.user?.email || "";
            const jobTitle = a.jobTitle || a.jobPost?.title || "";
            return (
              candName.toLowerCase().includes(q) ||
              candEmail.toLowerCase().includes(q) ||
              jobTitle.toLowerCase().includes(q)
            );
          });
        }

        setApplications(list);
        if (resData.pagination) {
          setPagination((prev) => ({
            ...prev,
            total: resData.pagination.total || list.length,
            totalPages: resData.pagination.totalPages || 1,
            page: resData.pagination.page || prev.page,
          }));
        } else {
          setPagination((prev) => ({
            ...prev,
            total: list.length,
            totalPages: Math.ceil(list.length / prev.limit) || 1,
          }));
        }
      }
    } catch (err) {
      console.error("Lỗi khi tải danh sách đơn ứng tuyển:", err);
      setError(
        err.response?.data?.message ||
        "Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối và thử lại."
      );
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, statusFilter, debouncedSearch]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  // Render Status Badge
  const renderStatusBadge = (status) => {
    switch (status) {
      case "APPLIED":
        return (
          <Badge variant="info" className="text-xs">
            Mới nộp
          </Badge>
        );
      case "REVIEWING":
        return (
          <Badge variant="warning" className="text-xs">
            Đang xem xét
          </Badge>
        );
      case "INTERVIEW":
        return (
          <Badge
            variant="outline"
            className="text-xs bg-[#EFF6F8] text-[#005F78] border-[#B8D7E2] dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800"
          >
            Phỏng vấn
          </Badge>
        );
      case "HIRED":
        return (
          <Badge variant="success" className="text-xs gap-1">
            <CheckCircle2 className="h-3 w-3" />
            Trúng tuyển
          </Badge>
        );
      case "REJECTED":
        return (
          <Badge variant="destructive" className="text-xs">
            Từ chối
          </Badge>
        );
      case "WITHDRAWN":
        return (
          <Badge variant="outline" className="text-xs text-foreground/80">
            Đã rút đơn
          </Badge>
        );
      default:
        return <Badge variant="secondary" className="text-xs">{status}</Badge>;
    }
  };

  // Metrics summary
  const totalCount = pagination.total;
  const appliedCount = applications.filter((a) => (a.status || a.applicationStatus) === "APPLIED").length;
  const reviewingCount = applications.filter((a) => ["REVIEWING", "INTERVIEW"].includes(a.status || a.applicationStatus)).length;
  const hiredCount = applications.filter((a) => (a.status || a.applicationStatus) === "HIRED").length;

  const handleExportCSV = () => {
    if (!applications || applications.length === 0) {
      alert("Không có dữ liệu đơn ứng tuyển để xuất!");
      return;
    }
    const exportData = applications.map((a) => {
      const candidate = a.candidate || a.jobSeeker || {};
      const job = a.job || {};
      const company = job.company || a.company || {};
      return {
        candidateName: candidate.fullName || "---",
        candidateEmail: candidate.email || "---",
        candidatePhone: candidate.phone || "---",
        jobTitle: job.title || a.jobTitle || "---",
        companyName: company.name || "---",
        status: a.status || a.applicationStatus || "---",
        appliedAt: formatDate(a.createdAt || a.appliedAt),
      };
    });

    exportToCSV(exportData, `danh-sach-ung-tuyen-${new Date().toISOString().slice(0, 10)}`, [
      { key: "candidateName", label: "Họ tên ứng viên" },
      { key: "candidateEmail", label: "Email ứng viên" },
      { key: "candidatePhone", label: "Số điện thoại" },
      { key: "jobTitle", label: "Vị trí ứng tuyển" },
      { key: "companyName", label: "Công ty" },
      { key: "status", label: "Trạng thái tuyển dụng" },
      { key: "appliedAt", label: "Thời gian nộp" },
    ]);
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight uppercase">Đơn ứng tuyển</h1>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            disabled={loading || applications.length === 0}
            className="h-9 gap-1.5 text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Xuất CSV</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchApplications}
            disabled={loading}
            className="h-9 gap-1.5 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Làm mới</span>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => setStatusFilter("ALL")}
          className={`group relative overflow-hidden rounded-xl bg-[#1B365D] p-4 text-left text-white shadow-sm flex flex-col gap-3 ${
            statusFilter === "ALL" ? "ring-2 ring-primary ring-offset-2 ring-offset-background" : ""
          }`}
        >
          <ClipboardList
            className="pointer-events-none absolute -right-3 -bottom-3 h-20 w-20 -rotate-12 text-white/[0.09]"
            aria-hidden="true"
          />

          <div className="relative z-10 flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-white/15 ring-1 ring-white/25 flex items-center justify-center shrink-0">
              <ClipboardList className="h-4 w-4 text-white" />
            </div>
            <span className="text-sm font-semibold text-white/90 leading-snug">
              Tổng lượt ứng tuyển
            </span>
          </div>

          <div className="relative z-10 text-3xl font-bold tracking-tight leading-none tabular-nums text-white">
            {totalCount}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("APPLIED")}
          className={`group relative overflow-hidden rounded-xl bg-card border border-border/80 p-4 pl-5 text-left shadow-sm flex flex-col gap-3 ${
            statusFilter === "APPLIED" ? "ring-2 ring-[#005A9C] border-[#005A9C]" : ""
          }`}
        >
          <span className="absolute left-0 top-3.5 bottom-3.5 w-1 rounded-r-full bg-[#005A9C]" />
          <Clock
            className="pointer-events-none absolute -right-3 -bottom-3 h-20 w-20 -rotate-12 text-[#005A9C]/[0.07] dark:text-blue-400/[0.1]"
            aria-hidden="true"
          />

          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-lg bg-[#EFF6F8] dark:bg-blue-500/15 text-[#005A9C] dark:text-blue-400 flex items-center justify-center shrink-0">
                <Clock className="h-4 w-4" />
              </div>
              <span className="text-sm font-semibold text-foreground/80 leading-snug">Mới nộp</span>
            </div>
            <span className="text-[12px] font-semibold tabular-nums text-[#005A9C] dark:text-blue-400">
              {totalCount > 0 ? `${Math.round((appliedCount / totalCount) * 100)}%` : "0%"}
            </span>
          </div>

          <div className="relative z-10 text-3xl font-bold tracking-tight leading-none tabular-nums text-[#005A9C] dark:text-blue-400">
            {appliedCount}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("REVIEWING")}
          className={`group relative overflow-hidden rounded-xl bg-card border border-border/80 p-4 pl-5 text-left shadow-sm flex flex-col gap-3 ${
            statusFilter === "REVIEWING" ? "ring-2 ring-amber-500 border-amber-500" : ""
          }`}
        >
          <span className="absolute left-0 top-3.5 bottom-3.5 w-1 rounded-r-full bg-amber-500" />
          <UserCheck
            className="pointer-events-none absolute -right-3 -bottom-3 h-20 w-20 -rotate-12 text-amber-500/[0.08] dark:text-amber-400/[0.1]"
            aria-hidden="true"
          />

          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-lg bg-[#FEF5E7] dark:bg-amber-500/15 text-[#9A5506] dark:text-amber-400 flex items-center justify-center shrink-0">
                <UserCheck className="h-4 w-4" />
              </div>
              <span className="text-sm font-semibold text-foreground/80 leading-snug">
                Phỏng vấn / Xem xét
              </span>
            </div>
            <span className="text-[12px] font-semibold tabular-nums text-[#9A5506] dark:text-amber-400">
              {totalCount > 0 ? `${Math.round((reviewingCount / totalCount) * 100)}%` : "0%"}
            </span>
          </div>

          <div className="relative z-10 text-3xl font-bold tracking-tight leading-none tabular-nums text-[#9A5506] dark:text-amber-400">
            {reviewingCount}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("HIRED")}
          className={`group relative overflow-hidden rounded-xl bg-card border border-border/80 p-4 pl-5 text-left shadow-sm flex flex-col gap-3 ${
            statusFilter === "HIRED" ? "ring-2 ring-[#1E7B44] border-[#1E7B44]" : ""
          }`}
        >
          <span className="absolute left-0 top-3.5 bottom-3.5 w-1 rounded-r-full bg-[#1E7B44]" />
          <CheckCircle2
            className="pointer-events-none absolute -right-3 -bottom-3 h-20 w-20 -rotate-12 text-emerald-600/[0.08] dark:text-emerald-400/[0.1]"
            aria-hidden="true"
          />

          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-lg bg-[#F0F9F3] dark:bg-emerald-500/15 text-[#1E7B44] dark:text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle2 className="h-4 w-4" />
              </div>
              <span className="text-sm font-semibold text-foreground/80 leading-snug">Trúng tuyển</span>
            </div>
            <span className="text-[12px] font-semibold tabular-nums text-[#1E7B44] dark:text-emerald-400">
              {totalCount > 0 ? `${Math.round((hiredCount / totalCount) * 100)}%` : "0%"}
            </span>
          </div>

          <div className="relative z-10 text-3xl font-bold tracking-tight leading-none tabular-nums text-[#1E7B44] dark:text-emerald-400">
            {hiredCount}
          </div>
        </button>
      </div>

      {error && (
        <div className="flex items-center justify-between p-3.5 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button variant="outline" size="sm" onClick={fetchApplications} className="h-7 text-xs">
            Thử lại
          </Button>
        </div>
      )}

      <Card className="shadow-sm border-border/80 overflow-hidden">
        <CardHeader className="px-6 py-4 border-b border-border/60 space-y-0">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="flex items-baseline gap-2">
              <CardTitle className="text-base font-bold text-foreground">
                Danh sách đơn ứng tuyển
              </CardTitle>
              <span className="text-[13px] font-medium text-muted-foreground tabular-nums">
                ({pagination.total})
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Tìm ứng viên, email, vị trí..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 h-9 text-xs"
                />
              </div>

              <select
                aria-label="Lọc theo trạng thái đơn ứng tuyển"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPagination((p) => ({ ...p, page: 1 }));
                }}
                className="h-9 rounded-md border border-input bg-card px-3 text-xs text-foreground shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
              >
                <option value="ALL">Trạng thái: Tất cả</option>
                <option value="APPLIED">Trạng thái: Mới nộp</option>
                <option value="REVIEWING">Trạng thái: Đang xem xét</option>
                <option value="INTERVIEW">Trạng thái: Phỏng vấn</option>
                <option value="HIRED">Trạng thái: Trúng tuyển</option>
                <option value="REJECTED">Trạng thái: Từ chối</option>
              </select>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="px-6 text-[13px] font-semibold text-muted-foreground">
                  Ứng viên
                </TableHead>
                <TableHead className="px-4 text-[13px] font-semibold text-muted-foreground">
                  Vị trí & Doanh nghiệp
                </TableHead>
                <TableHead className="px-4 text-[13px] font-semibold text-muted-foreground">
                  Trạng thái
                </TableHead>
                <TableHead className="px-4 text-[13px] font-semibold text-muted-foreground">
                  Ngày nộp
                </TableHead>
                <TableHead className="px-6 text-[13px] font-semibold text-muted-foreground text-right">
                  Thao tác
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-36 text-center text-xs text-muted-foreground">
                    Đang tải danh sách đơn ứng tuyển...
                  </TableCell>
                </TableRow>
              ) : applications.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center text-xs text-muted-foreground">
                    Không tìm thấy đơn ứng tuyển nào phù hợp.
                  </TableCell>
                </TableRow>
              ) : (
                applications.map((app) => {
                  const appId = app.id || app.applicationId;
                  const candName = app.candidateName || app.jobSeeker?.user?.fullName || "Ứng viên ẩn danh";
                  const candEmail = app.candidateEmail || app.jobSeeker?.user?.email || "N/A";
                  const candAvatar = app.candidateAvatar || app.jobSeeker?.user?.avatar || null;
                  const jobTitle = app.jobTitle || app.jobPost?.title || "Vị trí tuyển dụng";
                  const compName = app.companyName || app.jobPost?.companyName || "Doanh nghiệp tuyển dụng";
                  const status = app.status || app.applicationStatus || "APPLIED";
                  const cvUrl = app.cvUrl || null;

                  return (
                    <TableRow key={appId} className="hover:bg-muted/20">
                      <TableCell className="px-6 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-9 w-9 rounded-full border border-border shrink-0">
                            <AvatarImage src={candAvatar} />
                            <AvatarFallback className="text-[12px] font-semibold bg-primary/10 text-primary">
                              {candName.slice(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <div className="font-semibold text-xs text-foreground truncate">
                              {candName}
                            </div>
                            <div className="text-[13px] text-muted-foreground truncate">
                              {candEmail}
                            </div>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="px-4 py-3.5">
                        <div className="font-semibold text-xs text-foreground max-w-xs truncate">
                          {jobTitle}
                        </div>
                        <div className="text-[13px] text-muted-foreground truncate max-w-xs">
                          {compName}
                        </div>
                      </TableCell>

                      <TableCell className="px-4 py-3.5 whitespace-nowrap">
                        {renderStatusBadge(status)}
                      </TableCell>

                      <TableCell className="px-4 py-3.5 text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                        {formatDate(app.appliedAt || app.createdAt)}
                      </TableCell>

                      <TableCell className="px-6 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-4">
                          {cvUrl && (
                            <a
                              href={cvUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs font-semibold text-[#1E7B44] dark:text-emerald-400 hover:underline"
                            >
                              Xem CV
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedApp(app)}
                            className="text-xs font-semibold text-primary hover:underline"
                          >
                            Chi tiết
                          </button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>

          <TablePagination
            pagination={pagination}
            loading={loading}
            onPageChange={(delta) => setPagination((current) => ({ ...current, page: current.page + delta }))}
          >
            Trang {pagination.page} / {pagination.totalPages} ({pagination.total} hồ sơ)
          </TablePagination>
        </CardContent>
      </Card>

      {selectedApp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#152329]/50"
          onClick={() => setSelectedApp(null)}
        >
          <Card
            className="w-full max-w-xl max-h-[88vh] flex flex-col shadow-lg border-border overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <CardHeader className="px-6 py-4 border-b border-border/60 flex flex-row items-start justify-between gap-4 space-y-0 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <CardTitle className="text-base font-bold text-foreground">
                    Hồ sơ ứng tuyển
                  </CardTitle>
                  {renderStatusBadge(selectedApp.status || selectedApp.applicationStatus)}
                </div>
                <p className="text-[13px] text-muted-foreground mt-0.5 tabular-nums">
                  Nộp ngày {formatDate(selectedApp.appliedAt || selectedApp.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                aria-label="Đóng"
                className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </CardHeader>

            <CardContent className="px-6 py-5 overflow-y-auto space-y-5 text-xs">
              <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
                <div>
                  <dt className="text-[13px] text-muted-foreground">Ứng viên</dt>
                  <dd className="mt-1 font-semibold text-foreground">
                    {selectedApp.candidateName || selectedApp.jobSeeker?.user?.fullName || "Ẩn danh"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[13px] text-muted-foreground">Email</dt>
                  <dd className="mt-1 font-medium text-foreground break-all">
                    {selectedApp.candidateEmail || selectedApp.jobSeeker?.user?.email || "N/A"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[13px] text-muted-foreground">Số điện thoại</dt>
                  <dd className="mt-1 font-medium text-foreground tabular-nums">
                    {selectedApp.candidatePhone || selectedApp.jobSeeker?.user?.phone || "Chưa cập nhật"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[13px] text-muted-foreground">Vị trí ứng tuyển</dt>
                  <dd className="mt-1 font-medium text-foreground">
                    {selectedApp.jobTitle || selectedApp.jobPost?.title || "N/A"}
                  </dd>
                </div>
              </dl>

              <div className="pt-4 border-t border-border/60 space-y-1.5">
                <h3 className="text-[13px] font-semibold text-muted-foreground">Thư giới thiệu</h3>
                <p className="whitespace-pre-line text-foreground/90 leading-relaxed">
                  {selectedApp.coverLetter || "Ứng viên không đính kèm thư giới thiệu."}
                </p>
              </div>

              <div className="pt-4 border-t border-border/60 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[13px] text-muted-foreground">Tệp CV đính kèm</div>
                  <div className="font-medium text-foreground truncate mt-0.5">
                    {selectedApp.cvTitle || "CV_UngVien.pdf"}
                  </div>
                </div>
                {selectedApp.cvUrl && (
                  <a
                    href={selectedApp.cvUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold text-primary hover:underline shrink-0"
                  >
                    Mở file CV
                  </a>
                )}
              </div>
            </CardContent>

            <div className="px-6 py-3.5 border-t border-border/60 flex justify-end shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedApp(null)}
                className="h-9 text-xs"
              >
                Đóng
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

export default ApplicationsManagementPage;
