import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Check,
  CheckCheck,
  Trash2,
  RefreshCw,
  Inbox,
  ExternalLink,
} from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { useNotificationStore } from "@/store/useNotificationStore";
import { toast } from "@/store/useToastStore";
import notificationApi from "@/features/notification/services/notificationApi";
import {
  formatRelativeTime,
  getNotificationVisualMeta,
  resolveNotificationTargetUrl,
} from "@/features/notification/utils/notificationHelpers";
import { FilterTabs } from "@/components/common/FilterTabs";
import { Pagination } from "@/components/common/Pagination";

const PAGE_LIMIT = 10;

export const RecruiterNotificationsPage = () => {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  const unreadCount = useNotificationStore((state) => state.unreadCount);
  const isSocketConnected = useNotificationStore(
    (state) => state.isSocketConnected
  );
  const lastRealtimeNotification = useNotificationStore(
    (state) => state.lastRealtimeNotification
  );
  const storeMarkAsRead = useNotificationStore((state) => state.markAsRead);
  const storeMarkAllAsRead = useNotificationStore(
    (state) => state.markAllAsRead
  );
  const storeDeleteNotification = useNotificationStore(
    (state) => state.deleteNotification
  );
  const fetchUnreadCount = useNotificationStore(
    (state) => state.fetchUnreadCount
  );

  const [activeTab, setActiveTab] = useState("ALL");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({
    totalCount: 0,
    totalPages: 1,
    currentPage: 1,
    limit: PAGE_LIMIT,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = useCallback(
    async ({ targetPage = page, tab = activeTab, silent = false } = {}) => {
      if (!silent) setLoading(true);
      else setRefreshing(true);

      try {
        const params = { page: targetPage, limit: PAGE_LIMIT };
        if (tab === "UNREAD") {
          params.isRead = false;
        } else if (tab !== "ALL") {
          params.type = tab;
        }

        const result = await notificationApi.getNotifications(params);
        setItems(result.items);
        setPagination(result.pagination);
      } catch (err) {
        toast.error(
          "Không thể tải thông báo",
          err.response?.data?.message || "Vui lòng thử lại sau."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, activeTab]
  );

  useEffect(() => {
    loadNotifications({ targetPage: page, tab: activeTab });
  }, [page, activeTab, loadNotifications]);

  useEffect(() => {
    if (!lastRealtimeNotification) return;
    const matchesTab =
      activeTab === "ALL" ||
      (activeTab === "UNREAD" && !lastRealtimeNotification.isRead) ||
      activeTab === lastRealtimeNotification.type;

    if (page === 1 && matchesTab) {
      setItems((prev) => {
        if (
          prev.some(
            (n) => n.notificationId === lastRealtimeNotification.notificationId
          )
        ) {
          return prev;
        }
        return [lastRealtimeNotification, ...prev].slice(0, PAGE_LIMIT);
      });
      setPagination((prev) => ({
        ...prev,
        totalCount: prev.totalCount + 1,
      }));
    }
  }, [lastRealtimeNotification, page, activeTab]);

  const handleTabChange = (tabKey) => {
    setActiveTab(tabKey);
    setPage(1);
  };

  const handleRefresh = async () => {
    await Promise.all([
      loadNotifications({ targetPage: page, tab: activeTab, silent: true }),
      fetchUnreadCount(),
    ]);
  };

  const handleMarkAsRead = async (e, notif) => {
    if (e) e.stopPropagation();
    if (notif.isRead) return;

    setItems((prev) => {
      if (activeTab === "UNREAD") {
        return prev.filter((item) => item.notificationId !== notif.notificationId);
      }
      return prev.map((item) =>
        item.notificationId === notif.notificationId
          ? { ...item, isRead: true }
          : item
      );
    });

    await storeMarkAsRead(notif.notificationId);
  };

  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0 || markingAll) return;
    setMarkingAll(true);
    try {
      await storeMarkAllAsRead();
      if (activeTab === "UNREAD") {
        setItems([]);
        setPagination((prev) => ({ ...prev, totalCount: 0, totalPages: 1 }));
      } else {
        setItems((prev) => prev.map((item) => ({ ...item, isRead: true })));
      }
      toast.success("Hoàn tất", "Đã đánh dấu tất cả thông báo là đã đọc.");
    } catch {
      toast.error("Có lỗi xảy ra", "Không thể đánh dấu tất cả thông báo.");
    } finally {
      setMarkingAll(false);
    }
  };

  const handleDelete = async (e, notificationId) => {
    e.stopPropagation();
    setItems((prev) =>
      prev.filter((item) => item.notificationId !== notificationId)
    );
    setPagination((prev) => ({
      ...prev,
      totalCount: Math.max(0, prev.totalCount - 1),
    }));

    try {
      await storeDeleteNotification(notificationId);
      toast.success("Đã xóa thông báo", "");
    } catch {
      toast.error("Không thể xóa thông báo", "Vui lòng thử lại sau.");
      loadNotifications({ targetPage: page, tab: activeTab, silent: true });
    }
  };

  const handleOpenNotification = async (notif) => {
    if (!notif.isRead) {
      await handleMarkAsRead(null, notif);
    }
    const targetUrl = resolveNotificationTargetUrl(notif, user?.role);
    if (targetUrl && targetUrl !== "/recruiter/notifications") {
      navigate(targetUrl);
    }
  };

  const filterTabs = [
    { id: "ALL", label: "Tất cả" },
    { id: "UNREAD", label: "Chưa đọc", count: unreadCount > 0 ? unreadCount : undefined },
    { id: "APPLICATION", label: "Ứng tuyển" },
    { id: "COMPANY", label: "Công ty & Xác thực" },
    { id: "JOB", label: "Tin tuyển dụng" },
    { id: "SYSTEM", label: "Hệ thống" },
  ];

  return (
    <div className="space-y-5 pb-12">
      {/* Header Bar */}
      <div className="bg-white rounded-[4px] border border-[#D5E2E7] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-[22px] leading-[28px] font-bold text-[#152329] tracking-tight">
              Trung tâm thông báo
            </h1>
            <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#152329]">
              <span
                className={`w-2 h-2 rounded-full ${
                  isSocketConnected ? "bg-[#1E7B44]" : "bg-slate-400"
                }`}
              />
              <span>{isSocketConnected ? "Đang kết nối trực tuyến" : "Đang kết nối lại"}</span>
            </span>
          </div>
          <p className="text-[13px] text-[#6A7C85] mt-1">
            Theo dõi trực tiếp kết quả xác thực công ty, hồ sơ ứng viên mới nộp và cập nhật tin tuyển dụng.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="h-9 px-3.5 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] hover:text-[#005F78] text-[13px] font-semibold text-[#465860] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            <span>Làm mới</span>
          </button>

          <button
            type="button"
            onClick={handleMarkAllAsRead}
            disabled={unreadCount === 0 || markingAll}
            className="h-9 px-3.5 rounded-[4px] bg-[#005F78] hover:bg-[#004457] disabled:opacity-50 text-white text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Đánh dấu tất cả đã đọc</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="bg-white rounded-[4px] border border-[#D5E2E7] p-3">
        <FilterTabs
          tabs={filterTabs}
          activeTab={activeTab}
          onTabChange={handleTabChange}
        />
      </div>

      {/* Notification List */}
      <div className="bg-white rounded-[4px] border border-[#D5E2E7] overflow-hidden">
        {loading ? (
          <div className="p-5 space-y-3">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="flex items-start gap-3.5 p-3 rounded-[4px] bg-[#FAFBFD] animate-pulse"
              >
                <div className="w-9 h-9 rounded-[4px] bg-slate-200 shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 bg-slate-200 rounded-[4px] w-1/3" />
                  <div className="h-3 bg-slate-100 rounded-[4px] w-3/4" />
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="py-14 px-6 flex flex-col items-center justify-center text-center">
            <Inbox className="w-8 h-8 text-[#94A3B8] mb-3" />
            <h3 className="text-[16px] font-semibold text-[#152329]">
              {activeTab === "UNREAD"
                ? "Bạn đã đọc hết thông báo"
                : "Chưa có thông báo nào trong mục này"}
            </h3>
            <p className="text-[13px] text-[#6A7C85] max-w-md mt-1">
              Khi có ứng viên nộp hồ sơ, rút đơn hoặc quản trị viên cập nhật trạng thái xác thực công ty, thông báo sẽ hiển thị tại đây.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E5E9F0]">
            {items.map((notif) => {
              const { label, Icon } = getNotificationVisualMeta(notif);
              const targetUrl = resolveNotificationTargetUrl(notif, user?.role);
              const hasNavTarget =
                Boolean(targetUrl) && targetUrl !== "/recruiter/notifications";

              return (
                <div
                  key={notif.notificationId}
                  onClick={() => handleOpenNotification(notif)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleOpenNotification(notif);
                    }
                  }}
                  className={`group p-4 sm:p-5 flex items-start gap-3.5 transition-colors cursor-pointer ${
                    notif.isRead
                      ? "bg-white hover:bg-[#FAFBFD]"
                      : "bg-[#EFF6F8]/45 hover:bg-[#EFF6F8]/75"
                  }`}
                >
                  <div className="w-9 h-9 rounded-[4px] bg-[#F7FAFB] border border-[#D5E2E7] text-[#005F78] flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-4 h-4" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-[4px] bg-[#F7FAFB] border border-[#D5E2E7] text-[11px] font-medium text-[#465860]">
                        {label}
                      </span>
                      {!notif.isRead && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#005F78]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#005F78]" />
                          <span>Mới</span>
                        </span>
                      )}
                      <span
                        className="text-[12px] text-[#6A7C85] ml-auto tabular-nums"
                        title={
                          notif.createdAt
                            ? new Date(notif.createdAt).toLocaleString("vi-VN")
                            : ""
                        }
                      >
                        {formatRelativeTime(notif.createdAt)}
                      </span>
                    </div>

                    <h3
                      className={`text-[14px] mt-1.5 leading-snug ${
                        notif.isRead
                          ? "font-medium text-[#152329]"
                          : "font-semibold text-[#152329]"
                      }`}
                    >
                      {notif.title}
                    </h3>

                    <p className="text-[13px] text-[#465860] mt-1 leading-relaxed whitespace-pre-line">
                      {notif.content}
                    </p>

                    <div className="flex items-center justify-between gap-2 mt-3">
                      {hasNavTarget ? (
                        <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#005F78] group-hover:text-[#D98218] transition-colors">
                          <span>Xem chi tiết</span>
                          <ExternalLink className="w-3 h-3" />
                        </span>
                      ) : (
                        <span />
                      )}

                      <div className="flex items-center gap-1.5">
                        {!notif.isRead && (
                          <button
                            type="button"
                            onClick={(e) => handleMarkAsRead(e, notif)}
                            className="h-7 px-2.5 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] text-[#005F78] text-[12px] font-medium inline-flex items-center gap-1 transition-colors cursor-pointer"
                            title="Đánh dấu đã đọc"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Đã đọc</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => handleDelete(e, notif.notificationId)}
                          className="h-7 px-2.5 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#C83E2B] text-[#6A7C85] hover:text-[#C83E2B] text-[12px] font-medium inline-flex items-center gap-1 transition-colors cursor-pointer"
                          title="Xóa thông báo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Xóa</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {!loading && pagination.totalPages > 1 && (
          <div className="px-5 py-3.5 border-t border-[#E5E9F0] bg-[#FAFBFD] flex flex-wrap items-center justify-between gap-3">
            <span className="text-[12px] text-[#6A7C85] tabular-nums">
              Trang <strong className="text-[#152329]">{pagination.currentPage}</strong> /{" "}
              {pagination.totalPages} ({pagination.totalCount} thông báo)
            </span>
            <Pagination
              currentPage={page}
              totalPages={pagination.totalPages}
              onPageChange={(p) => setPage(p)}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default RecruiterNotificationsPage;
