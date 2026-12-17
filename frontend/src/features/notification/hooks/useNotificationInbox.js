import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/store/useAuthStore";
import { useNotificationStore } from "@/store/useNotificationStore";
import { toast } from "@/store/useToastStore";
import notificationApi from "@/features/notification/services/notificationApi";
import { resolveNotificationTargetUrl } from "../utils/notificationHelpers";

const PAGE_LIMIT = 10;

export function useNotificationInbox({ path, cacheResults = false, showDeleteToast = false }) {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  const cachedNotifications = cacheResults ? useNotificationStore.getState().notifications : [];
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
  const [items, setItems] = useState(() => cachedNotifications || []);
  const [pagination, setPagination] = useState({
    totalCount: cachedNotifications?.length || 0,
    totalPages: 1,
    currentPage: 1,
    limit: PAGE_LIMIT,
  });
  const [loading, setLoading] = useState(
    !cachedNotifications || cachedNotifications.length === 0
  );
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
        const fetchedItems = Array.isArray(result.items) ? result.items : [];
        setItems(fetchedItems);
        setPagination(
          result.pagination || {
            totalCount: fetchedItems.length,
            totalPages: 1,
            currentPage: targetPage,
            limit: PAGE_LIMIT,
          }
        );

        // Đồng bộ danh sách mới nhất về store chung nếu đang tải tab Tất cả ở trang 1
        if (cacheResults && tab === "ALL" && targetPage === 1 && fetchedItems.length > 0) {
          useNotificationStore.setState({ notifications: fetchedItems });
        }
      } catch (err) {
        if (cacheResults) console.warn("[JobAlertsPage] Lỗi tải thông báo:", err);
        const cached = cacheResults ? useNotificationStore.getState().notifications : [];
        if (cached && cached.length > 0) {
          setItems(cached);
          setPagination({
            totalCount: cached.length,
            totalPages: 1,
            currentPage: 1,
            limit: PAGE_LIMIT,
          });
        } else {
          toast.error(
            "Không thể tải thông báo",
            err.response?.data?.message || "Vui lòng thử lại sau."
          );
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, activeTab, cacheResults]
  );

  useEffect(() => {
    loadNotifications({ targetPage: page, tab: activeTab });
  }, [page, activeTab, loadNotifications]);

  // Tự động chèn thông báo realtime mới vào đầu danh sách khi đang ở trang 1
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
      if (showDeleteToast) toast.success("Đã xóa thông báo", "");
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
    if (targetUrl && targetUrl !== path) {
      navigate(targetUrl);
    }
  };

  return {
    activeTab, page, setPage, items, pagination, loading, refreshing, markingAll, unreadCount, isSocketConnected,
    handleTabChange, handleRefresh, handleMarkAsRead, handleMarkAllAsRead, handleDelete, handleOpenNotification,
    user,
  };
}
