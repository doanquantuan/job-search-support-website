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
  ChevronRight,
  Loader2,
} from "lucide-react";
import { useRecruiterJobStore } from "@/store/useRecruiterJobStore";
import { StatusBadge } from "@/components/common/StatusBadge";
import { FilterTabs } from "@/components/common/FilterTabs";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { EmptyState } from "@/components/common/EmptyState";
import { Pagination } from "@/components/common/Pagination";

export const RecruiterJobListPage = () => {
  const navigate = useNavigate();
  const {
    jobs,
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
    <div className="space-y-5 pb-12">
      {/* Header Bar (trực tiếp trên nền trang, không bọc khung viền riêng) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] leading-[28px] font-semibold text-[#152329] tracking-tight">
            Quản lý tin tuyển dụng
          </h1>
          <p className="text-[13px] text-[#4F616A] mt-1">
            Theo dõi, đóng hoặc mở nhận hồ sơ và quản lý toàn bộ vị trí tuyển dụng của doanh nghiệp.
          </p>
        </div>

        <Link
          to="/recruiter/jobs/create"
          className="h-10 px-4 rounded-[4px] bg-[#D98218] hover:bg-[#BF6F0E] text-[#152329] text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors self-start sm:self-auto shrink-0"
        >
          <FilePlus2 className="w-4 h-4" />
          <span>Đăng tin mới</span>
        </Link>
      </div>

      {/* KPI Metric Strip (tách riêng khối số liệu tổng quan) */}
      <div className="bg-white border border-[#D5E2E7] rounded-[4px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E9F0]">
        <button
          type="button"
          onClick={() => setFilterStatus("ALL")}
          className="p-5 text-left hover:bg-[#FAFBFD] transition-colors cursor-pointer"
        >
          <p className="text-[13px] font-medium text-[#4F616A]">Tổng tin đã đăng</p>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-[26px] leading-[32px] font-semibold text-[#152329] tabular-nums">
              {metrics.total ?? 0}
            </span>
            <span className="text-[12px] text-[#4F616A]">vị trí</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFilterStatus("PUBLISHED")}
          className="p-5 text-left hover:bg-[#FAFBFD] transition-colors cursor-pointer"
        >
          <p className="text-[13px] font-medium text-[#4F616A]">Tin đang công khai</p>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-[26px] leading-[32px] font-semibold text-[#005F78] tabular-nums">
              {metrics.published ?? 0}
            </span>
            <span className="text-[12px] text-[#4F616A]">đang nhận hồ sơ</span>
          </div>
        </button>

        <Link
          to="/recruiter/applications"
          className="p-5 text-left hover:bg-[#FAFBFD] transition-colors block"
        >
          <p className="text-[13px] font-medium text-[#4F616A]">Hồ sơ đã nhận</p>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-[26px] leading-[32px] font-semibold text-[#9A5506] tabular-nums">
              {metrics.totalApplications ?? 0}
            </span>
            <span className="text-[12px] text-[#4F616A]">trên tất cả tin</span>
          </div>
        </Link>

        <div className="p-5 text-left">
          <p className="text-[13px] font-medium text-[#4F616A]">Tổng lượt xem tin</p>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-[26px] leading-[32px] font-semibold text-[#152329] tabular-nums">
              {(metrics.totalViews ?? 0).toLocaleString("vi-VN")}
            </span>
            <span className="text-[12px] text-[#4F616A]">lượt truy cập</span>
          </div>
        </div>
      </div>

      {/* Unified Workspace: Bộ lọc + Tìm kiếm + Bảng tin tuyển dụng */}
      <div className="bg-white rounded-[4px] border border-[#D5E2E7] overflow-hidden">
        {/* Filter Bar & Search (gộp chung làm thanh đầu của bảng) */}
        <div className="p-4 border-b border-[#E5E9F0] flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3.5">
          <FilterTabs
            tabs={tabs}
            activeTab={filterStatus}
            onTabChange={(tabId) => setFilterStatus(tabId)}
          />

          <div className="relative min-w-[260px] lg:w-80">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#4F616A]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm theo tiêu đề vị trí hoặc kỹ năng..."
              className="w-full h-9 pl-9 pr-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[13px] text-[#152329] placeholder:text-[#4F616A] focus:outline-none focus:border-[#005F78]"
            />
          </div>
        </div>

        {/* Jobs Table / Loading / Empty */}
        {loading ? (
          <div className="p-12 text-center flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-6 h-6 text-[#005F78] animate-spin" />
            <p className="text-[13px] text-[#4F616A]">Đang tải danh sách tin tuyển dụng...</p>
          </div>
        ) : jobs.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            className="border-0 rounded-none"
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
                : "Bắt đầu đăng tin tuyển dụng để tiếp cận ứng viên phù hợp cho công ty."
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
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAFBFD] text-[#4F616A] border-b border-[#E5E9F0] text-[12px] font-semibold">
                    <th className="py-3 px-5 font-semibold">Vị trí tuyển dụng</th>
                    <th className="py-3 px-4 font-semibold">Lương & Hình thức</th>
                    <th className="py-3 px-4 font-semibold">Thời hạn</th>
                    <th className="py-3 px-4 font-semibold text-right">Lượt xem</th>
                    <th className="py-3 px-4 font-semibold text-center">Hồ sơ ứng viên</th>
                    <th className="py-3 px-4 font-semibold">Trạng thái</th>
                    <th className="py-3 px-4 font-semibold text-center">Nhận hồ sơ</th>
                    <th className="py-3 px-5 font-semibold text-center">Thao tác</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#E5E9F0] text-[13px]">
                  {jobs.map((job) => {
                    const jid = job.id || job.jobId;
                    const isPublished = job.status === "PUBLISHED";
                    const isDraft = job.status === "DRAFT";

                    return (
                      <tr key={jid} className="hover:bg-[#FAFBFD] transition-colors group">
                        <td className="py-3.5 px-5 max-w-[300px]">
                          <div className="space-y-0.5">
                            <Link
                              to={`/jobs/${jid}`}
                              target="_blank"
                              className="font-semibold text-[14px] text-[#152329] hover:text-[#005F78] transition-colors line-clamp-1 inline-flex items-center gap-1.5"
                              title={job.title}
                            >
                              <span className="truncate">{job.title}</span>
                              <ExternalLink className="w-3.5 h-3.5 opacity-0 group-hover:opacity-70 transition-opacity shrink-0" />
                            </Link>
                            <div className="flex items-center gap-1.5 text-[12px] text-[#4F616A]">
                              <span className="truncate">{job.industry || "Công nghệ"}</span>
                              <span className="text-[#4F616A]">·</span>
                              <span className="truncate">{job.province || "Toàn quốc"}</span>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <p className="text-[13px] font-semibold text-[#9A5506] tabular-nums">
                            {job.salary || "Thỏa thuận"}
                          </p>
                          <p className="text-[12px] text-[#4F616A]">
                            {job.workplaceType || job.workMode || "Hybrid"}
                          </p>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap text-[#465860] tabular-nums">
                          <p className="inline-flex items-center gap-1.5 text-[13px]">
                            <Calendar className="w-3.5 h-3.5 text-[#4F616A]" />
                            <span>
                              {job.deadline
                                ? !isNaN(new Date(job.deadline).getTime())
                                  ? new Date(job.deadline).toLocaleDateString("vi-VN")
                                  : job.deadline
                                : "Không giới hạn"}
                            </span>
                          </p>
                          <p className="text-[12px] text-[#4F616A] mt-0.5">
                            Đăng: {job.createdAt ? new Date(job.createdAt).toLocaleDateString("vi-VN") : "Gần đây"}
                          </p>
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap tabular-nums">
                          <span className="text-[13px] font-medium text-[#465860] inline-flex items-center gap-1">
                            <Eye className="w-3.5 h-3.5 text-[#4F616A]" />
                            {(job.viewCount || 0).toLocaleString("vi-VN")}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <Link
                            to={`/recruiter/applications?jobId=${jid}`}
                            className="h-8 px-3 rounded-[4px] bg-[#EFF6F8] hover:bg-[#E1EEF2] text-[#005F78] text-[12px] font-semibold inline-flex items-center gap-1 transition-colors tabular-nums"
                            title="Xem danh sách ứng viên đã nộp đơn"
                          >
                            <Users className="w-3.5 h-3.5" />
                            <span>{job.applicationsCount || 0} hồ sơ</span>
                            <ChevronRight className="w-3 h-3" />
                          </Link>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <StatusBadge status={job.status} size="sm" />
                        </td>

                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={isPublished}
                            disabled={isDraft}
                            onClick={() => toggleJobStatus(jid)}
                            title={
                              isDraft
                                ? "Bản nháp không thể mở nhận đơn trực tiếp"
                                : isPublished
                                ? "Nhấn để tạm dừng nhận hồ sơ"
                                : "Nhấn để mở lại nhận hồ sơ"
                            }
                            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                              isDraft
                                ? "bg-[#D5E2E7] cursor-not-allowed opacity-70"
                                : isPublished
                                ? "bg-[#005F78] cursor-pointer"
                                : "bg-[#9FB3BC] cursor-pointer"
                            }`}
                          >
                            <span
                              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                                isPublished ? "translate-x-[18px]" : "translate-x-[3px]"
                              }`}
                            />
                          </button>
                        </td>

                        <td className="py-3.5 px-5 text-center whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <Link
                              to={`/recruiter/jobs/${jid}/edit`}
                              className="h-8 w-8 rounded-[4px] text-[#465860] hover:bg-[#EFF6F8] hover:text-[#005F78] inline-flex items-center justify-center transition-colors"
                              title="Chỉnh sửa tin"
                              aria-label="Chỉnh sửa tin"
                            >
                              <Edit className="w-4 h-4" />
                            </Link>

                            <button
                              type="button"
                              onClick={() => handleOpenDelete(job)}
                              className="h-8 w-8 rounded-[4px] text-[#465860] hover:bg-red-50 hover:text-[#C83E2B] inline-flex items-center justify-center transition-colors cursor-pointer"
                              title="Xóa tin"
                              aria-label="Xóa tin"
                            >
                              <Trash2 className="w-4 h-4" />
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
              <div className="p-4 border-t border-[#E5E9F0] flex justify-center">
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
