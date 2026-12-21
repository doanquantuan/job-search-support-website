import React, { useState, useEffect, useCallback } from "react";
import {
  ClipboardList,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  UserCheck,
  XCircle,
  FileText,
  ExternalLink,
  RefreshCw,
  AlertCircle,
  Eye,
  Building2,
  Mail,
  Phone,
  Calendar,
  Download,
  X,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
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

      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Tìm theo tên ứng viên, email, vị trí ứng tuyển..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 h-9 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground font-medium shrink-0">Trạng thái:</span>
          <div className="flex items-center gap-x-2 gap-y-1 text-xs flex-wrap">
            {[
              { key: "ALL", label: "Tất cả" },
              { key: "APPLIED", label: "Mới nộp" },
              { key: "REVIEWING", label: "Đang xem xét" },
              { key: "INTERVIEW", label: "Phỏng vấn" },
              { key: "HIRED", label: "Trúng tuyển" },
              { key: "REJECTED", label: "Từ chối" },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                aria-pressed={statusFilter === item.key}
                onClick={() => {
                  setStatusFilter(item.key);
                  setPagination((p) => ({ ...p, page: 1 }));
                }}
                className={`px-2.5 py-1 rounded-md text-xs transition-colors cursor-pointer ${
                  statusFilter === item.key
                    ? "border-primary text-primary font-semibold"
                    : "font-medium text-foreground/80 hover:bg-muted/50 hover:text-foreground"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Error alert */}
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

      {/* Applications Table */}
      <Card className="shadow-xs border-border/80 overflow-hidden">
        <CardHeader className="p-4 border-b border-border/60 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-semibold">
              Danh sách đơn ứng tuyển ({pagination.total})
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              Trang {pagination.page} / {pagination.totalPages}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="text-xs font-semibold">Ứng viên</TableHead>
                <TableHead className="text-xs font-semibold">Vị trí & Doanh nghiệp</TableHead>
                <TableHead className="text-xs font-semibold">Hồ sơ CV đính kèm</TableHead>
                <TableHead className="text-xs font-semibold">Trạng thái</TableHead>
                <TableHead className="text-xs font-semibold">Thời gian nộp</TableHead>
                <TableHead className="text-xs font-semibold text-center w-[120px]">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-40 text-center">
                    <div className="flex flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
                      <RefreshCw className="h-5 w-5 animate-spin text-primary" />
                      <span>Đang tải danh sách hồ sơ ứng tuyển...</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : applications.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-xs text-muted-foreground">
                    Không tìm thấy hồ sơ ứng tuyển nào phù hợp.
                  </TableCell>
                </TableRow>
              ) : (
                applications.map((app) => {
                  const appId = app.id || app.applicationId;
                  const candName = app.candidateName || app.jobSeeker?.user?.fullName || "Ứng viên ẩn danh";
                  const candEmail = app.candidateEmail || app.jobSeeker?.user?.email || "N/A";
                  const candPhone = app.candidatePhone || app.jobSeeker?.user?.phone || null;
                  const candAvatar = app.candidateAvatar || app.jobSeeker?.user?.avatar || null;
                  const jobTitle = app.jobTitle || app.jobPost?.title || "Vị trí tuyển dụng";
                  const compName = app.companyName || app.jobPost?.companyName || "Doanh nghiệp tuyển dụng";
                  const status = app.status || app.applicationStatus || "APPLIED";
                  const cvTitle = app.cvTitle || "CV_UngVien.pdf";
                  const cvUrl = app.cvUrl || null;

                  return (
                    <TableRow key={appId} className="hover:bg-muted/30">
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <Avatar className="h-8 w-8 border border-border">
                            <AvatarImage src={candAvatar} />
                            <AvatarFallback className="text-xs font-semibold bg-primary/10 text-primary">
                              {candName.slice(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <span className="font-semibold text-xs text-foreground block">
                              {candName}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {candEmail}
                            </span>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="font-semibold text-xs text-foreground max-w-xs line-clamp-1">
                          {jobTitle}
                        </div>
                        <div className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                          <Building2 className="h-3 w-3 text-muted-foreground" />
                          <span>{compName}</span>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <FileText className="h-3.5 w-3.5 text-primary shrink-0" />
                          <span className="text-xs font-medium text-foreground max-w-xs truncate">
                            {cvTitle}
                          </span>
                        </div>
                        {cvUrl && (
                          <a
                            href={cvUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-primary text-xs hover:underline mt-0.5"
                          >
                            <ExternalLink className="h-3 w-3" />
                            <span>Mở file CV</span>
                          </a>
                        )}
                      </TableCell>

                      <TableCell>{renderStatusBadge(status)}</TableCell>

                      <TableCell className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                        {formatDate(app.appliedAt || app.createdAt)}
                      </TableCell>

                      <TableCell className="text-center whitespace-nowrap">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedApp(app)}
                          className="h-8 text-xs hover:bg-muted gap-1 text-foreground/80 hover:text-foreground"
                          title="Xem chi tiết đơn nộp"
                        >
                          <Eye className="h-3.5 w-3.5 text-primary" />
                          <span>Chi tiết</span>
                        </Button>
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

      {/* Application Detail Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#152329]/50">
          <Card className="w-full max-w-xl max-h-[90vh] flex flex-col shadow-lg border-border overflow-hidden">
            <CardHeader className="pb-3 border-b border-border/70 flex flex-row items-center justify-between shrink-0">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <CardTitle className="text-base font-semibold text-foreground">
                    Hồ sơ ứng tuyển
                  </CardTitle>
                  {renderStatusBadge(selectedApp.status || selectedApp.applicationStatus)}
                </div>
                <CardDescription className="text-xs text-muted-foreground tabular-nums">
                  Mã đơn: {(selectedApp.id || selectedApp.applicationId).slice(0, 8)} • Nộp lúc: {formatDate(selectedApp.appliedAt || selectedApp.createdAt)}
                </CardDescription>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedApp(null)}
                className="h-8 w-8 p-0 rounded-md text-foreground/70 hover:text-foreground"
                aria-label="Đóng"
              >
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>

            <CardContent className="p-4 overflow-y-auto space-y-4 text-xs">
              {/* Candidate Info Card */}
              <div className="p-3 rounded-lg bg-muted/30 border border-border space-y-2.5">
                <span className="font-semibold text-sm text-foreground block">
                  Thông tin ứng viên
                </span>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-xs text-muted-foreground block">Họ và tên</span>
                    <span className="font-semibold text-foreground">
                      {selectedApp.candidateName || selectedApp.jobSeeker?.user?.fullName || "Ẩn danh"}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground block">Email liên hệ</span>
                    <span className="text-foreground">
                      {selectedApp.candidateEmail || selectedApp.jobSeeker?.user?.email || "N/A"}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground block">Số điện thoại</span>
                    <span className="text-foreground tabular-nums">
                      {selectedApp.candidatePhone || selectedApp.jobSeeker?.user?.phone || "Chưa cập nhật"}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground block">Vị trí nộp đơn</span>
                    <span className="font-medium text-foreground">
                      {selectedApp.jobTitle || selectedApp.jobPost?.title || "N/A"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Cover Letter */}
              <div className="space-y-1.5">
                <span className="font-semibold text-sm text-foreground block">Thư giới thiệu</span>
                <div className="p-3 rounded-md border border-border bg-card whitespace-pre-line text-foreground/85 leading-relaxed min-h-[60px]">
                  {selectedApp.coverLetter || "Ứng viên không đính kèm thư giới thiệu."}
                </div>
              </div>

              {/* CV File Attachment */}
              <div className="p-3 rounded-lg border border-border bg-card flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="h-5 w-5 text-primary shrink-0" />
                  <div className="min-w-0">
                    <span className="font-medium text-foreground block truncate">
                      {selectedApp.cvTitle || "CV_UngVien.pdf"}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Tài liệu hồ sơ đính kèm (PDF)
                    </span>
                  </div>
                </div>
                {selectedApp.cvUrl && (
                  <a
                    href={selectedApp.cvUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-medium transition-colors shrink-0"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Xem file CV</span>
                  </a>
                )}
              </div>
            </CardContent>

            <div className="p-3 bg-muted/30 border-t border-border flex justify-end shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedApp(null)}
                className="h-8 text-xs font-semibold"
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
