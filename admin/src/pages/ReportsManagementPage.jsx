import React, { useState, useEffect, useCallback } from "react";
import {
  AlertTriangle,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  RefreshCw,
  AlertCircle,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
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
import apiClient from "@/lib/apiClient";
import { formatDate } from "@/lib/utils";
import { useNotificationStore } from "@/store/useNotificationStore";
import { useToastStore } from "@/store/useToastStore";

export function ReportsManagementPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { decrementPendingReports } = useNotificationStore();
  const toast = useToastStore();

  // Filters & Pagination
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  // Action modal
  const [selectedReport, setSelectedReport] = useState(null);
  const [actionStatus, setActionStatus] = useState("RESOLVED"); // 'RESOLVED' | 'REJECTED'

  const [adminNote, setAdminNote] = useState("");
  const [alsoDeleteJob, setAlsoDeleteJob] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [actionSuccess, setActionSuccess] = useState(null);

  // Fetch Reports
  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
      };
      if (statusFilter !== "ALL") params.status = statusFilter;

      const res = await apiClient.get("/job-reports", { params });
      const data = res.data?.data;

      if (data) {
        setReports(data.reports || data.data || []);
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
      console.error("Lỗi khi tải danh sách báo cáo vi phạm:", err);
      setError(
        err.response?.data?.message ||
        "Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối và thử lại."
      );
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, statusFilter]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  // Handle Update Report Status
  const handleConfirmReportAction = async (e) => {
    e.preventDefault();
    if (!selectedReport) return;

    setSubmitting(true);
    try {
      const reportId = selectedReport.reportId || selectedReport.id;
      await apiClient.patch(`/job-reports/${reportId}/status`, {
        status: actionStatus,
        adminNote: adminNote.trim() || undefined,
      });

      let extraMsg = "";
      if (actionStatus === "RESOLVED" && alsoDeleteJob && selectedReport.jobId) {
        try {
          await apiClient.delete(`/jobs/${selectedReport.jobId}`);
          extraMsg = " và đã tự động gỡ bỏ tin tuyển dụng vi phạm khỏi hệ thống";
        } catch (delErr) {
          console.warn("Không thể xóa job tự động:", delErr.message);
        }
      }

      const msg = `Đã xử lý báo cáo vi phạm thành công${extraMsg}!`;
      if (selectedReport.status === "PENDING") {
        decrementPendingReports();
      }
      toast.success(msg);
      setActionSuccess(msg);

      // Update state
      setReports((prev) =>
        prev.map((r) =>
          (r.reportId || r.id) === reportId
            ? { ...r, status: actionStatus, adminNote: adminNote.trim() }
            : r
        )
      );

      setSelectedReport(null);
      setAdminNote("");
      setTimeout(() => setActionSuccess(null), 3500);
    } catch (err) {
      alert(err.response?.data?.message || "Không thể cập nhật trạng thái báo cáo!");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Xử lý báo cáo vi phạm</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Xem xét và giải quyết các khiếu nại, tin tuyển dụng có dấu hiệu lừa đảo do ứng viên phản ánh
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchReports}
            disabled={loading}
            className="h-9 gap-1.5 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Làm mới</span>
          </Button>
        </div>
      </div>

      {/* Success Notification */}
      {actionSuccess && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-[#F0F9F3] border border-[#B7E1C4] text-[#166534] dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300 text-xs font-medium">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1E7B44] dark:text-emerald-400" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div className="flex items-center justify-between p-3.5 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button variant="outline" size="sm" onClick={fetchReports} className="h-7 text-xs">
            Thử lại
          </Button>
        </div>
      )}

      {/* Filter Tabs */}
      <Card className="border-border/80">
        <CardContent className="p-3.5 sm:p-4">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-muted-foreground font-medium shrink-0">Trạng thái:</span>
            <div className="flex items-center gap-1 bg-card p-1 rounded-lg border border-border text-xs flex-wrap">
              {[
                { key: "PENDING", label: "Chờ xử lý" },
                { key: "INVESTIGATING", label: "Đang kiểm tra" },
                { key: "RESOLVED", label: "Đã giải quyết" },
                { key: "REJECTED", label: "Bác bỏ" },
                { key: "ALL", label: "Tất cả" },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setStatusFilter(item.key);
                    setPagination((p) => ({ ...p, page: 1 }));
                  }}
                  className={`px-2.5 py-1 rounded-md text-xs transition-colors cursor-pointer ${
                    statusFilter === item.key
                      ? "bg-primary text-primary-foreground font-semibold"
                      : "font-medium text-foreground/80 hover:bg-muted/50 hover:text-foreground"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Reports Table */}
      <Card className="border-border/80 overflow-hidden">
        <CardHeader className="p-4 border-b border-border/60 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-semibold">
              Danh sách khiếu nại ({pagination.total})
            </CardTitle>
            <CardDescription className="text-xs mt-0.5 tabular-nums">
              Trang {pagination.page} / {pagination.totalPages}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="text-xs font-semibold">Tin bị khiếu nại</TableHead>
                <TableHead className="text-xs font-semibold">Lý do vi phạm</TableHead>
                <TableHead className="text-xs font-semibold">Mô tả chi tiết</TableHead>
                <TableHead className="text-xs font-semibold">Trạng thái</TableHead>
                <TableHead className="text-xs font-semibold">Thời gian</TableHead>
                <TableHead className="text-xs font-semibold text-center w-[140px]">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-40 text-center">
                    <div className="flex flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
                      <RefreshCw className="h-5 w-5 animate-spin text-primary" />
                      <span>Đang tải danh sách báo cáo vi phạm...</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : reports.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-xs text-muted-foreground">
                    Không có báo cáo vi phạm nào trong mục này.
                  </TableCell>
                </TableRow>
              ) : (
                reports.map((r) => {
                  const reportId = r.reportId || r.id;
                  const isPending = r.status === "PENDING";
                  const isInvestigating = r.status === "INVESTIGATING";
                  const isResolved = r.status === "RESOLVED";
                  const isRejected = r.status === "REJECTED";

                  return (
                    <TableRow key={reportId} className="hover:bg-muted/30">
                      <TableCell>
                        <div className="font-semibold text-xs text-foreground max-w-xs line-clamp-1">
                          {r.jobPost?.title || `Tin tuyển dụng #${r.jobId?.slice(0, 8)}`}
                        </div>
                        <a
                          href={`http://localhost:3000/jobs/${r.jobId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[12px] text-primary hover:underline mt-0.5"
                        >
                          <span>Mở bài đăng</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </TableCell>

                      <TableCell>
                        <Badge variant="destructive" className="text-[12px]">
                          {r.reason}
                        </Badge>
                      </TableCell>

                      <TableCell className="text-xs text-muted-foreground max-w-sm">
                        <p className="line-clamp-2">{r.description || "Không có mô tả kèm theo."}</p>
                        {r.adminNote && (
                          <p className="text-[12px] text-foreground font-medium mt-1">
                            Ghi chú quản trị viên: {r.adminNote}
                          </p>
                        )}
                      </TableCell>

                      <TableCell>
                        {isPending ? (
                          <Badge variant="warning" className="text-[12px] gap-1">
                            <Clock className="h-3 w-3" />
                            Chờ giải quyết
                          </Badge>
                        ) : isInvestigating ? (
                          <Badge variant="info" className="text-[12px]">
                            Đang kiểm tra
                          </Badge>
                        ) : isResolved ? (
                          <Badge variant="success" className="text-[12px] gap-1">
                            <CheckCircle2 className="h-3 w-3" />
                            Đã xử lý
                          </Badge>
                        ) : isRejected ? (
                          <Badge variant="outline" className="text-[12px] text-foreground/80">
                            Đã bác bỏ
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="text-[12px]">
                            {r.status}
                          </Badge>
                        )}
                      </TableCell>

                      <TableCell className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                        {formatDate(r.reportedAt || r.createdAt)}
                      </TableCell>

                      <TableCell className="text-center whitespace-nowrap">
                        {isPending ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedReport(r);
                              setActionStatus("RESOLVED");
                              setAdminNote("");
                            }}
                            className="h-7 text-xs border-primary/40 text-primary hover:bg-primary/10 font-semibold"
                          >
                            Xử lý
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setSelectedReport(r);
                              setActionStatus("REJECTED");
                              setAdminNote(r.adminNote || "");
                            }}
                            className="h-7 text-xs text-foreground/80 hover:text-foreground"
                          >
                            Cập nhật lại
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="p-3 border-t border-border/60 flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                Trang {pagination.page} / {pagination.totalPages} ({pagination.total} báo cáo)
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pagination.page <= 1 || loading}
                  onClick={() => setPagination((p) => ({ ...p, page: p.page - 1 }))}
                  className="h-7 w-7 p-0"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pagination.page >= pagination.totalPages || loading}
                  onClick={() => setPagination((p) => ({ ...p, page: p.page + 1 }))}
                  className="h-7 w-7 p-0"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Action Dialog */}
      {selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#152329]/50">
          <Card className="w-full max-w-md shadow-lg border-border overflow-hidden">
            <CardHeader className="pb-3 flex flex-row items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-primary/10 text-primary shrink-0">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="text-sm font-semibold">
                    Cập nhật kết quả xử lý báo cáo
                  </CardTitle>
                  <CardDescription className="text-xs mt-0.5">
                    Lý do: <span className="font-semibold text-foreground">{selectedReport.reason}</span>
                  </CardDescription>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSelectedReport(null)}
                className="h-7 w-7 p-0 rounded-md text-foreground/70 hover:text-foreground shrink-0"
                aria-label="Đóng"
              >
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <form onSubmit={handleConfirmReportAction}>
              <CardContent className="space-y-3 pt-0">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold block">Quyết định xử lý</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setActionStatus("RESOLVED")}
                      className={`p-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                        actionStatus === "RESOLVED"
                          ? "border-[#B7E1C4] bg-[#F0F9F3] text-[#166534] dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                          : "border-border text-foreground/80 hover:bg-muted"
                      }`}
                    >
                      Xác nhận vi phạm
                    </button>
                    <button
                      type="button"
                      onClick={() => setActionStatus("REJECTED")}
                      className={`p-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                        actionStatus === "REJECTED"
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border text-foreground/80 hover:bg-muted"
                      }`}
                    >
                      Bác bỏ khiếu nại
                    </button>
                  </div>
                </div>

                {actionStatus === "RESOLVED" && (
                  <div className="flex items-start gap-2 p-2.5 rounded-lg border border-destructive/20 bg-destructive/5 text-destructive">
                    <input
                      type="checkbox"
                      id="alsoDeleteJob"
                      checked={alsoDeleteJob}
                      onChange={(e) => setAlsoDeleteJob(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded-sm text-destructive focus:ring-destructive accent-destructive"
                    />
                    <label htmlFor="alsoDeleteJob" className="text-xs font-medium cursor-pointer">
                      Đồng thời gỡ bỏ tin tuyển dụng này khỏi hệ thống
                    </label>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold block">Ghi chú của quản trị viên</label>
                  <textarea
                    placeholder="VD: Đã xác minh bài đăng vi phạm và gỡ bỏ / Bài đăng hợp lệ..."
                    value={adminNote}
                    onChange={(e) => setAdminNote(e.target.value)}
                    className="w-full min-h-[70px] p-2.5 text-[13px] rounded-md bg-card border border-border focus:outline-none focus:border-primary"
                  />
                </div>
              </CardContent>
              <div className="p-4 bg-muted/30 border-t border-border flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={submitting}
                  onClick={() => setSelectedReport(null)}
                  className="h-8 text-xs"
                >
                  Hủy
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={submitting}
                  className="h-8 text-xs font-semibold gap-1.5"
                >
                  {submitting && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                  <span>Lưu quyết định</span>
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}

export default ReportsManagementPage;

