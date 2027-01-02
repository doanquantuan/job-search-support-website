import { useState, useEffect, useCallback } from "react";
import {
  RefreshCw,
  AlertCircle,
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
import { formatDate, getClientPortalUrl } from "@/lib/utils";
import { useNotificationStore } from "@/store/useNotificationStore";
import { useToastStore } from "@/store/useToastStore";

const REPORT_REASON_LABELS = {
  FRAUD: "Lừa đảo, đa cấp hoặc thu phí",
  FAKE_INFORMATION: "Thông tin giả mạo, sai sự thật",
  DUPLICATE: "Tin đăng trùng lặp hoặc spam",
  INAPPROPRIATE_CONTENT: "Nội dung phản cảm, vi phạm pháp luật",
  OTHER: "Lý do khác",
};

const getReasonLabel = (reason) => REPORT_REASON_LABELS[reason] || reason || "Không rõ";

export function ReportsManagementPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { decrementPendingReports } = useNotificationStore();
  const toast = useToastStore();

  const [statusFilter, setStatusFilter] = useState("ALL");
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  const [selectedReport, setSelectedReport] = useState(null);
  const [actionStatus, setActionStatus] = useState("RESOLVED");

  const [adminNote, setAdminNote] = useState("");
  const [alsoBanJob, setAlsoBanJob] = useState(true);
  const [submitting, setSubmitting] = useState(false);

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

  const handleConfirmReportAction = async (e) => {
    e.preventDefault();
    if (!selectedReport) return;

    setSubmitting(true);
    try {
      const reportId = selectedReport.reportId || selectedReport.id;
      const shouldBanJob = actionStatus === "RESOLVED" && alsoBanJob;
      await apiClient.patch(`/job-reports/${reportId}/status`, {
        status: actionStatus,
        adminNote: adminNote.trim() || undefined,
        banJob: shouldBanJob,
      });

      const extraMsg = shouldBanJob
        ? " và đã khóa tin tuyển dụng vi phạm (Bị cấm)"
        : "";

      const msg = `Đã xử lý báo cáo vi phạm thành công${extraMsg}!`;
      if (selectedReport.status === "PENDING") {
        decrementPendingReports();
      }
      toast.success(msg);

      setReports((prev) =>
        prev.map((r) =>
          (r.reportId || r.id) === reportId
            ? { ...r, status: actionStatus, adminNote: adminNote.trim() }
            : r
        )
      );

      setSelectedReport(null);
      setAdminNote("");
    } catch (err) {
      toast.error(err.response?.data?.message || "Không thể cập nhật trạng thái báo cáo.");
    } finally {
      setSubmitting(false);
    }
  };

  const clientPortalUrl = getClientPortalUrl();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight uppercase">Xử lý báo cáo vi phạm</h1>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchReports}
            disabled={loading}
            className="h-9 gap-1.5 text-xs shadow-sm"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Làm mới</span>
          </Button>
        </div>
      </div>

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

      <Card className="shadow-sm border-border/80 overflow-hidden">
        <CardHeader className="px-6 py-4 border-b border-border/60 space-y-0">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-baseline gap-2">
              <CardTitle className="text-base font-bold text-foreground">
                Danh sách khiếu nại
              </CardTitle>
              <span className="text-[13px] font-medium text-muted-foreground tabular-nums">
                ({pagination.total})
              </span>
            </div>

            <select
              aria-label="Lọc theo trạng thái báo cáo"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPagination((p) => ({ ...p, page: 1 }));
              }}
              className="h-9 rounded-none border border-input bg-card px-3 text-xs text-foreground shadow-sm focus:outline-none focus:ring-1 focus:ring-ring self-start sm:self-auto"
            >
              <option value="PENDING">Trạng thái: Chờ xử lý</option>
              <option value="INVESTIGATING">Trạng thái: Đang kiểm tra</option>
              <option value="RESOLVED">Trạng thái: Đã giải quyết</option>
              <option value="REJECTED">Trạng thái: Đã bác bỏ</option>
              <option value="ALL">Trạng thái: Tất cả</option>
            </select>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="px-6 text-[13px] font-semibold text-muted-foreground">
                  Tin bị khiếu nại
                </TableHead>
                <TableHead className="px-4 text-[13px] font-semibold text-muted-foreground">
                  Lý do & Mô tả
                </TableHead>
                <TableHead className="px-4 text-[13px] font-semibold text-muted-foreground">
                  Trạng thái
                </TableHead>
                <TableHead className="px-4 text-[13px] font-semibold text-muted-foreground">
                  Thời gian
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
                    Đang tải danh sách báo cáo...
                  </TableCell>
                </TableRow>
              ) : reports.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center text-xs text-muted-foreground">
                    Không có báo cáo vi phạm nào phù hợp.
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
                    <TableRow key={reportId} className="hover:bg-muted/20">
                      <TableCell className="px-6 py-3.5">
                        <div className="font-semibold text-xs text-foreground max-w-xs truncate">
                          {r.jobPost?.title || `Tin tuyển dụng #${r.jobId?.slice(0, 8)}`}
                        </div>
                        <a
                          href={`${clientPortalUrl}/jobs/${r.jobId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[13px] text-primary hover:underline font-medium"
                        >
                          Mở bài đăng
                        </a>
                      </TableCell>

                      <TableCell className="px-4 py-3.5 max-w-sm">
                        <Badge variant="destructive" className="text-[12px]">
                          {getReasonLabel(r.reason)}
                        </Badge>
                        {r.description && (
                          <p className="text-[13px] text-muted-foreground line-clamp-2 mt-1">
                            {r.description}
                          </p>
                        )}
                        {r.adminNote && (
                          <p className="text-[12px] text-foreground font-medium mt-1">
                            Ghi chú: {r.adminNote}
                          </p>
                        )}
                      </TableCell>

                      <TableCell className="px-4 py-3.5 whitespace-nowrap">
                        {isPending ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9A5506] dark:text-amber-400">
                            <span className="h-2 w-2 rounded-full bg-amber-500" />
                            Chờ xử lý
                          </span>
                        ) : isInvestigating ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#005A9C] dark:text-blue-400">
                            <span className="h-2 w-2 rounded-full bg-[#005A9C] dark:bg-blue-400" />
                            Đang kiểm tra
                          </span>
                        ) : isResolved ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E7B44] dark:text-emerald-400">
                            <span className="h-2 w-2 rounded-full bg-[#1E7B44] dark:bg-emerald-400" />
                            Đã giải quyết
                          </span>
                        ) : isRejected ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                            <span className="h-2 w-2 rounded-full bg-muted-foreground/60" />
                            Đã bác bỏ
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">{r.status}</span>
                        )}
                      </TableCell>

                      <TableCell className="px-4 py-3.5 text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                        {formatDate(r.reportedAt || r.createdAt)}
                      </TableCell>

                      <TableCell className="px-6 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedReport(r);
                            setActionStatus(isPending ? "RESOLVED" : "REJECTED");
                            setAdminNote(r.adminNote || "");
                          }}
                          className="text-xs font-normal text-primary hover:underline"
                        >
                          {isPending ? "Xử lý" : "Cập nhật"}
                        </button>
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
            Trang {pagination.page} / {pagination.totalPages} ({pagination.total} báo cáo)
          </TablePagination>
        </CardContent>
      </Card>

      {selectedReport && (
        <ModalBackdrop onClose={() => !submitting && setSelectedReport(null)}>
          <Card
            className="w-full max-w-md shadow-lg border-border overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <CardHeader className="px-6 py-4 border-b border-border/60 flex flex-row items-start justify-between gap-3 space-y-0">
              <div className="min-w-0">
                <CardTitle className="text-base font-bold text-foreground">
                  Xử lý báo cáo vi phạm
                </CardTitle>
                <p className="text-[13px] text-muted-foreground truncate mt-0.5">
                  Lý do: {getReasonLabel(selectedReport.reason)}
                </p>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setSelectedReport(null)}
                aria-label="Đóng"
                className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </CardHeader>
            <form onSubmit={handleConfirmReportAction}>
              <CardContent className="px-6 py-4 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground block">Quyết định xử lý</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setActionStatus("RESOLVED")}
                      className={`h-9 px-3 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
                        actionStatus === "RESOLVED"
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-foreground/80 hover:border-foreground/30 hover:text-foreground"
                      }`}
                    >
                      Xác nhận vi phạm
                    </button>
                    <button
                      type="button"
                      onClick={() => setActionStatus("REJECTED")}
                      className={`h-9 px-3 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
                        actionStatus === "REJECTED"
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-foreground/80 hover:border-foreground/30 hover:text-foreground"
                      }`}
                    >
                      Bác bỏ khiếu nại
                    </button>
                  </div>
                </div>

                {actionStatus === "RESOLVED" && (
                  <label
                    htmlFor="alsoBanJob"
                    className="flex items-start gap-2.5 p-3 rounded-md border border-border bg-card text-foreground text-xs cursor-pointer hover:border-foreground/30 transition-colors"
                  >
                    <input
                      type="checkbox"
                      id="alsoBanJob"
                      checked={alsoBanJob}
                      onChange={(e) => setAlsoBanJob(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded-sm accent-primary shrink-0"
                    />
                    <span className="leading-snug">
                      <span className="font-medium text-foreground block">
                        Đồng thời khóa tin tuyển dụng này
                      </span>
                      <span className="text-[11px] text-muted-foreground mt-0.5 block">
                        Chuyển tin tuyển dụng sang trạng thái Bị cấm
                      </span>
                    </span>
                  </label>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground block">
                    Ghi chú quản trị viên
                  </label>
                  <textarea
                    placeholder="VD: Đã xác minh bài đăng vi phạm và gỡ bỏ..."
                    value={adminNote}
                    onChange={(e) => setAdminNote(e.target.value)}
                    className="w-full min-h-[76px] p-2.5 text-xs rounded-md bg-card border border-border focus:outline-none focus:border-primary"
                  />
                </div>
              </CardContent>
              <div className="px-6 py-3.5 border-t border-border/60 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={submitting}
                  onClick={() => setSelectedReport(null)}
                  className="h-9 text-xs"
                >
                  Hủy
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={submitting}
                  className="h-9 text-xs font-semibold gap-1.5"
                >
                  {submitting && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                  <span>Lưu quyết định</span>
                </Button>
              </div>
            </form>
          </Card>
        </ModalBackdrop>
      )}
    </div>
  );
}

export default ReportsManagementPage;

