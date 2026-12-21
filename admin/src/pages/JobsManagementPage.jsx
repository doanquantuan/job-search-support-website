import { useState, useEffect, useCallback, useRef } from "react";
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

const STATUS_META = {
  PUBLISHED: {
    label: "Đang mở",
    textClass: "text-[#1E7B44] dark:text-emerald-400",
    dotClass: "bg-[#1E7B44] dark:bg-emerald-400",
  },
  DRAFT: {
    label: "Bản nháp",
    textClass: "text-[#9A5506] dark:text-amber-400",
    dotClass: "bg-amber-500",
  },
  CLOSED: {
    label: "Đã đóng",
    textClass: "text-muted-foreground",
    dotClass: "bg-muted-foreground/60",
  },
  EXPIRED: {
    label: "Hết hạn",
    textClass: "text-muted-foreground",
    dotClass: "bg-muted-foreground/60",
  },
  AUTO_HIDDEN: {
    label: "Tạm ẩn",
    textClass: "text-[#9A5506] dark:text-amber-400",
    dotClass: "bg-amber-500",
  },
  BANNED: {
    label: "Bị cấm",
    textClass: "text-destructive",
    dotClass: "bg-destructive",
  },
};

const JOB_LEVEL_LABELS = {
  INTERN: "Thực tập sinh",
  FRESHER: "Fresher",
  JUNIOR: "Junior",
  MIDDLE: "Middle",
  SENIOR: "Senior",
  LEAD: "Trưởng nhóm (Lead)",
  MANAGER: "Quản lý (Manager)",
};

const WORK_MODE_LABELS = {
  ONSITE: "Tại văn phòng",
  HYBRID: "Linh hoạt (Hybrid)",
  REMOTE: "Từ xa (Remote)",
};

const EMPLOYMENT_TYPE_LABELS = {
  FULL_TIME: "Toàn thời gian",
  PART_TIME: "Bán thời gian",
  CONTRACT: "Hợp đồng",
  INTERNSHIP: "Thực tập",
  FREELANCE: "Freelance",
  TEMPORARY: "Tạm thời",
};

const EDUCATION_LEVEL_LABELS = {
  NO_REQUIREMENT: "Không yêu cầu",
  HIGH_SCHOOL: "THPT",
  COLLEGE: "Cao đẳng",
  UNIVERSITY: "Đại học",
  POSTGRADUATE: "Sau đại học",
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

const SALARY_FILTER_PARAMS = {
  NEGOTIABLE: { salaryType: "NEGOTIABLE" },
  RANGE: { salaryType: "RANGE" },
  UNDER_15: { salaryType: "RANGE", maxSalary: 15_000_000 },
  "15_30": { salaryType: "RANGE", minSalary: 15_000_000, maxSalary: 30_000_000 },
  OVER_30: { salaryType: "RANGE", minSalary: 30_000_000 },
};

const SORT_OPTIONS = [
  { value: "createdAt:desc", label: "Sắp xếp: Mới nhất", sortBy: "createdAt", sortOrder: "desc" },
  { value: "createdAt:asc", label: "Sắp xếp: Cũ nhất", sortBy: "createdAt", sortOrder: "asc" },
  { value: "salaryMax:desc", label: "Sắp xếp: Lương cao nhất", sortBy: "salaryMax", sortOrder: "desc" },
  { value: "deadline:asc", label: "Sắp xếp: Hạn nộp gần nhất", sortBy: "deadline", sortOrder: "asc" },
];

const SELECT_CLASS =
  "h-9 w-full rounded-none border border-input bg-card px-3 text-xs text-foreground shadow-sm focus:outline-none focus:ring-1 focus:ring-ring";

const getClientPortalUrl = () => {
  if (import.meta.env.VITE_CLIENT_URL) return import.meta.env.VITE_CLIENT_URL;
  if (typeof window !== "undefined" && window.location.hostname.startsWith("admin.")) {
    return window.location.origin.replace("://admin.", "://");
  }
  return "http://localhost:3000";
};

const formatMillion = (amount) => {
  const millions = amount / 1_000_000;
  return Number.isInteger(millions) ? String(millions) : String(Number(millions.toFixed(1)));
};

const formatSalary = (job) => {
  if (!job) return "Thỏa thuận";
  if (job.salaryType === "NEGOTIABLE") return "Thỏa thuận";

  const min = job.salaryMin != null ? Number(job.salaryMin) : null;
  const max = job.salaryMax != null ? Number(job.salaryMax) : null;
  const validMin = Number.isFinite(min) && min > 0 ? min : null;
  const validMax = Number.isFinite(max) && max > 0 ? max : null;

  if (validMin && validMax) {
    if (validMin >= 1_000_000 && validMax >= 1_000_000) {
      return validMin === validMax
        ? `${formatMillion(validMin)} triệu`
        : `${formatMillion(validMin)} - ${formatMillion(validMax)} triệu`;
    }
    return validMin === validMax
      ? `${formatNumber(validMin)} VNĐ`
      : `${formatNumber(validMin)} - ${formatNumber(validMax)} VNĐ`;
  }
  if (validMin) {
    return validMin >= 1_000_000
      ? `Từ ${formatMillion(validMin)} triệu`
      : `Từ ${formatNumber(validMin)} VNĐ`;
  }
  if (validMax) {
    return validMax >= 1_000_000
      ? `Lên đến ${formatMillion(validMax)} triệu`
      : `Lên đến ${formatNumber(validMax)} VNĐ`;
  }
  if (typeof job.salary === "string" && job.salary.trim()) {
    return job.salary.trim();
  }
  return "Thỏa thuận";
};

const formatExperience = (job) => {
  if (!job) return "Không yêu cầu";
  const hasMin = job.experienceMin !== null && job.experienceMin !== undefined && job.experienceMin !== "";
  const hasMax = job.experienceMax !== null && job.experienceMax !== undefined && job.experienceMax !== "";
  const min = hasMin ? Number(job.experienceMin) : null;
  const max = hasMax ? Number(job.experienceMax) : null;
  const validMin = min !== null && Number.isFinite(min) ? min : null;
  const validMax = max !== null && Number.isFinite(max) ? max : null;

  if (validMin !== null && validMax !== null) {
    if (validMin === 0 && validMax === 0) return "Không yêu cầu";
    if (validMin === validMax) return `${validMin} năm`;
    return `${validMin} - ${validMax} năm`;
  }
  if (validMin !== null) {
    return validMin === 0 ? "Không yêu cầu" : `Từ ${validMin} năm`;
  }
  if (validMax !== null) {
    return validMax === 0 ? "Không yêu cầu" : `Dưới ${validMax} năm`;
  }
  if (typeof job.experience === "string" && job.experience.trim()) {
    return job.experience.trim();
  }
  return "Không yêu cầu";
};

const formatDateOnly = (dateString, emptyFallback = "Không giới hạn") => {
  if (!dateString) return emptyFallback;
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return emptyFallback;
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
};

const formatDateTimeSafe = (dateString) => {
  if (!dateString) return "---";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "---";
  return formatDate(dateString);
};

const getCompanyName = (job) =>
  job?.companyName || job?.company?.companyName || job?.company?.name || "Chưa gắn công ty";

const getStatusMeta = (status) =>
  STATUS_META[status] || {
    label: status || "Không xác định",
    textClass: "text-muted-foreground",
    dotClass: "bg-muted-foreground/60",
  };

export function JobsManagementPage() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [companies, setCompanies] = useState([]);
  const [occupations, setOccupations] = useState([]);

  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [companyFilter, setCompanyFilter] = useState("ALL");
  const [occupationFilter, setOccupationFilter] = useState("ALL");
  const [provinceFilter, setProvinceFilter] = useState("ALL");
  const [jobLevelFilter, setJobLevelFilter] = useState("ALL");
  const [workModeFilter, setWorkModeFilter] = useState("ALL");
  const [employmentTypeFilter, setEmploymentTypeFilter] = useState("ALL");
  const [salaryFilter, setSalaryFilter] = useState("ALL");
  const [sortOption, setSortOption] = useState("createdAt:desc");

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  const [selectedJob, setSelectedJob] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [actionSuccess, setActionSuccess] = useState(null);

  const [previewJob, setPreviewJob] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewData, setPreviewData] = useState(null);

  const companyCacheRef = useRef(new Map());

  useEffect(() => {
    let cancelled = false;

    const loadFilterOptions = async () => {
      const [companiesRes, occupationsRes] = await Promise.allSettled([
        apiClient.get("/companies", { params: { verificationStatus: "ALL", limit: 100 } }),
        apiClient.get("/occupations"),
      ]);

      if (cancelled) return;

      if (companiesRes.status === "fulfilled") {
        const compData = companiesRes.value.data?.data;
        const list = compData?.companies || compData?.data || (Array.isArray(compData) ? compData : []);
        const normalized = list
          .map((c) => ({
            id: c.companyId || c.id,
            name: c.companyName || c.name || "",
          }))
          .filter((c) => c.id && c.name)
          .sort((a, b) => a.name.localeCompare(b.name, "vi"));

        normalized.forEach((c) => companyCacheRef.current.set(c.id, c.name));
        setCompanies(normalized);
      }

      if (occupationsRes.status === "fulfilled") {
        const occData = occupationsRes.value.data?.data;
        if (Array.isArray(occData)) {
          setOccupations(occData);
        }
      }
    };

    loadFilterOptions();
    return () => {
      cancelled = true;
    };
  }, []);

  const hydrateCompanyNames = useCallback(async (jobList) => {
    const missingIds = [
      ...new Set(
        jobList
          .filter((item) => item.companyId && !item.companyName && !item.company?.companyName && !item.company?.name)
          .map((item) => item.companyId)
      ),
    ];

    const uncachedIds = missingIds.filter((id) => !companyCacheRef.current.has(id));
    if (uncachedIds.length > 0) {
      await Promise.all(
        uncachedIds.map(async (companyId) => {
          try {
            const res = await apiClient.get(`/companies/${companyId}`);
            const company = res.data?.data || res.data;
            const resolvedName = company?.companyName || company?.name || null;
            if (resolvedName) {
              companyCacheRef.current.set(companyId, resolvedName);
            }
          } catch {
            companyCacheRef.current.set(companyId, null);
          }
        })
      );
    }

    return jobList.map((item) => {
      if (item.companyName || item.company?.companyName || item.company?.name) {
        return item;
      }
      const cachedName = item.companyId ? companyCacheRef.current.get(item.companyId) : null;
      return cachedName ? { ...item, companyName: cachedName } : item;
    });
  }, []);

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
    companyFilter !== "ALL" ||
    occupationFilter !== "ALL" ||
    provinceFilter !== "ALL" ||
    jobLevelFilter !== "ALL" ||
    workModeFilter !== "ALL" ||
    employmentTypeFilter !== "ALL" ||
    salaryFilter !== "ALL" ||
    sortOption !== "createdAt:desc";

  const handleResetFilters = () => {
    setSearchTerm("");
    setDebouncedSearch("");
    setStatusFilter("ALL");
    setCompanyFilter("ALL");
    setOccupationFilter("ALL");
    setProvinceFilter("ALL");
    setJobLevelFilter("ALL");
    setWorkModeFilter("ALL");
    setEmploymentTypeFilter("ALL");
    setSalaryFilter("ALL");
    setSortOption("createdAt:desc");
    setPagination((p) => ({ ...p, page: 1 }));
  };

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const selectedSort = SORT_OPTIONS.find((item) => item.value === sortOption) || SORT_OPTIONS[0];
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        status: statusFilter,
        sortBy: selectedSort.sortBy,
        sortOrder: selectedSort.sortOrder,
      };
      if (debouncedSearch.trim()) params.keyword = debouncedSearch.trim();
      if (companyFilter !== "ALL") params.companyId = companyFilter;
      if (occupationFilter !== "ALL") params.occupationId = occupationFilter;
      if (provinceFilter !== "ALL") params.province = provinceFilter;
      if (jobLevelFilter !== "ALL") params.jobLevel = jobLevelFilter;
      if (workModeFilter !== "ALL") params.workMode = workModeFilter;
      if (employmentTypeFilter !== "ALL") params.employmentType = employmentTypeFilter;
      if (salaryFilter !== "ALL" && SALARY_FILTER_PARAMS[salaryFilter]) {
        Object.assign(params, SALARY_FILTER_PARAMS[salaryFilter]);
      }

      const res = await apiClient.get("/jobs", { params });
      const data = res.data?.data;

      if (data) {
        const rawJobs = data.jobs || [];
        const hydratedJobs = await hydrateCompanyNames(rawJobs);
        setJobs(hydratedJobs);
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
      console.error("Lỗi khi tải danh sách tin tuyển dụng:", err);
      setError(
        err.response?.data?.message ||
          "Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối và thử lại."
      );
    } finally {
      setLoading(false);
    }
  }, [
    pagination.page,
    pagination.limit,
    debouncedSearch,
    statusFilter,
    companyFilter,
    occupationFilter,
    provinceFilter,
    jobLevelFilter,
    workModeFilter,
    employmentTypeFilter,
    salaryFilter,
    sortOption,
    hydrateCompanyNames,
  ]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const handlePreviewJob = async (job) => {
    setPreviewJob(job);
    setPreviewLoading(true);
    setPreviewData(null);
    try {
      const jobId = job.id || job.jobId;
      const res = await apiClient.get(`/jobs/${jobId}`);
      const detail = res.data?.data || null;
      if (detail) {
        const [hydrated] = await hydrateCompanyNames([detail]);
        setPreviewData(hydrated);
      }
    } catch (err) {
      console.error("Lỗi khi tải chi tiết tin tuyển dụng:", err);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleToggleJobStatus = async (job, newStatus) => {
    try {
      const jobId = job.id || job.jobId;
      await apiClient.patch(`/jobs/${jobId}/status`, { status: newStatus });

      if (previewJob && (previewJob.id || previewJob.jobId) === jobId) {
        setPreviewJob((prev) => (prev ? { ...prev, status: newStatus } : prev));
      }
      if (previewData && (previewData.id || previewData.jobId) === jobId) {
        setPreviewData((prev) => (prev ? { ...prev, status: newStatus } : prev));
      }

      if (statusFilter !== "ALL" && statusFilter !== newStatus) {
        await fetchJobs();
      } else {
        setJobs((prev) =>
          prev.map((item) =>
            (item.id || item.jobId) === jobId ? { ...item, status: newStatus } : item
          )
        );
      }

      setActionSuccess(
        newStatus === "CLOSED"
          ? `Đã tạm đóng nhận hồ sơ cho tin "${job.title}"`
          : `Đã mở lại bài đăng tuyển dụng "${job.title}"`
      );
      setTimeout(() => setActionSuccess(null), 3500);
      return true;
    } catch (err) {
      alert(err.response?.data?.message || "Không thể cập nhật trạng thái tin tuyển dụng!");
      return false;
    }
  };

  const handleConfirmDeleteJob = async () => {
    if (!selectedJob) return;

    setSubmitting(true);
    try {
      const jobId = selectedJob.id || selectedJob.jobId;
      await apiClient.delete(`/jobs/${jobId}`);

      setActionSuccess(`Đã gỡ bỏ bài đăng tuyển dụng "${selectedJob.title}" thành công!`);
      setSelectedJob(null);
      await fetchJobs();
      setTimeout(() => setActionSuccess(null), 3500);
    } catch (err) {
      alert(err.response?.data?.message || err.message || "Gỡ bài tuyển dụng thất bại!");
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCSV = () => {
    if (!jobs || jobs.length === 0) {
      alert("Không có dữ liệu việc làm để xuất!");
      return;
    }
    const exportData = jobs.map((j) => ({
      title: j.title || "---",
      companyName: getCompanyName(j),
      province: j.province || "Toàn quốc",
      salary: formatSalary(j),
      employmentType: EMPLOYMENT_TYPE_LABELS[j.employmentType] || j.employmentType || "---",
      workMode: WORK_MODE_LABELS[j.workMode] || j.workMode || "---",
      jobLevel: JOB_LEVEL_LABELS[j.jobLevel] || j.jobLevel || "---",
      experience: formatExperience(j),
      status: getStatusMeta(j.status).label,
      deadline: formatDateOnly(j.deadline),
      publishedAt: formatDateTimeSafe(j.publishedAt || j.createdAt),
    }));

    exportToCSV(exportData, `danh-sach-viec-lam-${new Date().toISOString().slice(0, 10)}`, [
      { key: "title", label: "Tiêu đề việc làm" },
      { key: "companyName", label: "Công ty" },
      { key: "province", label: "Địa điểm" },
      { key: "salary", label: "Mức lương" },
      { key: "employmentType", label: "Loại hình" },
      { key: "workMode", label: "Hình thức làm việc" },
      { key: "jobLevel", label: "Cấp bậc" },
      { key: "experience", label: "Kinh nghiệm" },
      { key: "status", label: "Trạng thái" },
      { key: "deadline", label: "Hạn nộp" },
      { key: "publishedAt", label: "Ngày đăng" },
    ]);
  };

  const clientPortalUrl = getClientPortalUrl();
  const activePreview = previewData || previewJob;
  const activePreviewStatus = activePreview?.status;
  const activePreviewStatusMeta = getStatusMeta(activePreviewStatus);
  const previewSpecializations =
    previewData?.jobPostSpecializations
      ?.map((item) => item?.specialization?.specializationName)
      .filter(Boolean) || [];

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
        <CardHeader className="px-6 py-4 border-b border-border/60 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="flex items-baseline gap-2.5">
              <CardTitle className="text-base font-bold text-foreground">
                Danh sách việc làm
              </CardTitle>
              <span className="text-[13px] font-medium text-muted-foreground tabular-nums">
                ({pagination.total})
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-[13px] font-medium text-primary hover:underline"
                >
                  Xóa bộ lọc
                </button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <div className="relative w-full sm:w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Tìm tiêu đề, mô tả, kỹ năng, chuyên môn..."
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
                aria-label="Sắp xếp danh sách việc làm"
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

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <select
              aria-label="Lọc theo trạng thái việc làm"
              value={statusFilter}
              onChange={handleFilterChange(setStatusFilter)}
              className={SELECT_CLASS}
            >
              <option value="ALL">Trạng thái: Tất cả</option>
              <option value="PUBLISHED">Trạng thái: Đang mở</option>
              <option value="DRAFT">Trạng thái: Bản nháp</option>
              <option value="CLOSED">Trạng thái: Đã đóng</option>
              <option value="EXPIRED">Trạng thái: Hết hạn</option>
              <option value="AUTO_HIDDEN">Trạng thái: Tạm ẩn</option>
              <option value="BANNED">Trạng thái: Bị cấm</option>
            </select>

            <select
              aria-label="Lọc theo công ty"
              value={companyFilter}
              onChange={handleFilterChange(setCompanyFilter)}
              className={SELECT_CLASS}
            >
              <option value="ALL">Công ty: Tất cả</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Lọc theo lĩnh vực"
              value={occupationFilter}
              onChange={handleFilterChange(setOccupationFilter)}
              className={SELECT_CLASS}
            >
              <option value="ALL">Lĩnh vực: Tất cả</option>
              {occupations.map((occ) => (
                <option key={occ.occupationId} value={occ.occupationId}>
                  {occ.occupationName}
                </option>
              ))}
            </select>

            <select
              aria-label="Lọc theo địa điểm"
              value={provinceFilter}
              onChange={handleFilterChange(setProvinceFilter)}
              className={SELECT_CLASS}
            >
              <option value="ALL">Địa điểm: Tất cả</option>
              {PROVINCE_OPTIONS.map((prov) => (
                <option key={prov} value={prov}>
                  {prov}
                </option>
              ))}
            </select>

            <select
              aria-label="Lọc theo cấp bậc"
              value={jobLevelFilter}
              onChange={handleFilterChange(setJobLevelFilter)}
              className={SELECT_CLASS}
            >
              <option value="ALL">Cấp bậc: Tất cả</option>
              {Object.entries(JOB_LEVEL_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  Cấp bậc: {label}
                </option>
              ))}
            </select>

            <select
              aria-label="Lọc theo hình thức làm việc"
              value={workModeFilter}
              onChange={handleFilterChange(setWorkModeFilter)}
              className={SELECT_CLASS}
            >
              <option value="ALL">Hình thức: Tất cả</option>
              {Object.entries(WORK_MODE_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  Hình thức: {label}
                </option>
              ))}
            </select>

            <select
              aria-label="Lọc theo loại hình công việc"
              value={employmentTypeFilter}
              onChange={handleFilterChange(setEmploymentTypeFilter)}
              className={SELECT_CLASS}
            >
              <option value="ALL">Loại hình: Tất cả</option>
              {Object.entries(EMPLOYMENT_TYPE_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  Loại hình: {label}
                </option>
              ))}
            </select>

            <select
              aria-label="Lọc theo mức lương"
              value={salaryFilter}
              onChange={handleFilterChange(setSalaryFilter)}
              className={SELECT_CLASS}
            >
              <option value="ALL">Mức lương: Tất cả</option>
              <option value="NEGOTIABLE">Mức lương: Thỏa thuận</option>
              <option value="RANGE">Mức lương: Có mức lương</option>
              <option value="UNDER_15">Mức lương: Dưới 15 triệu</option>
              <option value="15_30">Mức lương: 15 - 30 triệu</option>
              <option value="OVER_30">Mức lương: Trên 30 triệu</option>
            </select>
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
                  const isPublished = j.status === "PUBLISHED";
                  const statusMeta = getStatusMeta(j.status);

                  return (
                    <TableRow key={jobId} className="hover:bg-muted/20">
                      <TableCell className="px-6 py-3.5">
                        <div className="font-semibold text-xs text-foreground max-w-md truncate">
                          {j.title}
                        </div>
                        <div className="text-[13px] text-muted-foreground truncate max-w-md">
                          {getCompanyName(j)}
                        </div>
                      </TableCell>

                      <TableCell className="px-4 py-3.5">
                        <div className="text-xs font-medium text-[#1E7B44] dark:text-emerald-400 tabular-nums">
                          {formatSalary(j)}
                        </div>
                        <div className="text-[13px] text-muted-foreground">
                          {j.province || "Toàn quốc"}
                        </div>
                      </TableCell>

                      <TableCell className="px-4 py-3.5 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${statusMeta.textClass}`}>
                          <span className={`h-2 w-2 rounded-full ${statusMeta.dotClass}`} />
                          {statusMeta.label}
                        </span>
                      </TableCell>

                      <TableCell className="px-4 py-3.5 text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                        {formatDateTimeSafe(j.publishedAt || j.createdAt)}
                      </TableCell>

                      <TableCell className="px-6 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-4">
                          <button
                            type="button"
                            onClick={() => handlePreviewJob(j)}
                            className="text-xs font-normal text-primary hover:underline"
                          >
                            Chi tiết
                          </button>

                          {isPublished ? (
                            <button
                              type="button"
                              onClick={() => handleToggleJobStatus(j, "CLOSED")}
                              className="text-xs font-normal text-[#9A5506] dark:text-amber-400 hover:underline"
                            >
                              Đóng
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleToggleJobStatus(j, "PUBLISHED")}
                              className="text-xs font-normal text-[#1E7B44] dark:text-emerald-400 hover:underline"
                            >
                              Mở lại
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setSelectedJob(j)}
                            className="text-xs font-normal text-destructive hover:underline"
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
                Doanh nghiệp: {getCompanyName(selectedJob)}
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
            className="w-full max-w-2xl max-h-[88vh] flex flex-col shadow-lg border-border overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <CardHeader className="px-6 py-4 border-b border-border/60 flex flex-row items-start justify-between gap-4 space-y-0 shrink-0">
              <div className="min-w-0">
                <CardTitle className="text-base font-bold text-foreground">
                  {activePreview?.title}
                </CardTitle>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted-foreground">
                  <span className="truncate">{getCompanyName(activePreview)}</span>
                  <span className={`inline-flex items-center gap-1.5 font-medium ${activePreviewStatusMeta.textClass}`}>
                    <span className={`h-2 w-2 rounded-full ${activePreviewStatusMeta.dotClass}`} />
                    {activePreviewStatusMeta.label}
                  </span>
                </div>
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
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                    <div>
                      <dt className="text-[13px] text-muted-foreground">Mức lương</dt>
                      <dd className="mt-1 font-semibold text-[#1E7B44] dark:text-emerald-400 tabular-nums">
                        {formatSalary(activePreview)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[13px] text-muted-foreground">Địa điểm</dt>
                      <dd className="mt-1 font-medium text-foreground">
                        {activePreview?.province || "Toàn quốc"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[13px] text-muted-foreground">Kinh nghiệm</dt>
                      <dd className="mt-1 font-medium text-foreground">
                        {formatExperience(activePreview)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[13px] text-muted-foreground">Cấp bậc</dt>
                      <dd className="mt-1 font-medium text-foreground">
                        {JOB_LEVEL_LABELS[activePreview?.jobLevel] || activePreview?.jobLevel || "---"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[13px] text-muted-foreground">Loại hình</dt>
                      <dd className="mt-1 font-medium text-foreground">
                        {EMPLOYMENT_TYPE_LABELS[activePreview?.employmentType] || activePreview?.employmentType || "---"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[13px] text-muted-foreground">Hình thức làm việc</dt>
                      <dd className="mt-1 font-medium text-foreground">
                        {WORK_MODE_LABELS[activePreview?.workMode] || activePreview?.workMode || "---"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[13px] text-muted-foreground">Học vấn</dt>
                      <dd className="mt-1 font-medium text-foreground">
                        {EDUCATION_LEVEL_LABELS[activePreview?.educationLevel] || activePreview?.educationLevel || "---"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[13px] text-muted-foreground">Số lượng tuyển</dt>
                      <dd className="mt-1 font-medium text-foreground tabular-nums">
                        {activePreview?.vacancies ? `${activePreview.vacancies} người` : "---"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[13px] text-muted-foreground">Hạn nộp</dt>
                      <dd className="mt-1 font-medium text-foreground tabular-nums">
                        {formatDateOnly(activePreview?.deadline)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[13px] text-muted-foreground">Ngày đăng</dt>
                      <dd className="mt-1 font-medium text-foreground tabular-nums">
                        {formatDateTimeSafe(activePreview?.publishedAt || activePreview?.createdAt)}
                      </dd>
                    </div>
                    {previewData?.address && (
                      <div className="sm:col-span-2">
                        <dt className="text-[13px] text-muted-foreground">Địa chỉ làm việc</dt>
                        <dd className="mt-1 font-medium text-foreground">
                          {previewData.address}
                        </dd>
                      </div>
                    )}
                    {previewData?.workingHours && (
                      <div className="sm:col-span-2">
                        <dt className="text-[13px] text-muted-foreground">Thời gian làm việc</dt>
                        <dd className="mt-1 font-medium text-foreground">
                          {previewData.workingHours}
                        </dd>
                      </div>
                    )}
                  </dl>

                  {previewSpecializations.length > 0 && (
                    <div className="pt-4 border-t border-border/60">
                      <h3 className="text-[13px] font-semibold text-muted-foreground mb-2">
                        Chuyên môn
                      </h3>
                      <div className="flex flex-wrap gap-1.5">
                        {previewSpecializations.map((specName, idx) => (
                          <span
                            key={idx}
                            className="px-2.5 py-0.5 rounded-md bg-muted text-foreground text-[13px] font-medium"
                          >
                            {specName}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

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
                className="text-xs font-normal text-primary hover:underline"
              >
                Mở trên trang chính
              </a>
              <div className="flex items-center gap-2">
                {activePreviewStatus === "PUBLISHED" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleToggleJobStatus(activePreview, "CLOSED")}
                    className="h-9 text-xs"
                  >
                    Đóng tin
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => handleToggleJobStatus(activePreview, "PUBLISHED")}
                    className="h-9 text-xs bg-[#1E7B44] hover:bg-[#166534] text-white"
                  >
                    Mở lại tin
                  </Button>
                )}

                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => {
                    const j = activePreview;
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
