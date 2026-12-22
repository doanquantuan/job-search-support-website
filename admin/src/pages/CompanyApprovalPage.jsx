import React, { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Building2,
  Search,
  CheckCircle2,
  XCircle,
  Eye,
  FileText,
  ShieldCheck,
  AlertCircle,
  ExternalLink,
  RefreshCw,
  Download,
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
import apiClient from "@/lib/apiClient";
import { formatDate, exportToCSV } from "@/lib/utils";
import { useNotificationStore } from "@/store/useNotificationStore";
import { useToastStore } from "@/store/useToastStore";

export function CompanyApprovalPage() {
  const [searchParams] = useSearchParams();
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { decrementPendingCompanies } = useNotificationStore();
  const toast = useToastStore();

  // Filters & Pagination - Mặc định ở bộ lọc Tất cả ("ALL")
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") || "ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusStats, setStatusStats] = useState({
    ALL: 0,
    PENDING: 0,
    APPROVED: 0,
    REJECTED: 0,
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  // Action modals
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [actionType, setActionType] = useState(null); // 'APPROVE' | 'REJECT'
  const [rejectionReason, setRejectionReason] = useState("");
  const [adminNote, setAdminNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [actionSuccess, setActionSuccess] = useState(null);

  // Viewing License Document
  const [licenseLoading, setLicenseLoading] = useState(false);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPagination((p) => ({ ...p, page: 1 }));
    }, 400);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Fetch Companies from Real Backend (Admin endpoint)
  const fetchCompanies = useCallback(async (signal) => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        verificationStatus: statusFilter || "ALL",
      };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

      const res = await apiClient.get("/companies/admin", { params, signal });
      const data = res.data?.data;

      if (data) {
        setCompanies(data.companies || data.data || []);
        if (data.stats) {
          setStatusStats(data.stats);
        }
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
      if (err?.name === "CanceledError" || err?.code === "ERR_CANCELED") {
        return;
      }
      console.error("Lỗi khi tải danh sách doanh nghiệp:", err);
      setError(
        err.response?.data?.message ||
        "Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối và thử lại."
      );
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, [pagination.page, pagination.limit, statusFilter, debouncedSearch]);

  useEffect(() => {
    const abortController = new AbortController();
    fetchCompanies(abortController.signal);
    return () => abortController.abort();
  }, [fetchCompanies]);

  // Xem GPKD bằng Presigned URL
  const handleViewLicense = async (company) => {
    setLicenseLoading(true);
    try {
      const res = await apiClient.get(`/companies/${company.companyId || company.id}/license-url`);
      const presignedUrl = res.data?.data?.presignedUrl;
      if (presignedUrl) {
        window.open(presignedUrl, "_blank", "noopener,noreferrer");
      } else {
        alert("Doanh nghiệp này chưa tải lên tài liệu GPKD.");
      }
    } catch (err) {
      alert(err.response?.data?.message || "Không thể tải đường dẫn xem tài liệu!");
    } finally {
      setLicenseLoading(false);
    }
  };

  // Submit Duyệt / Từ chối
  const handleConfirmVerification = async (e) => {
    e.preventDefault();
    if (!selectedCompany || !actionType) return;

    if (actionType === "REJECT" && !rejectionReason.trim()) {
      alert("Vui lòng nêu rõ lý do từ chối hồ sơ!");
      return;
    }

    setSubmitting(true);
    try {
      const targetStatus = actionType === "APPROVE" ? "APPROVED" : "REJECTED";
      const payload = {
        status: targetStatus,
        rejectionReason: actionType === "REJECT" ? rejectionReason.trim() : undefined,
        adminNote: adminNote.trim() || undefined,
      };

      const res = await apiClient.patch(
        `/companies/${selectedCompany.companyId || selectedCompany.id}/verification`,
        payload
      );

      // Cập nhật số badge thông báo tức thì trên Header & Sidebar
      if (selectedCompany.verificationStatus === "PENDING") {
        decrementPendingCompanies();
      }

      toast.success(res.data?.message || (targetStatus === "APPROVED" ? "Đã xác thực công ty thành công!" : "Đã từ chối cấp xác thực!"));
      setActionSuccess(res.data?.message || `Thao tác thành công!`);

      // Update local state
      const prevStatus = selectedCompany.verificationStatus;
      setCompanies((prev) =>
        prev.map((c) =>
          (c.companyId || c.id) === (selectedCompany.companyId || selectedCompany.id)
            ? { ...c, verificationStatus: targetStatus }
            : c
        )
      );
      if (prevStatus && prevStatus !== targetStatus) {
        setStatusStats((prev) => ({
          ...prev,
          [prevStatus]: Math.max(0, (prev[prevStatus] || 0) - 1),
          [targetStatus]: (prev[targetStatus] || 0) + 1,
        }));
      }

      // Close modal
      setSelectedCompany(null);
      setActionType(null);
      setRejectionReason("");
      setAdminNote("");

      setTimeout(() => setActionSuccess(null), 3500);
    } catch (err) {
      alert(err.response?.data?.message || err.message || "Thao tác xác thực công ty thất bại!");
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCSV = () => {
    if (!companies || companies.length === 0) {
      alert("Không có dữ liệu công ty để xuất!");
      return;
    }
    const exportData = companies.map((c) => ({
      name: c.name || "---",
      taxCode: c.taxCode || "---",
      email: c.email || "---",
      phone: c.phone || "---",
      industry: c.industry || "---",
      companySize: c.companySize || "---",
      verificationStatus:
        c.verificationStatus === "APPROVED"
          ? "Đã xác thực"
          : c.verificationStatus === "PENDING"
          ? "Chờ xác thực"
          : c.verificationStatus === "REJECTED"
          ? "Từ chối"
          : c.verificationStatus,
      createdAt: formatDate(c.createdAt),
    }));

    exportToCSV(exportData, `danh-sach-cong-ty-${new Date().toISOString().slice(0, 10)}`, [
      { key: "name", label: "Tên công ty" },
      { key: "taxCode", label: "Mã số thuế" },
      { key: "email", label: "Email" },
      { key: "phone", label: "Số điện thoại" },
      { key: "industry", label: "Lĩnh vực" },
      { key: "companySize", label: "Quy mô" },
      { key: "verificationStatus", label: "Trạng thái xác thực" },
      { key: "createdAt", label: "Ngày đăng ký" },
    ]);
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Xác thực công ty</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Thẩm định Giấy phép kinh doanh (GPKD) và cấp tick xanh xác thực cho nhà tuyển dụng
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            disabled={loading || companies.length === 0}
            className="h-9 gap-1.5 text-xs shadow-xs"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Xuất CSV</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchCompanies()}
            disabled={loading}
            className="h-9 gap-1.5 text-xs shadow-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Làm mới</span>
          </Button>
        </div>
      </div>

      {/* Success Toast */}
      {actionSuccess && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-[#F0F9F3] border border-[#B7E1C4] text-[#166534] dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300 text-xs font-medium">
          <CheckCircle2 className="h-4 w-4 text-[#1E7B44] dark:text-emerald-400 shrink-0" />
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
          <Button variant="outline" size="sm" onClick={() => fetchCompanies()} className="h-7 text-xs">
            Thử lại
          </Button>
        </div>
      )}

      {/* Filter and Search */}
      <Card className="shadow-xs border-border/80">
        <CardContent className="p-3.5 sm:p-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Tìm kiếm theo tên công ty, mã số thuế, email, tỉnh thành..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 h-9 text-xs"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground font-medium shrink-0">Trạng thái:</span>
              <div className="flex items-center gap-1 bg-card p-1 rounded-lg border border-border text-xs">
                {[
                  { key: "ALL", label: `Tất cả (${statusStats.ALL || 0})` },
                  { key: "PENDING", label: `Chờ xác thực (${statusStats.PENDING || 0})` },
                  { key: "APPROVED", label: `Đã xác thực (${statusStats.APPROVED || 0})` },
                  { key: "REJECTED", label: `Từ chối (${statusStats.REJECTED || 0})` },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setStatusFilter(item.key);
                      setPagination((p) => ({ ...p, page: 1 }));
                    }}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      statusFilter === item.key
                        ? "bg-primary text-primary-foreground font-semibold"
                        : "text-foreground/80 hover:bg-muted/50 hover:text-foreground"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Companies Table */}
      <Card className="shadow-xs border-border/80 overflow-hidden">
        <CardHeader className="p-4 border-b border-border/60 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-semibold">
              Danh sách hồ sơ ({pagination.total})
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              Hiển thị trang {pagination.page} / {pagination.totalPages}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table data-testid="admin-company-table">
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="text-xs font-semibold">Doanh nghiệp</TableHead>
                <TableHead className="text-xs font-semibold">Mã số thuế</TableHead>
                <TableHead className="text-xs font-semibold">Quy mô & Địa điểm</TableHead>
                <TableHead className="text-xs font-semibold">Trạng thái</TableHead>
                <TableHead className="text-xs font-semibold">Giấy phép KD</TableHead>
                <TableHead className="text-xs font-semibold text-center w-[196px]">Quyết định</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-40 text-center">
                    <div className="flex flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
                      <RefreshCw className="h-5 w-5 animate-spin text-primary" />
                      <span>Đang tải danh sách doanh nghiệp...</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : companies.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-xs text-muted-foreground">
                    Không có doanh nghiệp nào trong danh sách.
                  </TableCell>
                </TableRow>
              ) : (
                companies.map((c) => {
                  const compId = c.companyId || c.id;
                  const isApproved = c.verificationStatus === "APPROVED";
                  const isPending = c.verificationStatus === "PENDING";
                  const isRejected = c.verificationStatus === "REJECTED";

                  return (
                    <TableRow key={compId} className="hover:bg-muted/30">
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          {c.logo ? (
                            <img
                              src={c.logo}
                              alt={c.companyName || c.name}
                              className="h-9 w-9 rounded-lg object-cover border border-border shrink-0"
                            />
                          ) : (
                            <div className="h-9 w-9 rounded-lg bg-muted flex items-center justify-center text-muted-foreground border border-border shrink-0">
                              <Building2 className="h-4 w-4" />
                            </div>
                          )}
                          <div>
                            <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                              <span>{c.companyName || c.name}</span>
                              {isApproved && (
                                <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0" title="Đã có tick xanh xác thực" />
                              )}
                            </div>
                            <div className="text-[12px] text-muted-foreground">
                              {c.industry || "Chưa cập nhật ngành nghề"}
                            </div>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="text-xs font-medium tabular-nums">
                        {c.taxCode || "---"}
                      </TableCell>

                      <TableCell className="text-xs text-muted-foreground">
                        <div>{c.companySize || c.size || "1 - 50 nhân viên"}</div>
                        <div className="text-[12px] text-muted-foreground">{c.province || c.location || "Toàn quốc"}</div>
                      </TableCell>

                      <TableCell>
                        {isPending && (
                          <Badge variant="warning" className="text-[12px] gap-1.5">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#9A5506] dark:bg-amber-400" />
                            Chờ xác thực
                          </Badge>
                        )}
                        {isApproved && (
                          <Badge variant="success" className="text-[12px] gap-1">
                            <CheckCircle2 className="h-3 w-3" />
                            Đã xác minh
                          </Badge>
                        )}
                        {isRejected && (
                          <Badge variant="destructive" className="text-[12px] gap-1">
                            <XCircle className="h-3 w-3" />
                            Từ chối
                          </Badge>
                        )}
                      </TableCell>

                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={licenseLoading}
                          onClick={() => handleViewLicense(c)}
                          className="h-8 text-xs text-primary hover:text-primary hover:bg-primary/10 gap-1.5 font-medium"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          <span>Xem GPKD</span>
                          <ExternalLink className="h-3 w-3" />
                        </Button>
                      </TableCell>

                      <TableCell className="text-center whitespace-nowrap">
                        <div className="inline-flex items-center justify-center gap-1.5">
                          {isPending && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedCompany(c);
                                  setActionType("APPROVE");
                                  setAdminNote("");
                                }}
                                className="h-7 px-2.5 text-xs border-[#B7E1C4] bg-white text-[#1E7B44] hover:bg-[#F0F9F3] dark:bg-transparent dark:border-emerald-700 dark:text-emerald-400 dark:hover:bg-emerald-950/50 gap-1"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>Xác thực</span>
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setSelectedCompany(c);
                                  setActionType("REJECT");
                                  setRejectionReason("");
                                }}
                                className="h-7 px-2.5 text-xs text-destructive hover:bg-destructive/10 gap-1"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                <span>Từ chối</span>
                              </Button>
                            </>
                          )}
                          {isApproved && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedCompany(c);
                                setActionType("REJECT");
                                setRejectionReason("");
                              }}
                              className="h-7 px-2.5 text-xs text-foreground/80 hover:text-destructive"
                            >
                              Thu hồi xác minh
                            </Button>
                          )}
                          {isRejected && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedCompany(c);
                                setActionType("APPROVE");
                              }}
                              className="h-7 px-2.5 text-xs text-foreground/80 hover:text-[#1E7B44] dark:hover:text-emerald-400"
                            >
                              Xem xét lại
                            </Button>
                          )}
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
            Trang {pagination.page} / {pagination.totalPages} ({pagination.total} doanh nghiệp)
          </TablePagination>
        </CardContent>
      </Card>

      {/* Modal Duyệt / Từ chối */}
      {selectedCompany && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#152329]/50">
          <Card className="w-full max-w-md shadow-lg border-border">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                {actionType === "APPROVE" ? (
                  <div className="p-2 rounded-lg bg-[#F0F9F3] border border-[#B7E1C4] text-[#1E7B44] dark:bg-emerald-500/10 dark:border-emerald-800 dark:text-emerald-400">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                ) : (
                  <div className="p-2 rounded-lg bg-destructive/10 text-destructive">
                    <XCircle className="h-5 w-5" />
                  </div>
                )}
                <div>
                  <CardTitle className="text-sm font-semibold">
                    {actionType === "APPROVE" ? "Phê duyệt xác thực công ty" : "Từ chối hồ sơ xác thực"}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Công ty: <span className="font-semibold text-foreground">{selectedCompany.companyName || selectedCompany.name}</span>
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <form onSubmit={handleConfirmVerification}>
              <CardContent className="space-y-3 pt-0">
                {actionType === "APPROVE" ? (
                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Khi được xác thực, công ty sẽ nhận được{" "}
                      <strong className="text-foreground">Tick xanh xác thực</strong> uy tín và được phép đăng tin tuyển dụng không giới hạn.
                    </p>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold block">Ghi chú nội bộ Admin (tùy chọn):</label>
                      <Input
                        placeholder="VD: Đã đối chiếu MST trên cổng Thuế quốc gia..."
                        value={adminNote}
                        onChange={(e) => setAdminNote(e.target.value)}
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold block">
                        Lý do từ chối hồ sơ <span className="text-destructive">*</span>
                      </label>
                      <textarea
                        required
                        placeholder="VD: Bản scan GPKD bị mờ, Mã số thuế không trùng khớp với tên doanh nghiệp..."
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        className="w-full min-h-[80px] p-2.5 text-[13px] rounded-md bg-card border border-border focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold block">Ghi chú nội bộ Admin (tùy chọn):</label>
                      <Input
                        placeholder="Ghi chú dành riêng cho ban quản trị..."
                        value={adminNote}
                        onChange={(e) => setAdminNote(e.target.value)}
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>
                )}
              </CardContent>
              <div className="p-4 bg-muted/30 border-t border-border flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={submitting}
                  onClick={() => {
                    setSelectedCompany(null);
                    setActionType(null);
                  }}
                  className="h-8 text-xs"
                >
                  Hủy
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={submitting}
                  variant={actionType === "APPROVE" ? "default" : "destructive"}
                  className="h-8 text-xs font-semibold gap-1.5"
                >
                  {submitting && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                  <span>{actionType === "APPROVE" ? "Xác nhận cấp Tick Xanh" : "Xác nhận từ chối"}</span>
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}

export default CompanyApprovalPage;
