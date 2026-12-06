import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FilePlus2,
  Search,
  Briefcase,
  Users,
  Eye,
  Calendar,
  Edit,
  Trash2,
  ExternalLink,
  CheckCircle2,
  ChevronRight,
} from "lucide-react";
import { useRecruiterJobStore } from "@/store/useRecruiterJobStore";
import { FilterTabs } from "@/components/common/FilterTabs";
import { MetricCard } from "@/components/common/MetricCard";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { EmptyState } from "@/components/common/EmptyState";
import { Pagination } from "@/components/common/Pagination";

const JOB_STATUS_META = {
  PUBLISHED: { label: "Đang tuyển", dotClass: "bg-emerald-500" },
  DRAFT: { label: "Bản nháp", dotClass: "bg-amber-500" },
  CLOSED: { label: "Đã đóng", dotClass: "bg-slate-400" },
  EXPIRED: { label: "Hết hạn", dotClass: "bg-rose-500" },
};

export const RecruiterJobListPage = () => {
  const navigate = useNavigate();
  const {
    jobs,
    totalJobs,
    totalPages,
    currentPage,
    filterStatus,
    searchTerm,
    loading,
    metrics,
    fetchMyJobs,
    setFilterStatus,
    setSearchTerm,
    setCurrentPage,
    toggleJobStatus,
    deleteJobPost,
  } = useRecruiterJobStore();

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedJobToDelete, setSelectedJobToDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    fetchMyJobs();
  }, []);

  const handleOpenDelete = (job) => {
    setSelectedJobToDelete(job);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!selectedJobToDelete) return;
    setDeleteLoading(true);
    try {
      await deleteJobPost(selectedJobToDelete.id || selectedJobToDelete.jobId);
      setDeleteModalOpen(false);
      setSelectedJobToDelete(null);
    } catch {
      // toast shown in store
    } finally {
      setDeleteLoading(false);
    }
  };

  const tabs = [
    { id: "ALL", label: "Tất cả tin", count: metrics.total ?? 0 },
    { id: "PUBLISHED", label: "Đang tuyển", count: metrics.published ?? 0 },
    { id: "DRAFT", label: "Bản nháp", count: metrics.draft ?? 0 },
    { id: "CLOSED", label: "Đã đóng", count: metrics.closed ?? 0 },
  ];

  return (
    <div className="space-y-4 pb-12">
      {/* ── Top Header trực tiếp trên nền trang ─────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-base-content">
            Quản lý tin tuyển dụng
          </h1>
          <p className="text-xs sm:text-sm text-base-content/60 mt-0.5">
            Theo dõi, đóng/mở nhận hồ sơ và quản lý các vị trí tuyển dụng của doanh nghiệp.
          </p>
        </div>

        <Link
          to="/recruiter/jobs/create"
          className="btn btn-primary btn-sm text-white gap-1.5 self-start sm:self-auto"
        >
          <FilePlus2 className="w-4 h-4" />
          <span>Đăng tin mới</span>
        </Link>
      </div>

      {/* ── KPI Metrics Grid ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Tổng số tin đã đăng"
          value={metrics.total ?? 0}
          subtext="Vị trí trong hệ thống"
          icon={Briefcase}
          color="blue"
          onClick={() => setFilterStatus("ALL")}
        />
        <MetricCard
          title="Tin đang công khai"
          value={metrics.published ?? 0}
          subtext="Đang nhận hồ sơ"
          icon={CheckCircle2}
          color="emerald"
          onClick={() => setFilterStatus("PUBLISHED")}
        />
        <MetricCard
          title="Hồ sơ ứng tuyển nhận được"
          value={metrics.totalApplications ?? 0}
          subtext="Trên tất cả các tin"
          icon={Users}
          color="amber"
          link="/recruiter/applications"
        />
        <MetricCard
          title="Tổng lượt xem tin"
          value={(metrics.totalViews ?? 0).toLocaleString()}
          subtext="Lượt truy cập từ ứng viên"
          icon={Eye}
          color="purple"
        />
      </div>

      {/* ── Khối nội dung chính: gộp bộ lọc + bảng dữ liệu ─────────────────── */}
      <div className="bg-base-100 rounded-none border border-base-300 overflow-hidden">
        <div className="p-4 border-b border-base-200 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <FilterTabs
            tabs={tabs}
            activeTab={filterStatus}
            onTabChange={(tabId) => setFilterStatus(tabId)}
            layoutId="activeRecruiterJobTab"
            size="sm"
          />

          <div className="relative min-w-[240px] max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-base-content/40" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm kiếm theo tiêu đề vị trí hoặc kỹ năng..."
              className="input input-bordered input-sm w-full pl-9 focus:input-primary"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center flex flex-col items-center justify-center space-y-3">
            <span className="loading loading-spinner loading-md text-primary" />
            <p className="text-xs text-base-content/60">Đang tải danh sách tin tuyển dụng...</p>
          </div>
        ) : jobs.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Briefcase}
              title={
                searchTerm
                  ? "Không tìm thấy tin tuyển dụng phù hợp"
                  : filterStatus === "DRAFT"
                  ? "Chưa có bản nháp nào"
                  : filterStatus === "CLOSED"
                  ? "Chưa có tin tuyển dụng nào đã đóng"
                  : "Doanh nghiệp chưa có tin tuyển dụng nào"
              }
              description={
                searchTerm
                  ? "Hãy thử tìm kiếm với từ khóa khác hoặc xóa bộ lọc hiện tại."
                  : "Bắt đầu đăng tin tuyển dụng ngay để tìm kiếm nhân tài phù hợp cho công ty."
              }
              actionText={searchTerm ? "Xóa tìm kiếm" : "Đăng tin tuyển dụng ngay"}
              onAction={() => {
                if (searchTerm) {
                  setSearchTerm("");
                } else {
                  navigate("/recruiter/jobs/create");
                }
              }}
              actionIcon={FilePlus2}
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="table w-full">
                <thead>
                  <tr className="bg-base-200/50 text-base-content/70 border-b border-base-200 text-xs font-semibold">
                    <th className="py-3 px-4 text-left">Vị trí tuyển dụng</th>
                    <th className="py-3 px-4 text-left">Lương & Hình thức</th>
                    <th className="py-3 px-4 text-left">Thời hạn</th>
                    <th className="py-3 px-3 text-center whitespace-nowrap">Lượt xem</th>
                    <th className="py-3 px-3 text-center whitespace-nowrap">Ứng viên (ATS)</th>
                    <th className="py-3 px-3 text-center whitespace-nowrap">Trạng thái</th>
                    <th className="py-3 px-3 text-center whitespace-nowrap">Nhận hồ sơ</th>
                    <th className="py-3 px-4 text-center whitespace-nowrap">Thao tác</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-base-200 text-xs">
                  {jobs.map((job) => {
                    const isPublished = job.status === "PUBLISHED";
                    const statusMeta = JOB_STATUS_META[job.status] || JOB_STATUS_META.DRAFT;

                    return (
                      <tr
                        key={job.id || job.jobId}
                        className="hover:bg-base-200/40 transition-colors group"
                      >
                        {/* Tiêu đề & Ngành */}
                        <td className="py-3 px-4 max-w-[260px]">
                          <div className="space-y-0.5">
                            <Link
                              to={`/jobs/${job.id || job.jobId}`}
                              target="_blank"
                              className="font-semibold text-sm text-base-content hover:text-primary transition-colors line-clamp-1 flex items-center gap-1.5"
                              title={job.title}
                            >
                              <span className="truncate">{job.title}</span>
                              <ExternalLink className="w-3.5 h-3.5 opacity-0 group-hover:opacity-60 transition-opacity shrink-0" />
                            </Link>
                            <div className="flex items-center gap-1.5 text-2xs text-base-content/50">
                              <span>{job.industry || "Công nghệ"}</span>
                              <span>•</span>
                              <span>{job.province || "Toàn quốc"}</span>
                            </div>
                          </div>
                        </td>

                        {/* Mức lương & Hình thức */}
                        <td className="py-3 px-4">
                          <div className="space-y-0.5">
                            <p className="text-xs font-semibold text-emerald-600">
                              {job.salary || "Thỏa thuận"}
                            </p>
                            <p className="text-2xs text-base-content/50">
                              {job.workplaceType || job.workMode || "Hybrid"}
                            </p>
                          </div>
                        </td>

                        {/* Ngày đăng & Hạn chót */}
                        <td className="py-3 px-4 text-xs text-base-content/70">
                          <div className="space-y-0.5">
                            <p className="flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-base-content/40" />
                              <span>{job.deadline ? job.deadline : "Không giới hạn"}</span>
                            </p>
                            <p className="text-2xs text-base-content/40">
                              Đăng: {job.createdAt ? new Date(job.createdAt).toLocaleDateString("vi-VN") : "Gần đây"}
                            </p>
                          </div>
                        </td>

                        {/* Lượt xem */}
                        <td className="py-3 px-3 text-center">
                          <span className="text-xs font-medium text-base-content/70 inline-flex items-center gap-1">
                            <Eye className="w-3.5 h-3.5 text-base-content/40" />
                            {job.viewCount || 0}
                          </span>
                        </td>

                        {/* Ứng viên (ATS) */}
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          <Link
                            to={`/recruiter/applications?jobId=${job.id || job.jobId}`}
                            className="inline-flex items-center gap-1 text-primary font-semibold hover:underline"
                            title="Xem danh sách ứng viên đã nộp đơn"
                          >
                            <span>{job.applicationsCount || 0} hồ sơ</span>
                            <ChevronRight className="w-3 h-3" />
                          </Link>
                        </td>

                        {/* Trạng thái không viền */}
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 font-medium text-xs text-base-content">
                            <span className={`w-2 h-2 rounded-full shrink-0 ${statusMeta.dotClass}`} />
                            <span>{statusMeta.label}</span>
                          </span>
                        </td>

                        {/* Toggle Nhận hồ sơ */}
                        <td className="py-3 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={isPublished}
                            disabled={job.status === "DRAFT"}
                            onChange={() => toggleJobStatus(job.id || job.jobId)}
                            className="toggle toggle-primary toggle-sm"
                            title={
                              job.status === "DRAFT"
                                ? "Bản nháp không thể mở nhận đơn trực tiếp"
                                : isPublished
                                ? "Gạt để tạm dừng nhận hồ sơ"
                                : "Gạt để mở lại nhận đơn"
                            }
                          />
                        </td>

                        {/* Action buttons */}
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          <div className="inline-flex items-center justify-center gap-1">
                            <Link
                              to={`/recruiter/jobs/${job.id || job.jobId}/edit`}
                              className="btn btn-ghost btn-xs btn-square text-base-content/70 hover:text-primary"
                              title="Chỉnh sửa tin"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </Link>

                            <button
                              type="button"
                              onClick={() => handleOpenDelete(job)}
                              className="btn btn-ghost btn-xs btn-square text-base-content/70 hover:text-error"
                              title="Xóa tin"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="p-4 border-t border-base-200 flex justify-center">
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={(p) => setCurrentPage(p)}
                />
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Reusable ConfirmModal for Deleting Jobs ────────────────────────── */}
      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        loading={deleteLoading}
        title="Xóa tin tuyển dụng"
        message={`Bạn có chắc chắn muốn xóa tin "${selectedJobToDelete?.title}"? Toàn bộ dữ liệu hồ sơ và thông tin tin đăng sẽ bị gỡ bỏ khỏi hệ thống.`}
        confirmText="Xác nhận xóa"
        confirmColor="btn-error"
      />
    </div>
  );
};

export default RecruiterJobListPage;
