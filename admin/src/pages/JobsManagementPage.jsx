import { useState, useEffect, useCallback } from "react";
import {
  Search,
  CheckCircle2,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import apiClient from "@/lib/apiClient";
import { formatDate, formatNumber, exportToCSV } from "@/lib/utils";

const getClientPortalUrl = () => {
  if (import.meta.env.VITE_CLIENT_URL) return import.meta.env.VITE_CLIENT_URL;
  if (typeof window !== "undefined" && window.location.hostname.startsWith("admin.")) {
    return window.location.origin.replace("://admin.", "://");
  }
  return "http://localhost:3000";
};

export function JobsManagementPage() {
  const [jobs, setJobs] = useState([]);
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

  // Action states (Gỡ tin)
  const [selectedJob, setSelectedJob] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [actionSuccess, setActionSuccess] = useState(null);

  // Preview Job Modal state
  const [previewJob, setPreviewJob] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewData, setPreviewData] = useState(null);

  const handlePreviewJob = async (job) => {
    setPreviewJob(job);
    setPreviewLoading(true);
    setPreviewData(null);
    try {
      const jobId = job.id || job.jobId;
      const res = await apiClient.get(`/jobs/${jobId}`);
      setPreviewData(res.data?.data || null);
    } catch (err) {
      console.error("Lỗi khi tải chi tiết tin tuyển dụng:", err);
    } finally {
      setPreviewLoading(false);
    }
  };

  // Handle Toggle Job Status (PUBLISHED <-> CLOSED)
  const handleToggleJobStatus = async (job, newStatus) => {
    try {
      const jobId = job.id || job.jobId;
      await apiClient.patch(`/jobs/${jobId}/status`, { status: newStatus });
      setJobs((prev) =>
        prev.map((item) =>
          (item.id || item.jobId) === jobId ? { ...item, status: newStatus } : item
        )
      );
      if (previewData && (previewData.id || previewData.jobId) === jobId) {
        setPreviewData((prev) => ({ ...prev, status: newStatus }));
      }
      setActionSuccess(
        newStatus === "CLOSED"
          ? `Đã tạm đóng nhận hồ sơ cho tin "${job.title}"`
          : `Đã mở lại bài đăng tuyển dụng "${job.title}"`
      );
      setTimeout(() => setActionSuccess(null), 3500);
    } catch (err) {
      alert(err.response?.data?.message || "Không thể cập nhật trạng thái tin tuyển dụng!");
    }
  };

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPagination((p) => ({ ...p, page: 1 }));
    }, 400);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Fetch Jobs from Real Backend
  const fetchJobs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
      };
      if (debouncedSearch.trim()) params.keyword = debouncedSearch.trim();
      if (statusFilter !== "ALL") params.status = statusFilter;

      const res = await apiClient.get("/jobs", { params });
      const data = res.data?.data;

      if (data) {
        setJobs(data.jobs || []);
        if (data.pagination) {
          setPagination((prev) => ({
            ...prev,
            total: data.pagination.total || 0,
            totalPages: data.pagination.totalPages || 1,
            page: data.pagination.page || prev.page,
          }));
        }
      }
    } catch (err) {
      console.error("Lỗi khi tải danh sách tin tuyển dụng:", err);
      setError(
        err.response?.data?.message ||
        "Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối và thử lại."
      );
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, debouncedSearch, statusFilter]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  // Handle Remove Job (Gỡ bỏ tin vi phạm)
  const handleConfirmDeleteJob = async () => {
    if (!selectedJob) return;

    setSubmitting(true);
    try {
      const jobId = selectedJob.id || selectedJob.jobId;
      await apiClient.delete(`/jobs/${jobId}`);

      setActionSuccess(`Đã gỡ bỏ bài đăng tuyển dụng "${selectedJob.title}" thành công!`);

      // Update state
      setJobs((prev) => prev.filter((j) => (j.id || j.jobId) !== jobId));
      setPagination((p) => ({ ...p, total: Math.max(0, p.total - 1) }));

      setSelectedJob(null);
      setTimeout(() => setActionSuccess(null), 3500);
    } catch (err) {
      alert(err.response?.data?.message || err.message || "Gỡ bài tuyển dụng thất bại!");
    } finally {
      setSubmitting(false);
    }
  };

  const renderSalary = (job) => {
    if (job.salaryType === "NEGOTIABLE" || !job.salaryMin) {
      return "Thỏa thuận";
    }
    if (job.salaryType === "EXACT") {
      return `${formatNumber(job.salaryMin)} VNĐ`;
    }
    return `${formatNumber(job.salaryMin)} - ${formatNumber(job.salaryMax)} VNĐ`;
  };

  const handleExportCSV = () => {
    if (!jobs || jobs.length === 0) {
      alert("Không có dữ liệu việc làm để xuất!");
      return;
    }
    const exportData = jobs.map((j) => ({
      title: j.title || "---",
      companyName: j.company?.name || j.companyName || "---",
      location: j.workLocation || j.province || j.city || "---",
      salary: renderSalary(j),
      jobType: j.jobType || "---",
      experienceLevel: j.experienceLevel || "---",
      status: j.status === "PUBLISHED" ? "Đang hiển thị" : j.status === "CLOSED" ? "Đã đóng" : j.status,
      createdAt: formatDate(j.createdAt),
    }));

    exportToCSV(exportData, `danh-sach-viec-lam-${new Date().toISOString().slice(0, 10)}`, [
      { key: "title", label: "Tiêu đề việc làm" },
      { key: "companyName", label: "Công ty" },
      { key: "location", label: "Địa điểm" },
      { key: "salary", label: "Mức lương" },
      { key: "jobType", label: "Hình thức làm việc" },
      { key: "experienceLevel", label: "Kinh nghiệm" },
      { key: "status", label: "Trạng thái" },
      { key: "createdAt", label: "Ngày đăng" },
    ]);
  };

  const clientPortalUrl = getClientPortalUrl();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight uppercase">Quản lý việc làm</h1>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            disabled={loading || jobs.length === 0}
            className="h-9 gap-1.5 text-xs shadow-sm"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Xuất CSV</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchJobs}
            disabled={loading}
            className="h-9 gap-1.5 text-xs shadow-sm"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Làm mới</span>
          </Button>
        </div>
      </div>

      {actionSuccess && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-[#F0F9F3] border border-[#B7E1C4] text-[#166534] dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300 text-xs font-medium">
          <CheckCircle2 className="h-4 w-4 text-[#1E7B44] dark:text-emerald-400 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between p-3.5 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button variant="outline" size="sm" onClick={fetchJobs} className="h-7 text-xs">
            Thử lại
          </Button>
        </div>
      )}

      <Card className="shadow-sm border-border/80 overflow-hidden">
        <CardHeader className="px-6 py-4 border-b border-border/60 space-y-0">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="flex items-baseline gap-2">
              <CardTitle className="text-base font-bold text-foreground">
                Danh sách việc làm
              </CardTitle>
              <span className="text-[13px] font-medium text-muted-foreground tabular-nums">
                ({pagination.total})
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Tìm theo tiêu đề tin, kỹ năng..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 h-9 text-xs"
                />
              </div>

              <select
                aria-label="Lọc theo trạng thái việc làm"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPagination((p) => ({ ...p, page: 1 }));
                }}
                className="h-9 rounded-md border border-input bg-card px-3 text-xs text-foreground shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
              >
                <option value="ALL">Trạng thái: Tất cả</option>
                <option value="PUBLISHED">Trạng thái: Đang mở</option>
                <option value="DRAFT">Trạng thái: Bản nháp</option>
                <option value="CLOSED">Trạng thái: Đã đóng</option>
              </select>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="px-6 text-[13px] font-semibold text-muted-foreground">
                  Tin tuyển dụng
                </TableHead>
                <TableHead className="px-4 text-[13px] font-semibold text-muted-foreground">
                  Mức lương & Địa điểm
                </TableHead>
                <TableHead className="px-4 text-[13px] font-semibold text-muted-foreground">
                  Trạng thái
                </TableHead>
                <TableHead className="px-4 text-[13px] font-semibold text-muted-foreground">
                  Ngày đăng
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
                    Đang tải danh sách việc làm...
                  </TableCell>
                </TableRow>
              ) : jobs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center text-xs text-muted-foreground">
                    Không tìm thấy tin tuyển dụng nào phù hợp.
                  </TableCell>
                </TableRow>
              ) : (
                jobs.map((j) => {
                  const jobId = j.id || j.jobId;
                  const isPublished = j.status === "PUBLISHED" || j.status === "ACTIVE";

                  return (
                    <TableRow key={jobId} className="hover:bg-muted/20">
                      <TableCell className="px-6 py-3.5">
                        <div className="font-semibold text-xs text-foreground max-w-md truncate">
                          {j.title}
                        </div>
                        <div className="text-[13px] text-muted-foreground truncate max-w-md">
                          {j.companyName || j.company?.companyName || "Chưa gắn công ty"}
                        </div>
                      </TableCell>

                      <TableCell className="px-4 py-3.5">
                        <div className="text-xs font-medium text-[#1E7B44] dark:text-emerald-400 tabular-nums">
                          {renderSalary(j)}
                        </div>
                        <div className="text-[13px] text-muted-foreground">
                          {j.province || "Toàn quốc"}
                        </div>
                      </TableCell>

                      <TableCell className="px-4 py-3.5 whitespace-nowrap">
                        {isPublished ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E7B44] dark:text-emerald-400">
                            <span className="h-2 w-2 rounded-full bg-[#1E7B44] dark:bg-emerald-400" />
                            Đang mở
                          </span>
                        ) : j.status === "DRAFT" ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9A5506] dark:text-amber-400">
                            <span className="h-2 w-2 rounded-full bg-amber-500" />
                            Bản nháp
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                            <span className="h-2 w-2 rounded-full bg-muted-foreground/60" />
                            {j.status === "CLOSED" ? "Đã đóng" : j.status}
                          </span>
                        )}
                      </TableCell>

                      <TableCell className="px-4 py-3.5 text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                        {formatDate(j.createdAt || j.publishedAt)}
                      </TableCell>

                      <TableCell className="px-6 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-4">
                          <button
                            type="button"
                            onClick={() => handlePreviewJob(j)}
                            className="text-xs font-semibold text-primary hover:underline"
                          >
                            Chi tiết
                          </button>

                          {isPublished ? (
                            <button
                              type="button"
                              onClick={() => handleToggleJobStatus(j, "CLOSED")}
                              className="text-xs font-semibold text-[#9A5506] dark:text-amber-400 hover:underline"
                            >
                              Đóng
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleToggleJobStatus(j, "PUBLISHED")}
                              className="text-xs font-semibold text-[#1E7B44] dark:text-emerald-400 hover:underline"
                            >
                              Mở lại
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setSelectedJob(j)}
                            className="text-xs font-semibold text-destructive hover:underline"
                          >
                            Gỡ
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
            Trang {pagination.page} / {pagination.totalPages} ({pagination.total} việc làm)
          </TablePagination>
        </CardContent>
      </Card>

      {selectedJob && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#152329]/50"
          onClick={() => !submitting && setSelectedJob(null)}
        >
          <Card
            className="w-full max-w-md shadow-lg border-border overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <CardHeader className="px-6 py-4 border-b border-border/60 flex flex-row items-start justify-between gap-3 space-y-0">
              <CardTitle className="text-base font-bold text-foreground">
                Xác nhận gỡ tin tuyển dụng
              </CardTitle>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setSelectedJob(null)}
                aria-label="Đóng"
                className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </CardHeader>
            <CardContent className="px-6 py-4 space-y-2 text-xs">
              <p className="text-foreground font-semibold">{selectedJob.title}</p>
              <p className="text-muted-foreground">
                Doanh nghiệp: {selectedJob.companyName || "Chưa cập nhật"}
              </p>
              <p className="text-destructive pt-1">
                Tin tuyển dụng sẽ bị gỡ hoàn toàn khỏi hệ thống.
              </p>
            </CardContent>
            <div className="px-6 py-3.5 border-t border-border/60 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={submitting}
                onClick={() => setSelectedJob(null)}
                className="h-9 text-xs"
              >
                Hủy
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={submitting}
                variant="destructive"
                onClick={handleConfirmDeleteJob}
                className="h-9 text-xs font-semibold gap-1.5"
              >
                {submitting && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                <span>Xác nhận gỡ</span>
              </Button>
            </div>
          </Card>
        </div>
      )}

      {previewJob && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#152329]/50"
          onClick={() => setPreviewJob(null)}
        >
          <Card
            className="w-full max-w-xl max-h-[88vh] flex flex-col shadow-lg border-border overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <CardHeader className="px-6 py-4 border-b border-border/60 flex flex-row items-start justify-between gap-4 space-y-0 shrink-0">
              <div className="min-w-0">
                <CardTitle className="text-base font-bold text-foreground">
                  {previewJob.title}
                </CardTitle>
                <p className="text-[13px] text-muted-foreground mt-0.5 truncate">
                  {previewJob.companyName || "Chưa cập nhật"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewJob(null)}
                aria-label="Đóng"
                className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </CardHeader>

            <CardContent className="px-6 py-5 overflow-y-auto space-y-5 text-xs">
              {previewLoading ? (
                <div className="py-12 text-center text-xs text-muted-foreground">
                  Đang tải chi tiết tin tuyển dụng...
                </div>
              ) : (
                <>
                  <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
                    <div>
                      <dt className="text-[13px] text-muted-foreground">Mức lương</dt>
                      <dd className="mt-1 font-semibold text-[#1E7B44] dark:text-emerald-400 tabular-nums">
                        {renderSalary(previewData || previewJob)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[13px] text-muted-foreground">Địa điểm</dt>
                      <dd className="mt-1 font-medium text-foreground">
                        {previewData?.province || previewJob.province || "Toàn quốc"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[13px] text-muted-foreground">Kinh nghiệm</dt>
                      <dd className="mt-1 font-medium text-foreground">
                        {previewData?.experience || previewJob.experience || "Không yêu cầu"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[13px] text-muted-foreground">Hạn nộp</dt>
                      <dd className="mt-1 font-medium text-foreground tabular-nums">
                        {formatDate(previewData?.deadline || previewJob.deadline)}
                      </dd>
                    </div>
                  </dl>

                  {previewData?.skills?.length > 0 && (
                    <div className="pt-4 border-t border-border/60">
                      <h3 className="text-[13px] font-semibold text-muted-foreground mb-2">
                        Kỹ năng yêu cầu
                      </h3>
                      <div className="flex flex-wrap gap-1.5">
                        {previewData.skills.map((s, idx) => (
                          <span
                            key={idx}
                            className="px-2.5 py-0.5 rounded-md bg-muted text-foreground text-[13px] font-medium"
                          >
                            {typeof s === "string" ? s : s.skillName || s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {previewData?.description && (
                    <div className="pt-4 border-t border-border/60 space-y-1.5">
                      <h3 className="text-[13px] font-semibold text-muted-foreground">
                        Mô tả công việc
                      </h3>
                      <div className="whitespace-pre-line text-foreground/90 leading-relaxed">
                        {previewData.description}
                      </div>
                    </div>
                  )}

                  {previewData?.requirements && (
                    <div className="pt-4 border-t border-border/60 space-y-1.5">
                      <h3 className="text-[13px] font-semibold text-muted-foreground">
                        Yêu cầu ứng viên
                      </h3>
                      <div className="whitespace-pre-line text-foreground/90 leading-relaxed">
                        {previewData.requirements}
                      </div>
                    </div>
                  )}

                  {previewData?.benefits && (
                    <div className="pt-4 border-t border-border/60 space-y-1.5">
                      <h3 className="text-[13px] font-semibold text-muted-foreground">
                        Quyền lợi
                      </h3>
                      <div className="whitespace-pre-line text-foreground/90 leading-relaxed">
                        {previewData.benefits}
                      </div>
                    </div>
                  )}
                </>
              )}
            </CardContent>

            <div className="px-6 py-3.5 border-t border-border/60 flex items-center justify-between gap-2 shrink-0">
              <a
                href={`${clientPortalUrl}/jobs/${previewJob.id || previewJob.jobId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-primary hover:underline"
              >
                Mở trên trang chính
              </a>
              <div className="flex items-center gap-2">
                {previewJob.status === "PUBLISHED" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      handleToggleJobStatus(previewJob, "CLOSED");
                      setPreviewJob((prev) => ({ ...prev, status: "CLOSED" }));
                    }}
                    className="h-9 text-xs"
                  >
                    Đóng tin
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => {
                      handleToggleJobStatus(previewJob, "PUBLISHED");
                      setPreviewJob((prev) => ({ ...prev, status: "PUBLISHED" }));
                    }}
                    className="h-9 text-xs bg-[#1E7B44] hover:bg-[#166534] text-white"
                  >
                    Mở lại tin
                  </Button>
                )}

                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => {
                    const j = previewJob;
                    setPreviewJob(null);
                    setSelectedJob(j);
                  }}
                  className="h-9 text-xs font-semibold"
                >
                  Gỡ tin
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

export default JobsManagementPage;
