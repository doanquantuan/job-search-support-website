import { useState, useEffect, useCallback } from "react";
import {
  Search,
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
import { ModalBackdrop } from "@/components/ui/modal-backdrop";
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
import { useToastStore } from "@/store/useToastStore";

export function ApplicationsManagementPage() {
  const toast = useToastStore();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [summary, setSummary] = useState({
    total: 0,
    APPLIED: 0,
    VIEWED: 0,
    REVIEWING: 0,
    INTERVIEW: 0,
    HIRED: 0,
    REJECTED: 0,
    WITHDRAWN: 0,
  });

  const [selectedApp, setSelectedApp] = useState(null);

  const fetchSummaryFallback = useCallback(async () => {
    try {
      const getCount = async (status) => {
        const params = { page: 1, limit: 1 };
        if (status) params.status = status;
        const res = await apiClient.get("/applications/recruiter/all", { params });
        const data = res.data?.data;
        if (data?.summary) return { summary: data.summary };
        return {
          total: data?.pagination?.total ?? (Array.isArray(data?.data) ? data.data.length : 0),
        };
      };

      const allRes = await getCount(null);
      if (allRes.summary) {
        setSummary((prev) => ({ ...prev, ...allRes.summary }));
        return;
      }

      const [appliedRes, reviewingRes, interviewRes, hiredRes] = await Promise.all([
        getCount("APPLIED"),
        getCount("REVIEWING"),
        getCount("INTERVIEW"),
        getCount("HIRED"),
      ]);

      setSummary((prev) => ({
        ...prev,
        total: allRes.total,
        APPLIED: appliedRes.total,
        REVIEWING: reviewingRes.total,
        INTERVIEW: interviewRes.total,
        HIRED: hiredRes.total,
      }));
    } catch (err) {
      console.error("Lỗi khi tải thống kê đơn ứng tuyển:", err);
    }
  }, []);

  useEffect(() => {
    fetchSummaryFallback();
  }, [fetchSummaryFallback]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPagination((p) => ({ ...p, page: 1 }));
    }, 400);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let resData = null;

      if (statusFilter === "REVIEWING,INTERVIEW") {
        try {
          const res = await apiClient.get("/applications/recruiter/all", {
            params: {
              page: pagination.page,
              limit: pagination.limit,
              status: "REVIEWING,INTERVIEW",
            },
          });
          resData = res.data?.data;
        } catch (multiErr) {
          if (multiErr?.response?.status !== 400) throw multiErr;
          const [revRes, intRes] = await Promise.all([
            apiClient.get("/applications/recruiter/all", {
              params: { page: 1, limit: 100, status: "REVIEWING" },
            }),
            apiClient.get("/applications/recruiter/all", {
              params: { page: 1, limit: 100, status: "INTERVIEW" },
            }),
          ]);
          const merged = [
            ...(revRes.data?.data?.data || []),
            ...(intRes.data?.data?.data || []),
          ].sort(
            (a, b) =>
              new Date(b.appliedAt || b.createdAt || 0) -
              new Date(a.appliedAt || a.createdAt || 0)
          );
          const start = (pagination.page - 1) * pagination.limit;
          resData = {
            data: merged.slice(start, start + pagination.limit),
            pagination: {
              total: merged.length,
              totalPages: Math.max(1, Math.ceil(merged.length / pagination.limit)),
              page: pagination.page,
            },
          };
        }
      } else {
        const params = {
          page: pagination.page,
          limit: pagination.limit,
        };
        if (statusFilter !== "ALL") params.status = statusFilter;

        const res = await apiClient.get("/applications/recruiter/all", { params });
        resData = res.data?.data;
      }

      if (resData) {
        if (resData.summary) {
          setSummary((prev) => ({ ...prev, ...resData.summary }));
        }

        let list = resData.data || (Array.isArray(resData) ? resData : []);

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
            total: resData.pagination.total ?? list.length,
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

  const handleRefresh = () => {
    fetchApplications();
    fetchSummaryFallback();
  };

  const handleSelectStatus = (nextStatus) => {
    setStatusFilter(nextStatus);
    setPagination((p) => ({ ...p, page: 1 }));
  };

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const renderStatusBadge = (status) => {
    const map = {
      APPLIED: { label: "Mới nộp", dot: "bg-[#005F78]" },
      VIEWED: { label: "Đã xem", dot: "bg-[#007694]" },
      REVIEWING: { label: "Đang xem xét", dot: "bg-amber-500" },
      INTERVIEW: { label: "Phỏng vấn", dot: "bg-[#D98218]" },
      HIRED: { label: "Trúng tuyển", dot: "bg-[#1E7B44] dark:bg-emerald-400" },
      REJECTED: { label: "Từ chối", dot: "bg-destructive" },
      WITHDRAWN: { label: "Đã rút đơn", dot: "bg-slate-400" },
    };
    const cfg = map[status] || { label: status, dot: "bg-slate-400" };
    return (
      <span className="inline-flex items-center gap-2 text-xs font-medium text-foreground whitespace-nowrap">
        <span className={`h-2 w-2 rounded-full shrink-0 ${cfg.dot}`} />
        <span>{cfg.label}</span>
      </span>
    );
  };

  const totalCount = summary.total;
  const appliedCount = summary.APPLIED;
  const reviewingCount = summary.REVIEWING + summary.INTERVIEW;
  const hiredCount = summary.HIRED;

  const handleExportCSV = () => {
    if (!applications || applications.length === 0) {
      toast.error("Không có dữ liệu đơn ứng tuyển để xuất.");
      return;
    }
    const exportData = applications.map((a) => ({
      candidateName: a.candidateName || a.jobSeeker?.user?.fullName || "---",
      candidateEmail: a.candidateEmail || a.jobSeeker?.user?.email || "---",
      candidatePhone: a.candidatePhone || a.jobSeeker?.user?.phone || "---",
      jobTitle: a.jobTitle || a.jobPost?.title || "---",
      companyName: a.companyName || a.jobPost?.companyName || "---",
      status: a.status || a.applicationStatus || "---",
      appliedAt: formatDate(a.appliedAt || a.createdAt),
    }));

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
            onClick={handleRefresh}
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
          onClick={() => handleSelectStatus("ALL")}
          className={`group relative overflow-hidden rounded-xl bg-[#1B365D] p-4 text-left text-white shadow-sm flex flex-col gap-3 ${
            statusFilter === "ALL" ? "ring-2 ring-primary ring-offset-2 ring-offset-background" : ""
          }`}
        >

          <div className="relative z-10 flex items-center justify-between gap-2">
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
          onClick={() => handleSelectStatus("APPLIED")}
          className={`group relative overflow-hidden rounded-xl bg-card border border-border/80 p-4 pl-5 text-left shadow-sm flex flex-col gap-3 ${
            statusFilter === "APPLIED" ? "ring-2 ring-[#005A9C] border-[#005A9C]" : ""
          }`}
        >
          <span className="absolute left-0 top-3.5 bottom-3.5 w-1 rounded-r-full bg-[#005A9C]" />

          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-foreground/80 leading-snug">Mới nộp</span>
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
          onClick={() => handleSelectStatus("REVIEWING,INTERVIEW")}
          className={`group relative overflow-hidden rounded-xl bg-card border border-border/80 p-4 pl-5 text-left shadow-sm flex flex-col gap-3 ${
            ["REVIEWING,INTERVIEW", "REVIEWING", "INTERVIEW"].includes(statusFilter)
              ? "ring-2 ring-amber-500 border-amber-500"
              : ""
          }`}
        >
          <span className="absolute left-0 top-3.5 bottom-3.5 w-1 rounded-r-full bg-amber-500" />

          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-foreground/80 leading-snug">
              Phỏng vấn / Xem xét
            </span>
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
          onClick={() => handleSelectStatus("HIRED")}
          className={`group relative overflow-hidden rounded-xl bg-card border border-border/80 p-4 pl-5 text-left shadow-sm flex flex-col gap-3 ${
            statusFilter === "HIRED" ? "ring-2 ring-[#1E7B44] border-[#1E7B44]" : ""
          }`}
        >
          <span className="absolute left-0 top-3.5 bottom-3.5 w-1 rounded-r-full bg-[#1E7B44]" />

          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-foreground/80 leading-snug">Trúng tuyển</span>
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
                  className="pl-9 h-9 rounded-none text-xs"
                />
              </div>

              <select
                aria-label="Lọc theo trạng thái đơn ứng tuyển"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPagination((p) => ({ ...p, page: 1 }));
                }}
                className="h-9 rounded-none border border-input bg-card px-3 text-xs text-foreground shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
              >
                <option value="ALL">Trạng thái: Tất cả</option>
                <option value="APPLIED">Trạng thái: Mới nộp</option>
                <option value="REVIEWING,INTERVIEW">Trạng thái: Phỏng vấn / Xem xét</option>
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
                              className="text-xs font-normal text-[#1E7B44] dark:text-emerald-400 hover:underline"
                            >
                              Xem CV
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedApp(app)}
                            className="text-xs font-normal text-primary hover:underline"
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
        <ModalBackdrop onClose={() => setSelectedApp(null)}>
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
                    className="text-xs font-normal text-primary hover:underline shrink-0"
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
        </ModalBackdrop>
      )}
    </div>
  );
}

export default ApplicationsManagementPage;
