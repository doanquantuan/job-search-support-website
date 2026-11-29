import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, ExternalLink, FileText, X } from "lucide-react";
import { applicationApi } from "../features/job/services/applicationApi";
import { AppHeader } from "../components/common/AppHeader";
import { AppFooter } from "../components/common/AppFooter";
import { ProfileSidebar } from "../components/common/ProfileSidebar";
import { CompanyLogo } from "../components/common/CompanyLogo";
import {
  Button,
  EmptyState,
  Panel,
  Salary,
  StatusTrack,
  Tabs,
} from "@/components/ui";
import { toast } from "@/store/useToastStore";
import {
  formatDateVi,
  formatShortTimestamp,
  getCompanyDisplayName,
} from "@/lib/format";

export const STATUS_CONFIG = {
  APPLIED: { label: "Đã nộp" },
  VIEWED: { label: "Đã xem" },
  REVIEWING: { label: "Đang xét" },
  INTERVIEW: { label: "Phỏng vấn" },
  HIRED: { label: "Trúng tuyển" },
  REJECTED: { label: "Không phù hợp" },
  WITHDRAWN: { label: "Đã rút" },
};

const FILTER_TABS = [
  { value: "ALL", label: "Tất cả" },
  { value: "APPLIED", label: "Đã nộp" },
  { value: "VIEWED", label: "Đã xem" },
  { value: "REVIEWING", label: "Đang xét" },
  { value: "INTERVIEW", label: "Phỏng vấn" },
  { value: "HIRED", label: "Trúng tuyển" },
  { value: "REJECTED", label: "Không phù hợp" },
  { value: "WITHDRAWN", label: "Đã rút" },
];

const isRemindCooldown = (lastRemindedAt) => {
  if (!lastRemindedAt) return false;
  return Date.now() - new Date(lastRemindedAt).getTime() < 24 * 60 * 60 * 1000;
};

export const MyApplicationsPage = () => {
  const [searchParams] = useSearchParams();
  const highlightedAppId = searchParams.get("applicationId");

  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [searchKeyword, setSearchKeyword] = useState("");

  const [detailApp, setDetailApp] = useState(null);
  const [withdrawApp, setWithdrawApp] = useState(null);
  const [withdrawLoading, setWithdrawLoading] = useState(false);
  const [remindingId, setRemindingId] = useState(null);

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { limit: 50 };
      if (selectedStatus !== "ALL") params.status = selectedStatus;
      const res = await applicationApi.getMyApplications(params);
      const list = Array.isArray(res)
        ? res
        : res?.applications || res?.data || res?.items || [];
      setApplications(list);
    } catch (err) {
      console.error("Không tải được danh sách đơn ứng tuyển:", err);
      setError("Không tải được danh sách đơn ứng tuyển.");
      setApplications([]);
    } finally {
      setLoading(false);
    }
  }, [selectedStatus]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  useEffect(() => {
    if (highlightedAppId && applications.length > 0) {
      const found = applications.find(
        (a) => (a.applicationId || a.id) === highlightedAppId,
      );
      if (found) handleOpenDetail(found);
    }
  }, [highlightedAppId, applications]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        if (withdrawApp) setWithdrawApp(null);
        else if (detailApp) setDetailApp(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [withdrawApp, detailApp]);

  const handleOpenDetail = async (app) => {
    setDetailApp(app);
    const targetId = app.applicationId || app.id;
    if (targetId) {
      try {
        const fullDetail = await applicationApi.getApplicationDetail(targetId);
        if (fullDetail) {
          setDetailApp((prev) =>
            prev && (prev.applicationId === targetId || prev.id === targetId)
              ? { ...prev, ...fullDetail }
              : prev,
          );
        }
      } catch {
        // Giữ dữ liệu đã có nếu không tải thêm được chi tiết
      }
    }
  };

  const handleRemindRecruiter = async (applicationId) => {
    setRemindingId(applicationId);
    try {
      await applicationApi.remindRecruiter(applicationId);
      toast.success(
        "Đã gửi lời nhắc",
        "Thông báo nhắc xem hồ sơ đã được gửi tới nhà tuyển dụng.",
      );
      const nowIso = new Date().toISOString();
      setApplications((prev) =>
        prev.map((app) =>
          (app.applicationId || app.id) === applicationId
            ? { ...app, lastRemindedAt: nowIso }
            : app,
        ),
      );
      setDetailApp((prev) =>
        prev && (prev.applicationId || prev.id) === applicationId
          ? { ...prev, lastRemindedAt: nowIso }
          : prev,
      );
    } catch (err) {
      toast.error(
        "Không gửi được lời nhắc",
        err?.response?.data?.message || "Thử lại sau ít phút.",
      );
    } finally {
      setRemindingId(null);
    }
  };

  // Optimistic UI cho thao tác rút đơn (hoàn tác + Toast khi thất bại)
  const handleConfirmWithdraw = async () => {
    if (!withdrawApp) return;
    const targetId = withdrawApp.applicationId || withdrawApp.id;
    if (!targetId) return;

    const snapshot = applications;
    const prevDetail = detailApp;
    setWithdrawLoading(true);

    // Cập nhật lạc quan
    setApplications((prev) =>
      prev.map((a) =>
        (a.applicationId || a.id) === targetId
          ? { ...a, status: "WITHDRAWN", applicationStatus: "WITHDRAWN" }
          : a,
      ),
    );
    if (detailApp && (detailApp.applicationId || detailApp.id) === targetId) {
      setDetailApp((prev) =>
        prev ? { ...prev, status: "WITHDRAWN", applicationStatus: "WITHDRAWN" } : null,
      );
    }

    try {
      await applicationApi.withdrawApplication(targetId);
      setWithdrawApp(null);
      toast.success(
        "Đã rút đơn",
        `Đã rút đơn vị trí "${withdrawApp.jobPost?.title || withdrawApp.jobTitle || ""}".`,
      );
      fetchApplications();
    } catch (err) {
      // Hoàn tác khi lỗi
      setApplications(snapshot);
      setDetailApp(prevDetail);
      toast.error(
        "Không rút được đơn",
        err?.response?.data?.message || "Thao tác đã được hoàn tác. Thử lại sau.",
      );
    } finally {
      setWithdrawLoading(false);
    }
  };

  const filteredApplications = useMemo(() => {
    if (!searchKeyword.trim()) return applications;
    const term = searchKeyword.trim().toLowerCase();
    return applications.filter((app) => {
      const title = (app.jobPost?.title || app.jobTitle || "").toLowerCase();
      const company = getCompanyDisplayName(app).toLowerCase();
      return title.includes(term) || company.includes(term);
    });
  }, [applications, searchKeyword]);

  const buildHistory = (app) => {
    const raw = Array.isArray(app?.statusHistories)
      ? app.statusHistories
      : Array.isArray(app?.statusHistory)
        ? app.statusHistory
        : [];
    const list = raw.map((h) => ({
      status: h.applicationStatus || h.status || h.newStatus,
      timestamp: formatShortTimestamp(h.changedAt || h.createdAt),
      note: h.note,
    }));
    if (!list.some((h) => h.status === "APPLIED") && (app?.appliedAt || app?.createdAt)) {
      list.push({
        status: "APPLIED",
        timestamp: formatShortTimestamp(app.appliedAt || app.createdAt),
      });
    }
    return list;
  };

  return (
    <div className="min-h-screen bg-mist text-ink flex flex-col font-sans">
      <AppHeader />

      <main className="flex-1 max-w-page w-full mx-auto px-4 md:px-6 xl:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          <div className="w-full lg:w-64 shrink-0">
            <ProfileSidebar />
          </div>

          <div className="flex-1 min-w-0 w-full space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1">
                <h1 className="text-[28px] leading-[1.25] font-bold text-ink">
                  Đơn của tôi
                </h1>
                <p className="text-[14px] text-ink-soft">
                  Theo dõi trạng thái xét duyệt từng bước và xem lại bản CV đã nộp.
                </p>
              </div>

              <div className="relative w-full sm:w-64">
                <Search
                  className="w-4 h-4 text-ink-faint absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  placeholder="Tìm theo vị trí hoặc công ty..."
                  aria-label="Tìm đơn ứng tuyển"
                  className="w-full h-10 pl-9 pr-3 rounded-control border border-line-strong bg-surface text-[13px] text-ink placeholder:text-ink-faint focus:outline-none focus:border-petrol-600"
                />
              </div>
            </div>

            <Tabs
              value={selectedStatus}
              onChange={setSelectedStatus}
              items={FILTER_TABS}
            />

            {loading ? (
              <Panel className="divide-y divide-line overflow-hidden">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="p-4 h-16 animate-pulse bg-surface" />
                ))}
              </Panel>
            ) : error ? (
              <EmptyState
                title={error}
                description="Kết nối máy chủ bị gián đoạn. Thử tải lại."
                actionLabel="Thử lại"
                onAction={fetchApplications}
              />
            ) : filteredApplications.length === 0 ? (
              <EmptyState
                title="Chưa có đơn ứng tuyển nào."
                description={
                  selectedStatus !== "ALL" || searchKeyword
                    ? "Thử bỏ bớt bộ lọc để xem toàn bộ đơn của bạn."
                    : "Bắt đầu tìm việc IT phù hợp và nộp hồ sơ để theo dõi tại đây."
                }
                actionLabel={
                  selectedStatus !== "ALL" || searchKeyword
                    ? "Xem tất cả đơn"
                    : "Tìm việc làm"
                }
                onAction={() => {
                  if (selectedStatus !== "ALL" || searchKeyword) {
                    setSelectedStatus("ALL");
                    setSearchKeyword("");
                  } else {
                    window.location.href = "/jobs";
                  }
                }}
              />
            ) : (
              <>
                {/* Bảng trên desktop */}
                <Panel className="hidden md:block overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-line bg-mist text-[13px] font-semibold text-ink-soft">
                          <th className="py-3 px-4">Vị trí · Công ty</th>
                          <th className="py-3 px-4">Ngày nộp</th>
                          <th className="py-3 px-4">Trạng thái</th>
                          <th className="py-3 px-4 text-right">Cập nhật gần nhất</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line text-[14px]">
                        {filteredApplications.map((app) => {
                          const appId = app.applicationId || app.id;
                          const jobTitle =
                            app.jobPost?.title || app.jobTitle || "Vị trí đã ứng tuyển";
                          const companyName = getCompanyDisplayName(app);
                          const companyLogo =
                            app.companyLogo || app.company?.logo || app.jobPost?.companyLogo;
                          const status = app.applicationStatus || app.status || "APPLIED";
                          const appliedAt = app.appliedAt || app.createdAt;
                          const updatedAt = app.updatedAt || appliedAt;

                          return (
                            <tr
                              key={appId}
                              onClick={() => handleOpenDetail(app)}
                              className="hover:bg-mist cursor-pointer transition-colors"
                            >
                              <td className="py-3.5 px-4">
                                <div className="flex items-center gap-3 min-w-0">
                                  <CompanyLogo
                                    src={companyLogo}
                                    name={companyName}
                                    size={40}
                                  />
                                  <div className="min-w-0">
                                    <p className="font-semibold text-ink truncate max-w-[320px]">
                                      {jobTitle}
                                    </p>
                                    <p className="text-[13px] text-ink-soft truncate max-w-[320px]">
                                      {companyName}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3.5 px-4 font-mono text-[13px] text-ink-soft tabular-nums whitespace-nowrap">
                                {appliedAt ? formatDateVi(appliedAt) : "—"}
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                {status === "WITHDRAWN" ? (
                                  <span className="inline-flex items-center px-2 py-1 rounded-tag border border-line text-[12px] font-medium text-ink-faint">
                                    Đã rút
                                  </span>
                                ) : (
                                  <StatusTrack status={status} variant="compact" />
                                )}
                              </td>
                              <td className="py-3.5 px-4 text-right font-mono text-[12px] text-ink-faint tabular-nums whitespace-nowrap">
                                {updatedAt ? formatShortTimestamp(updatedAt) : "—"}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </Panel>

                {/* Danh sách thẻ dọc trên mobile */}
                <div className="md:hidden space-y-3">
                  {filteredApplications.map((app) => {
                    const appId = app.applicationId || app.id;
                    const jobTitle =
                      app.jobPost?.title || app.jobTitle || "Vị trí đã ứng tuyển";
                    const companyName = getCompanyDisplayName(app);
                    const status = app.applicationStatus || app.status || "APPLIED";
                    const appliedAt = app.appliedAt || app.createdAt;

                    return (
                      <Panel
                        key={appId}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleOpenDetail(app)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            handleOpenDetail(app);
                          }
                        }}
                        className="p-4 space-y-3 hover:border-petrol-600 cursor-pointer transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[15px] font-semibold text-ink line-clamp-2">
                              {jobTitle}
                            </p>
                            <p className="text-[13px] text-ink-soft mt-0.5">
                              {companyName}
                            </p>
                          </div>
                          {status === "WITHDRAWN" ? (
                            <span className="px-2 py-1 rounded-tag border border-line text-[12px] text-ink-faint shrink-0">
                              Đã rút
                            </span>
                          ) : (
                            <StatusTrack status={status} variant="compact" />
                          )}
                        </div>
                        <p className="font-mono text-[12px] text-ink-faint tabular-nums">
                          Nộp ngày {appliedAt ? formatDateVi(appliedAt) : "—"}
                        </p>
                      </Panel>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      </main>

      {/* Drawer / Modal chi tiết đơn ứng tuyển */}
      {detailApp && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Chi tiết đơn ứng tuyển"
        >
          <div
            onClick={() => setDetailApp(null)}
            className="fixed inset-0 bg-ink/30"
          />
          <div className="relative z-10 w-full max-w-[560px] bg-surface border-l border-line shadow-pop h-full flex flex-col overflow-hidden">
            <div className="px-6 py-5 border-b border-line flex items-start justify-between gap-4 shrink-0">
              <div className="min-w-0 space-y-1">
                <h2 className="text-[18px] font-semibold text-ink leading-snug">
                  {detailApp.jobPost?.title || detailApp.jobTitle || "Đơn ứng tuyển"}
                </h2>
                <p className="text-[14px] text-ink-soft">
                  {getCompanyDisplayName(detailApp)}
                </p>
                {detailApp.salary && (
                  <div className="pt-0.5">
                    <Salary value={detailApp.salary} size="sm" />
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setDetailApp(null)}
                aria-label="Đóng chi tiết đơn"
                className="w-9 h-9 rounded-control hover:bg-mist text-ink-soft hover:text-ink flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* StatusTrack full */}
              <div className="space-y-2.5">
                <h3 className="text-[14px] font-semibold text-ink">Tiến độ xét duyệt</h3>
                {(detailApp.applicationStatus || detailApp.status) === "WITHDRAWN" ? (
                  <p className="text-[14px] text-ink-soft">
                    Bạn đã rút đơn ứng tuyển này.
                  </p>
                ) : (
                  <StatusTrack
                    status={detailApp.applicationStatus || detailApp.status || "APPLIED"}
                    history={buildHistory(detailApp)}
                    variant="full"
                  />
                )}
              </div>

              {/* Snapshot CV đã nộp */}
              <div className="space-y-2">
                <h3 className="text-[14px] font-semibold text-ink">CV đã nộp</h3>
                <div className="p-4 rounded-surface bg-mist border border-line flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="w-5 h-5 text-petrol-700 shrink-0" aria-hidden="true" />
                    <span className="text-[14px] font-medium text-ink truncate">
                      {detailApp.cvTitle || detailApp.cvSnapshot?.title || "CV đã đính kèm"}
                    </span>
                  </div>
                  {(detailApp.cvUrl || detailApp.cvSnapshot?.fileUrl) && (
                    <a
                      href={detailApp.cvUrl || detailApp.cvSnapshot?.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[13px] font-medium text-petrol-700 hover:underline shrink-0"
                    >
                      <span>Xem CV</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>

              {detailApp.coverLetter && (
                <div className="space-y-2">
                  <h3 className="text-[14px] font-semibold text-ink">Thư giới thiệu</h3>
                  <p className="p-4 rounded-surface bg-mist border border-line text-[14px] text-ink-soft whitespace-pre-line leading-[1.6]">
                    {detailApp.coverLetter}
                  </p>
                </div>
              )}

              {/* Hành động */}
              <div className="pt-4 border-t border-line flex flex-wrap items-center justify-between gap-3">
                {detailApp.jobId && (
                  <Link
                    to={`/jobs/${detailApp.jobId}`}
                    className="text-[13px] font-medium text-petrol-700 hover:underline"
                  >
                    Xem tin tuyển dụng
                  </Link>
                )}

                <div className="flex items-center gap-2 ml-auto">
                  {["APPLIED", "VIEWED", "REVIEWING"].includes(
                    detailApp.applicationStatus || detailApp.status,
                  ) && (
                    <>
                      <Button
                        variant="secondary"
                        size="sm"
                        loading={remindingId === (detailApp.applicationId || detailApp.id)}
                        disabled={isRemindCooldown(detailApp.lastRemindedAt)}
                        onClick={() =>
                          handleRemindRecruiter(detailApp.applicationId || detailApp.id)
                        }
                      >
                        {isRemindCooldown(detailApp.lastRemindedAt)
                          ? "Đã nhắc gần đây"
                          : "Nhắc nhà tuyển dụng"}
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => setWithdrawApp(detailApp)}
                      >
                        Rút đơn
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal xác nhận rút đơn */}
      {withdrawApp && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Xác nhận rút đơn"
        >
          <div
            onClick={() => !withdrawLoading && setWithdrawApp(null)}
            className="fixed inset-0 bg-ink/35"
          />
          <Panel className="relative z-10 w-full max-w-md p-6 shadow-pop space-y-4">
            <h2 className="text-[18px] font-semibold text-ink">Rút đơn ứng tuyển?</h2>
            <p className="text-[14px] text-ink-soft leading-relaxed">
              Bạn có chắc muốn rút đơn cho vị trí{" "}
              <strong className="text-ink">
                {withdrawApp.jobPost?.title || withdrawApp.jobTitle}
              </strong>
              ? Nhà tuyển dụng sẽ không tiếp tục xét hồ sơ này.
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={withdrawLoading}
                onClick={() => setWithdrawApp(null)}
              >
                Hủy
              </Button>
              <Button
                variant="danger"
                size="sm"
                loading={withdrawLoading}
                onClick={handleConfirmWithdraw}
              >
                Xác nhận rút đơn
              </Button>
            </div>
          </Panel>
        </div>
      )}

      <AppFooter />
    </div>
  );
};

export default MyApplicationsPage;
