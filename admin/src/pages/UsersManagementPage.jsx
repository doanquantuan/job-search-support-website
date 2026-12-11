import React, { useState, useEffect, useCallback } from "react";
import {
  Users,
  Search,
  Filter,
  Shield,
  Lock,
  Unlock,
  CheckCircle2,
  XCircle,
  Mail,
  Calendar,
  AlertCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Eye,
  Building2,
  GraduationCap,
  Briefcase,
  FileText,
  MapPin,
  Phone,
  ExternalLink,
  Award,
  Download,
  X,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import apiClient from "@/lib/apiClient";
import { formatDate, exportToCSV } from "@/lib/utils";

export function UsersManagementPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters & Pagination
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    totalItems: 0,
    totalPages: 1,
  });

  // Action states (Khóa/Mở khóa)
  const [selectedUser, setSelectedUser] = useState(null);
  const [actionType, setActionType] = useState(null); // 'BLOCK' | 'UNBLOCK'
  const [blockReason, setBlockReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [actionMessage, setActionMessage] = useState(null);

  // View user detail modal state
  const [detailUser, setDetailUser] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailData, setDetailData] = useState(null);

  const handleOpenUserDetail = async (user) => {
    setDetailUser(user);
    setDetailLoading(true);
    setDetailData(null);
    try {
      const res = await apiClient.get(`/admin/users/${user.id}`);
      setDetailData(res.data?.data || null);
    } catch (err) {
      console.error("Lỗi khi tải chi tiết hồ sơ người dùng:", err);
    } finally {
      setDetailLoading(false);
    }
  };

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPagination((p) => ({ ...p, page: 1 }));
    }, 400);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Fetch Users from Real Backend
  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
      };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (roleFilter !== "ALL") params.role = roleFilter;
      if (statusFilter !== "ALL") params.status = statusFilter;

      const res = await apiClient.get("/admin/users", { params });
      const responseData = res.data?.data;

      if (responseData) {
        setUsers(responseData.data || []);
        if (responseData.pagination) {
          setPagination((prev) => ({
            ...prev,
            totalItems: responseData.pagination.totalItems || 0,
            totalPages: responseData.pagination.totalPages || 1,
            page: responseData.pagination.currentPage || prev.page,
          }));
        }
      }
    } catch (err) {
      console.error("Lỗi khi tải danh sách người dùng:", err);
      setError(
        err.response?.data?.message ||
        "Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối và thử lại."
      );
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, debouncedSearch, roleFilter, statusFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Handle status update (Khóa / Mở khóa)
  const handleConfirmStatusChange = async (e) => {
    e.preventDefault();
    if (!selectedUser || !actionType) return;

    if (actionType === "BLOCK" && !blockReason.trim()) {
      alert("Vui lòng nhập lý do khóa tài khoản!");
      return;
    }

    setSubmitting(true);
    try {
      const newStatus = actionType === "BLOCK" ? "BLOCKED" : "ACTIVE";
      const payload = {
        status: newStatus,
        reason: actionType === "BLOCK" ? blockReason.trim() : undefined,
      };

      const res = await apiClient.patch(`/admin/users/${selectedUser.id}/status`, payload);

      setActionMessage({
        type: "success",
        text: res.data?.message || `Đã ${actionType === "BLOCK" ? "khóa" : "mở khóa"} người dùng thành công!`,
      });

      // Update local state
      setUsers((prev) =>
        prev.map((u) =>
          u.id === selectedUser.id
            ? { ...u, status: newStatus, blockReason: payload.reason }
            : u
        )
      );

      // Close modal
      setSelectedUser(null);
      setActionType(null);
      setBlockReason("");

      // Clear toast after 3s
      setTimeout(() => setActionMessage(null), 3500);
    } catch (err) {
      alert(err.response?.data?.message || err.message || "Thao tác thất bại!");
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCSV = () => {
    if (!users || users.length === 0) {
      alert("Không có dữ liệu người dùng để xuất!");
      return;
    }
    const exportData = users.map((u) => ({
      fullName: u.fullName || "---",
      email: u.email || "---",
      phone: u.phone || "---",
      role: u.role === "RECRUITER" ? "Nhà tuyển dụng" : u.role === "JOB_SEEKER" ? "Ứng viên" : u.role,
      status: u.status === "ACTIVE" ? "Đang hoạt động" : u.status === "BLOCKED" ? "Đã bị khóa" : u.status,
      createdAt: formatDate(u.createdAt),
    }));

    exportToCSV(exportData, `danh-sach-nguoi-dung-${new Date().toISOString().slice(0, 10)}`, [
      { key: "fullName", label: "Họ và tên" },
      { key: "email", label: "Email" },
      { key: "phone", label: "Số điện thoại" },
      { key: "role", label: "Vai trò" },
      { key: "status", label: "Trạng thái" },
      { key: "createdAt", label: "Ngày tham gia" },
    ]);
  };

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Quản lý người dùng</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Quản lý tài khoản ứng viên và nhà tuyển dụng trên hệ thống
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            disabled={loading || users.length === 0}
            className="h-9 gap-1.5 text-xs shadow-xs"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Xuất CSV</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchUsers}
            disabled={loading}
            className="h-9 gap-1.5 text-xs shadow-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Làm mới</span>
          </Button>
        </div>
      </div>

      {/* Action Notification */}
      {actionMessage && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-[#F0F9F3] border border-[#B7E1C4] text-[#166534] dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300 text-xs font-medium">
          <CheckCircle2 className="h-4 w-4 text-[#1E7B44] dark:text-emerald-400 shrink-0" />
          <span>{actionMessage.text}</span>
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div className="flex items-center justify-between p-3.5 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button variant="outline" size="sm" onClick={fetchUsers} className="h-7 text-xs">
            Thử lại
          </Button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <Card className="shadow-xs border-border/80">
        <CardContent className="p-3.5 sm:p-4">
          <div className="flex flex-col md:flex-row gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Tìm kiếm theo họ tên, email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 h-9 text-xs"
              />
            </div>

            {/* Role Filter */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground font-medium shrink-0">Vai trò:</span>
              <div className="flex items-center gap-1 bg-card p-1 rounded-lg border border-border text-xs">
                {[
                  { key: "ALL", label: "Tất cả" },
                  { key: "JOB_SEEKER", label: "Ứng viên" },
                  { key: "RECRUITER", label: "Nhà tuyển dụng" },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setRoleFilter(item.key);
                      setPagination((p) => ({ ...p, page: 1 }));
                    }}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      roleFilter === item.key
                        ? "bg-primary text-primary-foreground font-semibold"
                        : "text-foreground/80 hover:bg-muted/50 hover:text-foreground"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Status Filter */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground font-medium shrink-0">Trạng thái:</span>
              <div className="flex items-center gap-1 bg-card p-1 rounded-lg border border-border text-xs">
                {[
                  { key: "ALL", label: "Tất cả" },
                  { key: "ACTIVE", label: "Hoạt động" },
                  { key: "BLOCKED", label: "Đã khóa" },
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

      {/* Users Table */}
      <Card className="shadow-xs border-border/80 overflow-hidden">
        <CardHeader className="p-4 border-b border-border/60 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-semibold">
              Danh sách tài khoản ({pagination.totalItems})
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              Hiển thị trang {pagination.page} / {pagination.totalPages}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="text-xs font-semibold">Người dùng</TableHead>
                <TableHead className="text-xs font-semibold">Vai trò</TableHead>
                <TableHead className="text-xs font-semibold">Trạng thái</TableHead>
                <TableHead className="text-xs font-semibold">Xác thực</TableHead>
                <TableHead className="text-xs font-semibold">Ngày tham gia</TableHead>
                <TableHead className="text-xs font-semibold text-center w-[176px]">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-40 text-center">
                    <div className="flex flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
                      <RefreshCw className="h-5 w-5 animate-spin text-primary" />
                      <span>Đang tải danh sách người dùng...</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-xs text-muted-foreground">
                    Không tìm thấy người dùng nào phù hợp với bộ lọc hiện tại.
                  </TableCell>
                </TableRow>
              ) : (
                users.map((u) => (
                  <TableRow key={u.id} className="hover:bg-muted/30">
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <Avatar className="h-8 w-8 rounded-lg border border-border">
                          <AvatarImage src={u.avatar} />
                          <AvatarFallback className="rounded-lg text-xs font-semibold bg-primary/10 text-primary">
                            {u.fullName?.slice(0, 2).toUpperCase() || "US"}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                            <span>{u.fullName}</span>
                          </div>
                          <div className="text-[12px] text-muted-foreground flex items-center gap-1">
                            <Mail className="h-3 w-3" />
                            <span>{u.email}</span>
                          </div>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      {u.role === "RECRUITER" ? (
                        <Badge variant="info" className="text-[12px] font-medium">
                          Nhà tuyển dụng
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[12px] text-foreground/80 border-border font-medium">
                          Ứng viên
                        </Badge>
                      )}
                    </TableCell>

                    <TableCell>
                      {u.status === "ACTIVE" ? (
                        <Badge variant="success" className="text-[12px] gap-1.5">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#1E7B44] dark:bg-emerald-400" />
                          Hoạt động
                        </Badge>
                      ) : (
                        <div className="space-y-0.5">
                          <Badge variant="destructive" className="text-[12px] gap-1">
                            <Lock className="h-3 w-3" />
                            Đã khóa
                          </Badge>
                          {u.blockReason && (
                            <p className="text-[12px] text-destructive max-w-[160px] truncate" title={u.blockReason}>
                              Lý do: {u.blockReason}
                            </p>
                          )}
                        </div>
                      )}
                    </TableCell>

                    <TableCell>
                      {u.isVerified ? (
                        <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#1E7B44] dark:text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Đã xác thực
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[12px] font-medium text-muted-foreground">
                          <XCircle className="h-3.5 w-3.5 text-muted-foreground" />
                          Chưa
                        </span>
                      )}
                    </TableCell>

                    <TableCell className="text-xs text-muted-foreground tabular-nums">
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        <span>{formatDate(u.createdAt)}</span>
                      </div>
                    </TableCell>

                    <TableCell className="text-center whitespace-nowrap">
                      <div className="inline-flex items-center justify-center gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenUserDetail(u)}
                          className="h-8 px-2.5 text-xs hover:bg-muted gap-1 text-foreground/80 hover:text-foreground"
                          title="Xem hồ sơ chi tiết"
                        >
                          <Eye className="h-3.5 w-3.5 text-primary" />
                          <span>Chi tiết</span>
                        </Button>
                        {u.status === "ACTIVE" ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedUser(u);
                              setActionType("BLOCK");
                              setBlockReason("");
                            }}
                            className="h-8 px-2.5 text-xs text-destructive hover:text-destructive hover:bg-destructive/10 gap-1"
                          >
                            <Lock className="h-3.5 w-3.5" />
                            <span>Khóa</span>
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedUser(u);
                              setActionType("UNBLOCK");
                            }}
                            className="h-8 px-2.5 text-xs text-[#1E7B44] dark:text-emerald-400 hover:bg-[#F0F9F3] dark:hover:bg-emerald-950/50 gap-1"
                          >
                            <Unlock className="h-3.5 w-3.5" />
                            <span>Mở khóa</span>
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          {/* Pagination Controls */}
          {pagination.totalPages > 1 && (
            <div className="p-3 border-t border-border/60 flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                Trang {pagination.page} trên tổng {pagination.totalPages} trang ({pagination.totalItems} kết quả)
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pagination.page <= 1 || loading}
                  onClick={() => setPagination((p) => ({ ...p, page: p.page - 1 }))}
                  className="h-7 w-7 p-0"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pagination.page >= pagination.totalPages || loading}
                  onClick={() => setPagination((p) => ({ ...p, page: p.page + 1 }))}
                  className="h-7 w-7 p-0"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Block / Unblock Modal Dialog */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#152329]/50">
          <Card className="w-full max-w-md shadow-lg border-border">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                {actionType === "BLOCK" ? (
                  <div className="p-2 rounded-lg bg-destructive/10 text-destructive">
                    <Lock className="h-5 w-5" />
                  </div>
                ) : (
                  <div className="p-2 rounded-lg bg-[#F0F9F3] border border-[#B7E1C4] text-[#1E7B44] dark:bg-emerald-500/10 dark:border-emerald-800 dark:text-emerald-400">
                    <Unlock className="h-5 w-5" />
                  </div>
                )}
                <div>
                  <CardTitle className="text-sm font-semibold">
                    {actionType === "BLOCK" ? "Khóa tài khoản người dùng" : "Mở khóa tài khoản"}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Người dùng: <span className="font-semibold text-foreground">{selectedUser.fullName}</span> ({selectedUser.email})
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <form onSubmit={handleConfirmStatusChange}>
              <CardContent className="space-y-3 pt-0">
                {actionType === "BLOCK" ? (
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold block">
                      Lý do khóa tài khoản <span className="text-destructive">*</span>
                    </label>
                    <textarea
                      required
                      placeholder="VD: Vi phạm điều khoản đăng tin spam, nộp CV giả mạo..."
                      value={blockReason}
                      onChange={(e) => setBlockReason(e.target.value)}
                      className="w-full min-h-[80px] p-2.5 text-[13px] rounded-md bg-card border border-border focus:outline-none focus:border-primary"
                    />
                    <p className="text-[12px] text-muted-foreground">
                      Tài khoản bị khóa sẽ bị đăng xuất ngay và không thể đăng nhập vào hệ thống.
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Bạn có chắc chắn muốn mở khóa cho tài khoản này? Người dùng sẽ được phép đăng nhập lại bình thường.
                  </p>
                )}
              </CardContent>
              <div className="p-4 bg-muted/30 border-t border-border flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={submitting}
                  onClick={() => {
                    setSelectedUser(null);
                    setActionType(null);
                  }}
                  className="h-8 text-xs"
                >
                  Hủy bỏ
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={submitting}
                  variant={actionType === "BLOCK" ? "destructive" : "default"}
                  className="h-8 text-xs font-semibold gap-1.5"
                >
                  {submitting && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                  <span>{actionType === "BLOCK" ? "Xác nhận khóa" : "Xác nhận mở khóa"}</span>
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
      {/* User Detail Modal Dialog */}
      {detailUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#152329]/50">
          <Card className="w-full max-w-2xl max-h-[90vh] flex flex-col shadow-lg border-border overflow-hidden">
            <CardHeader className="pb-3 border-b border-border/70 flex flex-row items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <Avatar className="h-11 w-11 border border-border">
                  <AvatarImage src={detailUser.avatar} />
                  <AvatarFallback className="text-sm font-semibold bg-primary/10 text-primary">
                    {detailUser.fullName ? detailUser.fullName.slice(0, 2).toUpperCase() : "U"}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <CardTitle className="text-base font-semibold text-foreground">
                      {detailUser.fullName}
                    </CardTitle>
                    {detailUser.role === "RECRUITER" ? (
                      <Badge variant="warning" className="text-[12px]">
                        Nhà tuyển dụng
                      </Badge>
                    ) : (
                      <Badge variant="info" className="text-[12px]">
                        Ứng viên
                      </Badge>
                    )}
                    {detailUser.status === "ACTIVE" ? (
                      <Badge variant="success" className="text-[12px] gap-1.5">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#1E7B44] dark:bg-emerald-400" />
                        Đang hoạt động
                      </Badge>
                    ) : (
                      <Badge variant="destructive" className="text-[12px] gap-1">
                        <Lock className="h-3 w-3" />
                        Bị khóa
                      </Badge>
                    )}
                  </div>
                  <CardDescription className="text-xs text-muted-foreground mt-0.5 tabular-nums">
                    {detailUser.email} • ID: {detailUser.id.slice(0, 8)}...
                  </CardDescription>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setDetailUser(null)}
                aria-label="Đóng"
                className="h-8 w-8 p-0 rounded-md text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>

            <CardContent className="p-4 overflow-y-auto space-y-4 text-xs">
              {detailLoading ? (
                <div className="py-16 flex flex-col items-center justify-center gap-2 text-muted-foreground">
                  <RefreshCw className="h-6 w-6 animate-spin text-primary" />
                  <span>Đang tải thông tin hồ sơ chi tiết...</span>
                </div>
              ) : (
                <>
                  {/* Basic Contact Info */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3 rounded-lg bg-muted/30 border border-border">
                    <div>
                      <span className="text-[12px] text-muted-foreground block">Số điện thoại:</span>
                      <span className="font-medium text-foreground flex items-center gap-1 mt-0.5 tabular-nums">
                        <Phone className="h-3 w-3 text-muted-foreground" />
                        {detailData?.phone || detailUser.phone || "Chưa cập nhật"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[12px] text-muted-foreground block">Địa chỉ:</span>
                      <span className="font-medium text-foreground flex items-center gap-1 mt-0.5">
                        <MapPin className="h-3 w-3 text-muted-foreground" />
                        {detailData?.jobSeeker?.profile?.address || "Toàn quốc"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[12px] text-muted-foreground block">Ngày tạo tài khoản:</span>
                      <span className="font-medium text-foreground flex items-center gap-1 mt-0.5 tabular-nums">
                        <Calendar className="h-3 w-3 text-muted-foreground" />
                        {formatDate(detailUser.createdAt)}
                      </span>
                    </div>
                  </div>

                  {/* Block notice if blocked */}
                  {detailUser.status === "BLOCKED" && (
                    <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs space-y-1">
                      <div className="font-semibold flex items-center gap-1.5">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>Tài khoản đang bị khóa</span>
                      </div>
                      <p className="text-[12px] pl-5">
                        Lý do: <span className="font-medium">{detailUser.blockReason || "Vi phạm chính sách nền tảng"}</span>
                      </p>
                    </div>
                  )}

                  {/* IF CANDIDATE: Show Skills, Education, Experience, CVs */}
                  {detailUser.role === "JOB_SEEKER" && (
                    <div className="space-y-4">
                      {/* Skills */}
                      {detailData?.jobSeeker?.profile?.skills && detailData.jobSeeker.profile.skills.length > 0 && (
                        <div>
                          <span className="font-semibold text-foreground block mb-1.5">Kỹ năng chuyên môn:</span>
                          <div className="flex flex-wrap gap-1.5">
                            {detailData.jobSeeker.profile.skills.map((s, idx) => (
                              <Badge key={idx} variant="secondary" className="text-xs">
                                {s.skill?.skillName || s.skillName}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Educations */}
                      {detailData?.jobSeeker?.profile?.educations && detailData.jobSeeker.profile.educations.length > 0 && (
                        <div>
                          <span className="font-semibold text-foreground flex items-center gap-1.5 mb-2">
                            <GraduationCap className="h-4 w-4 text-primary" />
                            <span>Học vấn & Bằng cấp</span>
                          </span>
                          <div className="space-y-2">
                            {detailData.jobSeeker.profile.educations.map((edu, idx) => (
                              <div key={idx} className="p-2.5 rounded-md border border-border bg-card">
                                <div className="font-semibold text-foreground">{edu.institution}</div>
                                <div className="text-[12px] text-muted-foreground">{edu.major}</div>
                                {edu.description && <div className="text-[12px] text-muted-foreground mt-1">{edu.description}</div>}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Experiences */}
                      {detailData?.jobSeeker?.profile?.experiences && detailData.jobSeeker.profile.experiences.length > 0 && (
                        <div>
                          <span className="font-semibold text-foreground flex items-center gap-1.5 mb-2">
                            <Briefcase className="h-4 w-4 text-primary" />
                            <span>Kinh nghiệm làm việc</span>
                          </span>
                          <div className="space-y-2">
                            {detailData.jobSeeker.profile.experiences.map((exp, idx) => (
                              <div key={idx} className="p-2.5 rounded-md border border-border bg-card">
                                <div className="font-semibold text-foreground">{exp.position} - {exp.companyName}</div>
                                {exp.description && <div className="text-[12px] text-muted-foreground mt-1">{exp.description}</div>}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* CVs */}
                      {detailData?.jobSeeker?.cvs && detailData.jobSeeker.cvs.length > 0 && (
                        <div>
                          <span className="font-semibold text-foreground flex items-center gap-1.5 mb-2">
                            <FileText className="h-4 w-4 text-primary" />
                            <span>Hồ sơ CV đã tải lên</span>
                          </span>
                          <div className="space-y-2">
                            {detailData.jobSeeker.cvs.map((cv, idx) => (
                              <div key={idx} className="flex items-center justify-between p-2.5 rounded-md border border-border bg-card">
                                <div className="flex items-center gap-2">
                                  <FileText className="h-4 w-4 text-primary shrink-0" />
                                  <div>
                                    <span className="font-medium text-foreground block">{cv.title}</span>
                                    <span className="text-[12px] text-muted-foreground tabular-nums">Tải lên: {formatDate(cv.createdAt)}</span>
                                  </div>
                                </div>
                                {cv.fileUrl && (
                                  <a
                                    href={cv.fileUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-primary text-xs font-medium hover:underline"
                                  >
                                    <ExternalLink className="h-3 w-3" />
                                    <span>Xem file</span>
                                  </a>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* IF RECRUITER: Show Company & Position */}
                  {detailUser.role === "RECRUITER" && (
                    <div className="p-3 rounded-lg border border-border bg-card space-y-2">
                      <div className="font-semibold text-foreground flex items-center gap-1.5">
                        <Building2 className="h-4 w-4 text-primary" />
                        <span>Thông tin Nhà tuyển dụng</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                        <div>
                          <span className="text-muted-foreground block text-[12px]">Vị trí công tác:</span>
                          <span className="font-medium text-foreground">{detailData?.recruiter?.position || "Chuyên viên Tuyển dụng"}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground block text-[12px]">Mã doanh nghiệp:</span>
                          <span className="tabular-nums text-foreground">{detailData?.recruiter?.companyId || "Chưa gắn công ty"}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground block text-[12px]">Trạng thái xác minh:</span>
                          {detailData?.recruiter?.isVerified ? (
                            <Badge variant="success" className="text-[12px]">Đã xác thực</Badge>
                          ) : (
                            <Badge variant="outline" className="text-[12px]">Chờ xác thực</Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </CardContent>

            <div className="p-3 bg-muted/30 border-t border-border flex items-center justify-between shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDetailUser(null)}
                className="h-8 text-xs"
              >
                Đóng
              </Button>
              {detailUser.status === "ACTIVE" ? (
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => {
                    const u = detailUser;
                    setDetailUser(null);
                    setSelectedUser(u);
                    setActionType("BLOCK");
                    setBlockReason("");
                  }}
                  className="h-8 text-xs gap-1.5"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>Khóa tài khoản này</span>
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={() => {
                    const u = detailUser;
                    setDetailUser(null);
                    setSelectedUser(u);
                    setActionType("UNBLOCK");
                  }}
                  className="h-8 text-xs gap-1.5 bg-[#1E7B44] hover:bg-[#166534] text-white"
                >
                  <Unlock className="h-3.5 w-3.5" />
                  <span>Mở khóa tài khoản này</span>
                </Button>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

export default UsersManagementPage;
