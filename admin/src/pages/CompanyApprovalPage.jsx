import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Building2,
  Search,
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
import { ModalBackdrop } from "@/components/ui/modal-backdrop";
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

const COMPANY_SIZE_LABELS = {
  SIZE_1_50: "1 - 50 nhân viên",
  SIZE_51_200: "51 - 200 nhân viên",
  SIZE_201_500: "201 - 500 nhân viên",
  SIZE_501_1000: "501 - 1.000 nhân viên",
  SIZE_1001_5000: "1.001 - 5.000 nhân viên",
};

const STATUS_META = {
  PENDING: {
    label: "Chờ xác thực",
    textClass: "text-[#9A5506] dark:text-amber-400",
    dotClass: "bg-amber-500",
  },
  APPROVED: {
    label: "Đã xác thực",
    textClass: "text-[#1E7B44] dark:text-emerald-400",
    dotClass: "bg-[#1E7B44] dark:bg-emerald-400",
  },
  REJECTED: {
    label: "Từ chối",
    textClass: "text-destructive",
    dotClass: "bg-destructive",
  },
  ADDITIONAL_INFO_REQUIRED: {
    label: "Cần bổ sung",
    textClass: "text-[#9A5506] dark:text-amber-400",
    dotClass: "bg-amber-500",
  },
};

const PROVINCE_OPTIONS = [
  "Hà Nội",
  "TP. Hồ Chí Minh",
  "Đà Nẵng",
  "Bình Dương",
  "Cần Thơ",
  "Hải Phòng",
  "Đồng Nai",
  "Bắc Ninh",
];

const SORT_OPTIONS = [
  { value: "createdAt:desc", label: "Sắp xếp: Mới nhất", sortBy: "createdAt", order: "desc" },
  { value: "createdAt:asc", label: "Sắp xếp: Cũ nhất", sortBy: "createdAt", order: "asc" },
  { value: "companyName:asc", label: "Sắp xếp: Tên A - Z", sortBy: "companyName", order: "asc" },
  { value: "companyName:desc", label: "Sắp xếp: Tên Z - A", sortBy: "companyName", order: "desc" },
];

const SELECT_CLASS =
  "h-9 w-full rounded-none border border-input bg-card px-3 text-xs text-foreground shadow-sm focus:outline-none focus:ring-1 focus:ring-ring";

const formatCompanySize = (size) => {
  if (!size) return "---";
  return COMPANY_SIZE_LABELS[size] || size;
};

const getStatusMeta = (status) =>
  STATUS_META[status] || {
    label: status || "Không xác định",
    textClass: "text-muted-foreground",
    dotClass: "bg-muted-foreground/60",
  };

const formatDateTimeSafe = (dateString) => {
  if (!dateString) return "---";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "---";
  return formatDate(dateString);
};

export function CompanyApprovalPage() {
  const [searchParams] = useSearchParams();
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { decrementPendingCompanies } = useNotificationStore();
  const toast = useToastStore();

  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") || "ALL");
  const [sizeFilter, setSizeFilter] = useState("ALL");
  const [provinceFilter, setProvinceFilter] = useState("ALL");
  const [sortOption, setSortOption] = useState("createdAt:desc");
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

  const [detailCompany, setDetailCompany] = useState(null);
  const [detailJobsLoading, setDetailJobsLoading] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [actionType, setActionType] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [adminNote, setAdminNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [licenseLoadingId, setLicenseLoadingId] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPagination((p) => ({ ...p, page: 1 }));
    }, 350);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const handleFilterChange = (setter) => (e) => {
    setter(e.target.value);
    setPagination((p) => ({ ...p, page: 1 }));
  };

  const hasActiveFilters =
    searchTerm.trim() !== "" ||
    statusFilter !== "ALL" ||
    sizeFilter !== "ALL" ||
    provinceFilter !== "ALL" ||
    sortOption !== "createdAt:desc";

  const handleResetFilters = () => {
    setSearchTerm("");
    setDebouncedSearch("");
    setStatusFilter("ALL");
    setSizeFilter("ALL");
    setProvinceFilter("ALL");
    setSortOption("createdAt:desc");
    setPagination((p) => ({ ...p, page: 1 }));
  };

  const fetchCompanies = useCallback(async (signal) => {
    setLoading(true);
    setError(null);
    try {
      const selectedSort = SORT_OPTIONS.find((item) => item.value === sortOption) || SORT_OPTIONS[0];
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        verificationStatus: statusFilter || "ALL",
        sortBy: selectedSort.sortBy,
        order: selectedSort.order,
      };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (sizeFilter !== "ALL") params.companySize = sizeFilter;
      if (provinceFilter !== "ALL") params.province = provinceFilter;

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
            totalPages: Math.max(1, data.pagination.totalPages || 1),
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
  }, [pagination.page, pagination.limit, statusFilter, sizeFilter, provinceFilter, sortOption, debouncedSearch]);

  useEffect(() => {
    const abortController = new AbortController();
    fetchCompanies(abortController.signal);
    return () => abortController.abort();
  }, [fetchCompanies]);

  const handleViewLicense = async (company) => {
    const compId = company.companyId || company.id;
    setLicenseLoadingId(compId);
    try {
      const res = await apiClient.get(`/companies/${compId}/license-url`);
      const presignedUrl = res.data?.data?.presignedUrl;
      if (presignedUrl) {
        window.open(presignedUrl, "_blank", "noopener,noreferrer");
      } else {
        toast.error("Doanh nghiệp này chưa tải lên tài liệu GPKD.");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Không thể tải đường dẫn xem tài liệu.");
    } finally {
      setLicenseLoadingId(null);
    }
  };

  const handleConfirmVerification = async (e) => {
    e.preventDefault();
    if (!selectedCompany || !actionType) return;

    if (actionType === "REJECT" && !rejectionReason.trim()) {
      toast.error("Vui lòng nêu rõ lý do từ chối hồ sơ.");
      return;
    }

    setSubmitting(true);
    try {
      const compId = selectedCompany.companyId || selectedCompany.id;
      const targetStatus = actionType === "APPROVE" ? "APPROVED" : "REJECTED";
      const payload = {
        status: targetStatus,
        rejectionReason: actionType === "REJECT" ? rejectionReason.trim() : undefined,
        adminNote: adminNote.trim() || undefined,
      };

      const res = await apiClient.patch(`/companies/${compId}/verification`, payload);

      if (selectedCompany.verificationStatus === "PENDING") {
        decrementPendingCompanies();
      }

      toast.success(
        res.data?.message ||
          (targetStatus === "APPROVED"
            ? "Đã xác thực công ty thành công!"
            : "Đã từ chối cấp xác thực!")
      );

      const prevStatus = selectedCompany.verificationStatus;
      if (prevStatus && prevStatus !== targetStatus) {
        setStatusStats((prev) => ({
          ...prev,
          [prevStatus]: Math.max(0, (prev[prevStatus] || 0) - 1),
          [targetStatus]: (prev[targetStatus] || 0) + 1,
        }));
      }

      const updatedVerification = {
        status: targetStatus,
        rejectionReason: actionType === "REJECT" ? rejectionReason.trim() : null,
        adminNote: adminNote.trim() || null,
        verifiedAt: new Date().toISOString(),
      };

      if (detailCompany && (detailCompany.companyId || detailCompany.id) === compId) {
        setDetailCompany((prev) =>
          prev
            ? {
                ...prev,
                verificationStatus: targetStatus,
                latestVerification: updatedVerification,
              }
            : prev
        );
      }

      setSelectedCompany(null);
      setActionType(null);
      setRejectionReason("");
      setAdminNote("");

      if (statusFilter !== "ALL" && statusFilter !== targetStatus) {
        await fetchCompanies();
      } else {
        setCompanies((prev) =>
          prev.map((c) =>
            (c.companyId || c.id) === compId
              ? {
                  ...c,
                  verificationStatus: targetStatus,
                  latestVerification: updatedVerification,
                }
              : c
          )
        );
      }

    } catch (err) {
      toast.error(err.response?.data?.message || err.message || "Thao tác xác thực công ty thất bại.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCSV = () => {
    if (!companies || companies.length === 0) {
      toast.error("Không có dữ liệu công ty để xuất.");
      return;
    }
    const exportData = companies.map((c) => ({
      companyName: c.companyName || c.name || "---",
      taxCode: c.taxCode || "---",
      email: c.email || "---",
      phone: c.phone || "---",
      industry: c.industry || "---",
      companySize: formatCompanySize(c.companySize || c.size),
      province: c.province || c.location || "---",
      verificationStatus: getStatusMeta(c.verificationStatus).label,
      createdAt: formatDateTimeSafe(c.createdAt),
    }));

    exportToCSV(exportData, `danh-sach-cong-ty-${new Date().toISOString().slice(0, 10)}`, [
      { key: "companyName", label: "Tên công ty" },
      { key: "taxCode", label: "Mã số thuế" },
      { key: "email", label: "Email" },
      { key: "phone", label: "Số điện thoại" },
      { key: "industry", label: "Lĩnh vực" },
      { key: "companySize", label: "Quy mô" },
      { key: "province", label: "Địa điểm" },
      { key: "verificationStatus", label: "Trạng thái xác thực" },
      { key: "createdAt", label: "Ngày đăng ký" },
    ]);
  };

  const handleOpenDetail = async (company) => {
    const compId = company.companyId || company.id;
    setDetailCompany(company);
    if (!compId) return;

    setDetailJobsLoading(true);
    try {
      const res = await apiClient.get("/jobs", {
        params: { companyId: compId, status: "PUBLISHED", limit: 1 },
      });
      const liveCount = res.data?.data?.pagination?.total;
      if (typeof liveCount === "number") {
        setDetailCompany((prev) =>
          prev && (prev.companyId || prev.id) === compId
            ? { ...prev, activeJobsCount: liveCount }
            : prev
        );
      }
    } catch {
      return;
    } finally {
      setDetailJobsLoading(false);
    }
  };

  const openActionModal = (company, type) => {
    setSelectedCompany(company);
    setActionType(type);
    setRejectionReason("");
    setAdminNote("");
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
            onClick={() => fetchCompanies()}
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
          <Button variant="outline" size="sm" onClick={() => fetchCompanies()} className="h-7 text-xs">
            Thử lại
          </Button>
        </div>
      )}

      <Card className="shadow-sm border-border/80 overflow-hidden">
        <CardHeader className="px-6 py-4 border-b border-border/60 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="flex items-baseline gap-2.5">
              <CardTitle className="text-base font-bold text-foreground">
                Danh sách doanh nghiệp
              </CardTitle>
              <span className="text-[13px] font-medium text-muted-foreground tabular-nums">
                ({pagination.total})
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-[13px] font-normal text-primary hover:underline"
                >
                  Xóa bộ lọc
                </button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <div className="relative w-full sm:w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Tìm theo tên, MST, email, tỉnh thành..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      setDebouncedSearch(searchTerm);
                      setPagination((p) => ({ ...p, page: 1 }));
                    }
                  }}
                  className="pl-9 pr-8 h-9 rounded-none text-xs"
                />
                {searchTerm && (
                  <button
                    type="button"
                    aria-label="Xóa từ khóa tìm kiếm"
                    onClick={() => {
                      setSearchTerm("");
                      setDebouncedSearch("");
                      setPagination((p) => ({ ...p, page: 1 }));
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <select
                aria-label="Sắp xếp doanh nghiệp"
                value={sortOption}
                onChange={handleFilterChange(setSortOption)}
                className="h-9 rounded-none border border-input bg-card px-3 text-xs text-foreground shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select
              aria-label="Lọc theo trạng thái xác thực"
              value={statusFilter}
              onChange={handleFilterChange(setStatusFilter)}
              className={SELECT_CLASS}
            >
              <option value="ALL">Trạng thái: Tất cả ({statusStats.ALL || 0})</option>
              <option value="PENDING">Trạng thái: Chờ xác thực ({statusStats.PENDING || 0})</option>
              <option value="APPROVED">Trạng thái: Đã xác thực ({statusStats.APPROVED || 0})</option>
              <option value="REJECTED">Trạng thái: Từ chối ({statusStats.REJECTED || 0})</option>
              <option value="ADDITIONAL_INFO_REQUIRED">
                Trạng thái: Cần bổ sung ({statusStats.ADDITIONAL_INFO_REQUIRED || 0})
              </option>
            </select>

            <select
              aria-label="Lọc theo quy mô công ty"
              value={sizeFilter}
              onChange={handleFilterChange(setSizeFilter)}
              className={SELECT_CLASS}
            >
              <option value="ALL">Quy mô: Tất cả</option>
              {Object.entries(COMPANY_SIZE_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  Quy mô: {label}
                </option>
              ))}
            </select>

            <select
              aria-label="Lọc theo tỉnh thành"
              value={provinceFilter}
              onChange={handleFilterChange(setProvinceFilter)}
              className={SELECT_CLASS}
            >
              <option value="ALL">Địa điểm: Tất cả</option>
              {PROVINCE_OPTIONS.map((prov) => (
                <option key={prov} value={prov}>
                  Địa điểm: {prov}
                </option>
              ))}
            </select>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <Table data-testid="admin-company-table">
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
                  const statusMeta = getStatusMeta(c.verificationStatus);
                  const isApproved = c.verificationStatus === "APPROVED";
                  const isPendingLike =
                    c.verificationStatus === "PENDING" ||
                    c.verificationStatus === "ADDITIONAL_INFO_REQUIRED";
                  const isRejected = c.verificationStatus === "REJECTED";
                  const hasLicense = c.hasLicenseDocument !== false;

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
                            <div className="text-xs font-semibold text-foreground truncate max-w-xs">
                              {c.companyName || c.name}
                            </div>
                            <div className="text-[13px] text-muted-foreground truncate max-w-xs">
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
                          {formatCompanySize(c.companySize || c.size)}
                        </div>
                        <div className="text-[13px] text-muted-foreground">
                          {c.province || c.location || "---"}
                        </div>
                      </TableCell>

                      <TableCell className="px-4 py-3.5 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${statusMeta.textClass}`}>
                          <span className={`h-2 w-2 rounded-full ${statusMeta.dotClass}`} />
                          {statusMeta.label}
                        </span>
                      </TableCell>

                      <TableCell className="px-6 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-4">
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(c)}
                            className="text-xs font-normal text-primary hover:underline"
                          >
                            Chi tiết
                          </button>

                          {hasLicense ? (
                            <button
                              type="button"
                              disabled={licenseLoadingId === compId}
                              onClick={() => handleViewLicense(c)}
                              className="text-xs font-normal text-primary hover:underline disabled:opacity-50"
                            >
                              {licenseLoadingId === compId ? "Đang mở..." : "Xem GPKD"}
                            </button>
                          ) : (
                            <span className="text-xs text-muted-foreground">Chưa có GPKD</span>
                          )}

                          {isPendingLike && (
                            <>
                              <button
                                type="button"
                                onClick={() => openActionModal(c, "APPROVE")}
                                className="text-xs font-normal text-[#1E7B44] dark:text-emerald-400 hover:underline"
                              >
                                Xác thực
                              </button>
                              <button
                                type="button"
                                onClick={() => openActionModal(c, "REJECT")}
                                className="text-xs font-normal text-destructive hover:underline"
                              >
                                Từ chối
                              </button>
                            </>
                          )}
                          {isApproved && (
                            <button
                              type="button"
                              onClick={() => openActionModal(c, "REJECT")}
                              className="text-xs font-normal text-destructive hover:underline"
                            >
                              Thu hồi
                            </button>
                          )}
                          {isRejected && (
                            <button
                              type="button"
                              onClick={() => openActionModal(c, "APPROVE")}
                              className="text-xs font-normal text-[#1E7B44] dark:text-emerald-400 hover:underline"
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

      {detailCompany && (
        <ModalBackdrop onClose={() => setDetailCompany(null)}>
          <Card
            className="w-full max-w-xl max-h-[88vh] flex flex-col shadow-lg border-border overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <CardHeader className="px-6 py-4 border-b border-border/60 flex flex-row items-start justify-between gap-4 space-y-0 shrink-0">
              <div className="min-w-0">
                <CardTitle className="text-base font-bold text-foreground">
                  {detailCompany.companyName || detailCompany.name}
                </CardTitle>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted-foreground">
                  <span>{detailCompany.industry || "Chưa cập nhật ngành nghề"}</span>
                  <span className={`inline-flex items-center gap-1.5 font-medium ${getStatusMeta(detailCompany.verificationStatus).textClass}`}>
                    <span className={`h-2 w-2 rounded-full ${getStatusMeta(detailCompany.verificationStatus).dotClass}`} />
                    {getStatusMeta(detailCompany.verificationStatus).label}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailCompany(null)}
                aria-label="Đóng"
                className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </CardHeader>

            <CardContent className="px-6 py-5 overflow-y-auto space-y-5 text-xs">
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                <div>
                  <dt className="text-[13px] text-muted-foreground">Mã số thuế</dt>
                  <dd className="mt-1 font-medium text-foreground tabular-nums">
                    {detailCompany.taxCode || "---"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[13px] text-muted-foreground">Quy mô</dt>
                  <dd className="mt-1 font-medium text-foreground">
                    {formatCompanySize(detailCompany.companySize || detailCompany.size)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[13px] text-muted-foreground">Email liên hệ</dt>
                  <dd className="mt-1 font-medium text-foreground break-all">
                    {detailCompany.email || "---"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[13px] text-muted-foreground">Số điện thoại</dt>
                  <dd className="mt-1 font-medium text-foreground tabular-nums">
                    {detailCompany.phone || "---"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[13px] text-muted-foreground">Tỉnh / Thành phố</dt>
                  <dd className="mt-1 font-medium text-foreground">
                    {detailCompany.province || detailCompany.location || "---"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[13px] text-muted-foreground">Website</dt>
                  <dd className="mt-1 font-medium text-foreground break-all">
                    {detailCompany.website ? (
                      <a
                        href={detailCompany.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline"
                      >
                        {detailCompany.website}
                      </a>
                    ) : (
                      "---"
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-[13px] text-muted-foreground">Tin đang tuyển</dt>
                  <dd className="mt-1 font-medium text-foreground tabular-nums">
                    {detailJobsLoading ? "..." : detailCompany.activeJobsCount ?? 0}
                  </dd>
                </div>
                <div>
                  <dt className="text-[13px] text-muted-foreground">Ngày đăng ký</dt>
                  <dd className="mt-1 font-medium text-foreground tabular-nums">
                    {formatDateTimeSafe(detailCompany.createdAt)}
                  </dd>
                </div>
                {detailCompany.address && (
                  <div className="sm:col-span-2">
                    <dt className="text-[13px] text-muted-foreground">Địa chỉ trụ sở</dt>
                    <dd className="mt-1 font-medium text-foreground">
                      {detailCompany.address}
                    </dd>
                  </div>
                )}
                <div className="sm:col-span-2">
                  <dt className="text-[13px] text-muted-foreground">Giấy phép kinh doanh</dt>
                  <dd className="mt-1 font-medium text-foreground">
                    {detailCompany.hasLicenseDocument !== false ? (
                      <button
                        type="button"
                        disabled={licenseLoadingId === (detailCompany.companyId || detailCompany.id)}
                        onClick={() => handleViewLicense(detailCompany)}
                        className="text-primary font-normal hover:underline disabled:opacity-50"
                      >
                        {detailCompany.licenseFileName || "Xem tài liệu GPKD"}
                      </button>
                    ) : (
                      <span className="text-muted-foreground">Chưa tải lên</span>
                    )}
                  </dd>
                </div>
              </dl>

              {detailCompany.latestVerification?.rejectionReason && (
                <div className="pt-4 border-t border-border/60 space-y-1">
                  <h3 className="text-[13px] font-semibold text-destructive">
                    Lý do từ chối gần nhất
                  </h3>
                  <p className="text-foreground/90 whitespace-pre-line">
                    {detailCompany.latestVerification.rejectionReason}
                  </p>
                </div>
              )}

              {detailCompany.latestVerification?.adminNote && (
                <div className="pt-4 border-t border-border/60 space-y-1">
                  <h3 className="text-[13px] font-semibold text-muted-foreground">
                    Ghi chú quản trị viên
                  </h3>
                  <p className="text-foreground/90 whitespace-pre-line">
                    {detailCompany.latestVerification.adminNote}
                  </p>
                </div>
              )}

              {detailCompany.description && (
                <div className="pt-4 border-t border-border/60 space-y-1.5">
                  <h3 className="text-[13px] font-semibold text-muted-foreground">
                    Giới thiệu doanh nghiệp
                  </h3>
                  <p className="text-foreground/90 whitespace-pre-line leading-relaxed">
                    {detailCompany.description}
                  </p>
                </div>
              )}
            </CardContent>

            <div className="px-6 py-3.5 border-t border-border/60 flex items-center justify-end gap-2 shrink-0">
              {detailCompany.verificationStatus !== "APPROVED" && (
                <Button
                  size="sm"
                  onClick={() => {
                    const target = detailCompany;
                    setDetailCompany(null);
                    openActionModal(target, "APPROVE");
                  }}
                  className="h-9 text-xs bg-[#1E7B44] hover:bg-[#166534] text-white"
                >
                  Xác thực
                </Button>
              )}
              {detailCompany.verificationStatus !== "REJECTED" && (
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => {
                    const target = detailCompany;
                    setDetailCompany(null);
                    openActionModal(target, "REJECT");
                  }}
                  className="h-9 text-xs"
                >
                  {detailCompany.verificationStatus === "APPROVED" ? "Thu hồi" : "Từ chối"}
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                onClick={() => setDetailCompany(null)}
                className="h-9 text-xs"
              >
                Đóng
              </Button>
            </div>
          </Card>
        </ModalBackdrop>
      )}

      {selectedCompany && (
        <ModalBackdrop
          onClose={() => {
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
        </ModalBackdrop>
      )}
    </div>
  );
}

export default CompanyApprovalPage;
