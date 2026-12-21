import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Building2,
  Search,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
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

  // Fetch Companies from Real Backend
  const fetchCompanies = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
      };
      if (statusFilter !== "ALL") {
        params.verificationStatus = statusFilter;
      } else {
        params.verificationStatus = "ALL";
      }
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

      const res = await apiClient.get("/companies", { params });
      const data = res.data?.data;

      if (data) {
        setCompanies(data.companies || data.data || []);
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
      console.error("Lỗi khi tải danh sách doanh nghiệp:", err);
      setError(
        err.response?.data?.message ||
        "Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối và thử lại."
      );
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, statusFilter, debouncedSearch]);

  useEffect(() => {
    fetchCompanies();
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
      setCompanies((prev) =>
        prev.map((c) =>
          (c.companyId || c.id) === (selectedCompany.companyId || selectedCompany.id)
            ? { ...c, verificationStatus: targetStatus }
            : c
        )
      );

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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight uppercase">Xác thực công ty</h1>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            disabled={loading || companies.length === 0}
            className="h-9 gap-1.5 text-xs shadow-sm"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Xuất CSV</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchCompanies}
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
          <Button variant="outline" size="sm" onClick={fetchCompanies} className="h-7 text-xs">
            Thử lại
          </Button>
        </div>
      )}

      <Card className="shadow-sm border-border/80 overflow-hidden">
        <CardHeader className="px-6 py-4 border-b border-border/60 space-y-0">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="flex items-baseline gap-2">
              <CardTitle className="text-base font-bold text-foreground">
                Danh sách doanh nghiệp
              </CardTitle>
              <span className="text-[13px] font-medium text-muted-foreground tabular-nums">
                ({pagination.total})
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Tìm theo tên, MST, tỉnh thành..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 h-9 text-xs"
                />
              </div>

              <select
                aria-label="Lọc theo trạng thái xác thực"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPagination((p) => ({ ...p, page: 1 }));
                }}
                className="h-9 rounded-md border border-input bg-card px-3 text-xs text-foreground shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
              >
                <option value="ALL">Trạng thái: Tất cả</option>
                <option value="PENDING">Trạng thái: Chờ xác thực</option>
                <option value="APPROVED">Trạng thái: Đã xác thực</option>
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
                  Doanh nghiệp
                </TableHead>
                <TableHead className="px-4 text-[13px] font-semibold text-muted-foreground">
                  Mã số thuế
                </TableHead>
                <TableHead className="px-4 text-[13px] font-semibold text-muted-foreground">
                  Quy mô & Địa điểm
                </TableHead>
                <TableHead className="px-4 text-[13px] font-semibold text-muted-foreground">
                  Trạng thái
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
                    Đang tải danh sách doanh nghiệp...
                  </TableCell>
                </TableRow>
              ) : companies.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center text-xs text-muted-foreground">
                    Không có doanh nghiệp nào phù hợp.
                  </TableCell>
                </TableRow>
              ) : (
                companies.map((c) => {
                  const compId = c.companyId || c.id;
                  const isApproved = c.verificationStatus === "APPROVED";
                  const isPending = c.verificationStatus === "PENDING";
                  const isRejected = c.verificationStatus === "REJECTED";

                  return (
                    <TableRow key={compId} className="hover:bg-muted/20">
                      <TableCell className="px-6 py-3.5">
                        <div className="flex items-center gap-3">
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
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-foreground truncate">
                              {c.companyName || c.name}
                            </div>
                            <div className="text-[13px] text-muted-foreground truncate">
                              {c.industry || "Chưa cập nhật ngành nghề"}
                            </div>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="px-4 py-3.5 text-xs font-medium tabular-nums whitespace-nowrap">
                        {c.taxCode || "---"}
                      </TableCell>

                      <TableCell className="px-4 py-3.5">
                        <div className="text-xs text-foreground">
                          {c.companySize || c.size || "1 - 50 nhân viên"}
                        </div>
                        <div className="text-[13px] text-muted-foreground">
                          {c.province || c.location || "Toàn quốc"}
                        </div>
                      </TableCell>

                      <TableCell className="px-4 py-3.5 whitespace-nowrap">
                        {isPending && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9A5506] dark:text-amber-400">
                            <span className="h-2 w-2 rounded-full bg-amber-500" />
                            Chờ xác thực
                          </span>
                        )}
                        {isApproved && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E7B44] dark:text-emerald-400">
                            <span className="h-2 w-2 rounded-full bg-[#1E7B44] dark:bg-emerald-400" />
                            Đã xác thực
                          </span>
                        )}
                        {isRejected && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-destructive">
                            <span className="h-2 w-2 rounded-full bg-destructive" />
                            Từ chối
                          </span>
                        )}
                      </TableCell>

                      <TableCell className="px-6 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-4">
                          <button
                            type="button"
                            disabled={licenseLoading}
                            onClick={() => handleViewLicense(c)}
                            className="text-xs font-semibold text-primary hover:underline disabled:opacity-50"
                          >
                            Xem GPKD
                          </button>
                          {isPending && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedCompany(c);
                                  setActionType("APPROVE");
                                  setAdminNote("");
                                }}
                                className="text-xs font-semibold text-[#1E7B44] dark:text-emerald-400 hover:underline"
                              >
                                Xác thực
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedCompany(c);
                                  setActionType("REJECT");
                                  setRejectionReason("");
                                }}
                                className="text-xs font-semibold text-destructive hover:underline"
                              >
                                Từ chối
                              </button>
                            </>
                          )}
                          {isApproved && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedCompany(c);
                                setActionType("REJECT");
                                setRejectionReason("");
                              }}
                              className="text-xs font-semibold text-destructive hover:underline"
                            >
                              Thu hồi
                            </button>
                          )}
                          {isRejected && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedCompany(c);
                                setActionType("APPROVE");
                                setAdminNote("");
                              }}
                              className="text-xs font-semibold text-[#1E7B44] dark:text-emerald-400 hover:underline"
                            >
                              Duyệt lại
                            </button>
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

      {selectedCompany && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#152329]/50"
          onClick={() => {
            if (!submitting) {
              setSelectedCompany(null);
              setActionType(null);
            }
          }}
        >
          <Card
            className="w-full max-w-md shadow-lg border-border overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <CardHeader className="px-6 py-4 border-b border-border/60 flex flex-row items-start justify-between gap-3 space-y-0">
              <div className="min-w-0">
                <CardTitle className="text-base font-bold text-foreground">
                  {actionType === "APPROVE" ? "Xác thực doanh nghiệp" : "Từ chối hồ sơ xác thực"}
                </CardTitle>
                <p className="text-[13px] text-muted-foreground truncate mt-0.5">
                  {selectedCompany.companyName || selectedCompany.name}
                </p>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setSelectedCompany(null);
                  setActionType(null);
                }}
                aria-label="Đóng"
                className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </CardHeader>
            <form onSubmit={handleConfirmVerification}>
              <CardContent className="px-6 py-4 space-y-3">
                {actionType === "APPROVE" ? (
                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Doanh nghiệp sẽ được cấp trạng thái xác thực và hiển thị trên hệ thống.
                    </p>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground block">
                        Ghi chú nội bộ (tùy chọn)
                      </label>
                      <Input
                        placeholder="VD: Đã đối chiếu MST hợp lệ..."
                        value={adminNote}
                        onChange={(e) => setAdminNote(e.target.value)}
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground block">
                        Lý do từ chối <span className="text-destructive">*</span>
                      </label>
                      <textarea
                        required
                        placeholder="VD: Bản scan GPKD bị mờ, MST không trùng khớp..."
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        className="w-full min-h-[80px] p-2.5 text-xs rounded-md bg-card border border-border focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground block">
                        Ghi chú nội bộ (tùy chọn)
                      </label>
                      <Input
                        placeholder="Ghi chú dành cho quản trị viên..."
                        value={adminNote}
                        onChange={(e) => setAdminNote(e.target.value)}
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>
                )}
              </CardContent>
              <div className="px-6 py-3.5 border-t border-border/60 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={submitting}
                  onClick={() => {
                    setSelectedCompany(null);
                    setActionType(null);
                  }}
                  className="h-9 text-xs"
                >
                  Hủy
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={submitting}
                  variant={actionType === "APPROVE" ? "default" : "destructive"}
                  className="h-9 text-xs font-semibold gap-1.5"
                >
                  {submitting && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                  <span>{actionType === "APPROVE" ? "Xác nhận duyệt" : "Xác nhận từ chối"}</span>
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
