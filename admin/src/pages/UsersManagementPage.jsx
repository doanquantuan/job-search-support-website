import { useState, useEffect, useCallback } from "react";
import {
  Search,
  Lock,
  Unlock,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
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
import { ModalBackdrop } from "@/components/ui/modal-backdrop";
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

  const renderRoleBadge = (role) => {
    if (role === "RECRUITER") {
      return (
        <Badge variant="info" className="text-[12px] font-medium">
          Nhà tuyển dụng
        </Badge>
      );
    }
    if (role === "ADMIN") {
      return (
        <Badge variant="warning" className="text-[12px] font-medium">
          Quản trị viên
        </Badge>
      );
    }
    return (
      <Badge variant="outline" className="text-[12px] text-foreground/80 border-border font-medium">
        Người tìm việc
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight uppercase">Quản lý người dùng</h1>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            disabled={loading || users.length === 0}
            className="h-9 gap-1.5 text-xs shadow-sm"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Xuất CSV</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchUsers}
            disabled={loading}
            className="h-9 gap-1.5 text-xs shadow-sm"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Làm mới</span>
          </Button>
        </div>
      </div>

      {actionMessage && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-[#F0F9F3] border border-[#B7E1C4] text-[#166534] dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300 text-xs font-medium">
          <CheckCircle2 className="h-4 w-4 text-[#1E7B44] dark:text-emerald-400 shrink-0" />
          <span>{actionMessage.text}</span>
        </div>
      )}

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

      <Card className="shadow-sm border-border/80 overflow-hidden">
        <CardHeader className="px-6 py-4 border-b border-border/60 space-y-0">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="flex items-baseline gap-2">
              <CardTitle className="text-base font-bold text-foreground">
                Danh sách tài khoản
              </CardTitle>
              <span className="text-[13px] font-medium text-muted-foreground tabular-nums">
                ({pagination.totalItems})
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Tìm theo họ tên, email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 h-9 text-xs"
                />
              </div>

              <select
                aria-label="Lọc theo vai trò"
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value);
                  setPagination((p) => ({ ...p, page: 1 }));
                }}
                className="h-9 border border-input bg-card px-3 text-xs text-foreground shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
              >
                <option value="ALL">Vai trò: Tất cả</option>
                <option value="JOB_SEEKER">Vai trò: Người tìm việc</option>
                <option value="RECRUITER">Vai trò: Nhà tuyển dụng</option>
                <option value="ADMIN">Vai trò: Quản trị viên</option>
              </select>

              <select
                aria-label="Lọc theo trạng thái"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPagination((p) => ({ ...p, page: 1 }));
                }}
                className="h-9 border border-input bg-card px-3 text-xs text-foreground shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
              >
                <option value="ALL">Trạng thái: Tất cả</option>
                <option value="ACTIVE">Trạng thái: Hoạt động</option>
                <option value="BLOCKED">Trạng thái: Đã khóa</option>
              </select>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="px-6 text-[13px] font-semibold text-muted-foreground">
                  Tài khoản
                </TableHead>
                <TableHead className="px-4 text-[13px] font-semibold text-muted-foreground">
                  Vai trò
                </TableHead>
                <TableHead className="px-4 text-[13px] font-semibold text-muted-foreground">
                  Trạng thái
                </TableHead>
                <TableHead className="px-4 text-[13px] font-semibold text-muted-foreground">
                  Ngày tham gia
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
                    Đang tải danh sách tài khoản...
                  </TableCell>
                </TableRow>
              ) : users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center text-xs text-muted-foreground">
                    Không tìm thấy tài khoản nào phù hợp.
                  </TableCell>
                </TableRow>
              ) : (
                users.map((u) => (
                  <TableRow key={u.id} className="hover:bg-muted/20">
                    <TableCell className="px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9 rounded-full border border-border shrink-0">
                          <AvatarImage src={u.avatar} />
                          <AvatarFallback className="text-[12px] font-semibold bg-primary/10 text-primary">
                            {u.fullName?.slice(0, 2).toUpperCase() || "US"}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-foreground truncate">
                            {u.fullName}
                          </div>
                          <div className="text-[13px] text-muted-foreground truncate">
                            {u.email}
                          </div>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="px-4 py-3.5 whitespace-nowrap">
                      {renderRoleBadge(u.role)}
                    </TableCell>

                    <TableCell className="px-4 py-3.5">
                      {u.status === "ACTIVE" ? (
                        <div className="space-y-0.5">
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E7B44] dark:text-emerald-400">
                            <span className="h-2 w-2 rounded-full bg-[#1E7B44] dark:bg-emerald-400" />
                            Hoạt động
                          </span>
                          {!u.isVerified && (
                            <div className="text-[12px] text-muted-foreground">
                              Chưa xác thực email
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-0.5">
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-destructive">
                            <span className="h-2 w-2 rounded-full bg-destructive" />
                            Đã khóa
                          </span>
                          {u.blockReason && (
                            <p
                              className="text-[12px] text-muted-foreground max-w-[200px] truncate"
                              title={u.blockReason}
                            >
                              {u.blockReason}
                            </p>
                          )}
                        </div>
                      )}
                    </TableCell>

                    <TableCell className="px-4 py-3.5 text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                      {formatDate(u.createdAt)}
                    </TableCell>

                    <TableCell className="px-6 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-4">
                        <button
                          type="button"
                          onClick={() => handleOpenUserDetail(u)}
                          className="text-xs font-normal text-primary hover:underline"
                        >
                          Chi tiết
                        </button>
                        {u.status === "ACTIVE" ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedUser(u);
                              setActionType("BLOCK");
                              setBlockReason("");
                            }}
                            className="text-xs font-normal text-destructive hover:underline"
                          >
                            Khóa
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedUser(u);
                              setActionType("UNBLOCK");
                            }}
                            className="text-xs font-normal text-[#1E7B44] dark:text-emerald-400 hover:underline"
                          >
                            Mở khóa
                          </button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          <TablePagination
            pagination={pagination}
            loading={loading}
            onPageChange={(delta) => setPagination((current) => ({ ...current, page: current.page + delta }))}
          >
            Trang {pagination.page} / {pagination.totalPages} ({pagination.totalItems} tài khoản)
          </TablePagination>
        </CardContent>
      </Card>

      {selectedUser && (
        <ModalBackdrop
          onClose={() => {
            if (!submitting) {
              setSelectedUser(null);
              setActionType(null);
            }
          }}
        >
          <Card
            className="w-full max-w-md shadow-lg border-border"
            onClick={(e) => e.stopPropagation()}
          >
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
                      className="w-full min-h-[80px] p-2.5 text-sm rounded-md bg-card border border-border focus:outline-none focus:border-primary"
                    />
                    <p className="text-xs text-muted-foreground">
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
        </ModalBackdrop>
      )}
      {detailUser && (
        <ModalBackdrop onClose={() => setDetailUser(null)}>
          <Card
            className="w-full max-w-xl max-h-[88vh] flex flex-col shadow-lg border-border overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <CardHeader className="px-6 py-4 border-b border-border/60 flex flex-row items-start justify-between gap-4 space-y-0 shrink-0">
              <div className="flex items-center gap-3.5 min-w-0">
                <Avatar className="h-12 w-12 rounded-full border border-border shrink-0">
                  <AvatarImage src={detailUser.avatar} />
                  <AvatarFallback className="text-sm font-semibold bg-primary/10 text-primary">
                    {detailUser.fullName ? detailUser.fullName.slice(0, 2).toUpperCase() : "U"}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <CardTitle className="text-base font-bold text-foreground truncate">
                      {detailUser.fullName}
                    </CardTitle>
                    {renderRoleBadge(detailUser.role)}
                  </div>
                  <p className="text-[13px] text-muted-foreground truncate mt-0.5">
                    {detailUser.email}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailUser(null)}
                aria-label="Đóng"
                className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </CardHeader>

            <CardContent className="px-6 py-5 overflow-y-auto space-y-5 text-xs">
              {detailLoading ? (
                <div className="py-12 text-center text-xs text-muted-foreground">
                  Đang tải thông tin...
                </div>
              ) : (
                <>
                  {detailUser.status === "BLOCKED" && (
                    <div className="rounded-lg bg-destructive/10 border border-destructive/20 px-4 py-3 text-destructive space-y-0.5">
                      <div className="font-semibold">Tài khoản đang bị khóa</div>
                      <p className="text-[13px]">
                        Lý do: {detailUser.blockReason || "Vi phạm chính sách nền tảng"}
                      </p>
                    </div>
                  )}

                  <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
                    <div>
                      <dt className="text-[13px] text-muted-foreground">Trạng thái</dt>
                      <dd className="mt-1 font-semibold">
                        {detailUser.status === "ACTIVE" ? (
                          <span className="inline-flex items-center gap-1.5 text-[#1E7B44] dark:text-emerald-400">
                            <span className="h-2 w-2 rounded-full bg-[#1E7B44] dark:bg-emerald-400" />
                            Đang hoạt động
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-destructive">
                            <span className="h-2 w-2 rounded-full bg-destructive" />
                            Đã khóa
                          </span>
                        )}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-[13px] text-muted-foreground">Xác thực email</dt>
                      <dd className="mt-1 font-medium text-foreground">
                        {detailUser.isVerified ? "Đã xác thực" : "Chưa xác thực"}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-[13px] text-muted-foreground">Số điện thoại</dt>
                      <dd className="mt-1 font-medium text-foreground tabular-nums">
                        {detailData?.phone || detailUser.phone || "Chưa cập nhật"}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-[13px] text-muted-foreground">Ngày tham gia</dt>
                      <dd className="mt-1 font-medium text-foreground tabular-nums">
                        {formatDate(detailUser.createdAt)}
                      </dd>
                    </div>

                    {detailUser.role === "JOB_SEEKER" && (
                      <div className="col-span-2">
                        <dt className="text-[13px] text-muted-foreground">Địa chỉ</dt>
                        <dd className="mt-1 font-medium text-foreground">
                          {detailData?.jobSeeker?.profile?.address || "Chưa cập nhật"}
                        </dd>
                      </div>
                    )}
                  </dl>

                  {detailUser.role === "JOB_SEEKER" && (
                    <>
                      {detailData?.jobSeeker?.profile?.skills?.length > 0 && (
                        <div className="pt-4 border-t border-border/60">
                          <h3 className="text-[13px] font-semibold text-muted-foreground mb-2">
                            Kỹ năng
                          </h3>
                          <div className="flex flex-wrap gap-1.5">
                            {detailData.jobSeeker.profile.skills.map((s, idx) => (
                              <span
                                key={idx}
                                className="px-2.5 py-0.5 rounded-md bg-muted text-foreground text-[13px] font-medium"
                              >
                                {s.skill?.skillName || s.skillName}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {detailData?.jobSeeker?.profile?.experiences?.length > 0 && (
                        <div className="pt-4 border-t border-border/60">
                          <h3 className="text-[13px] font-semibold text-muted-foreground mb-2">
                            Kinh nghiệm làm việc
                          </h3>
                          <div className="divide-y divide-border/50">
                            {detailData.jobSeeker.profile.experiences.map((exp, idx) => (
                              <div key={idx} className="py-2 first:pt-0 last:pb-0">
                                <div className="font-semibold text-foreground">
                                  {exp.position} · {exp.companyName}
                                </div>
                                {exp.description && (
                                  <p className="text-[13px] text-muted-foreground mt-0.5">
                                    {exp.description}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {detailData?.jobSeeker?.profile?.educations?.length > 0 && (
                        <div className="pt-4 border-t border-border/60">
                          <h3 className="text-[13px] font-semibold text-muted-foreground mb-2">
                            Học vấn
                          </h3>
                          <div className="divide-y divide-border/50">
                            {detailData.jobSeeker.profile.educations.map((edu, idx) => (
                              <div key={idx} className="py-2 first:pt-0 last:pb-0">
                                <div className="font-semibold text-foreground">{edu.institution}</div>
                                {edu.major && (
                                  <div className="text-[13px] text-muted-foreground">{edu.major}</div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {detailData?.jobSeeker?.cvs?.length > 0 && (
                        <div className="pt-4 border-t border-border/60">
                          <h3 className="text-[13px] font-semibold text-muted-foreground mb-2">
                            CV đã tải lên
                          </h3>
                          <div className="divide-y divide-border/50">
                            {detailData.jobSeeker.cvs.map((cv, idx) => (
                              <div
                                key={idx}
                                className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                              >
                                <div className="min-w-0">
                                  <div className="font-medium text-foreground truncate">{cv.title}</div>
                                  <div className="text-[12px] text-muted-foreground tabular-nums">
                                    {formatDate(cv.createdAt)}
                                  </div>
                                </div>
                                {cv.fileUrl && (
                                  <a
                                    href={cv.fileUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-xs font-normal text-primary hover:underline shrink-0"
                                  >
                                    Xem CV
                                  </a>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  {detailUser.role === "RECRUITER" && (
                    <div className="pt-4 border-t border-border/60">
                      <h3 className="text-[13px] font-semibold text-muted-foreground mb-3">
                        Thông tin nhà tuyển dụng
                      </h3>
                      <dl className="grid grid-cols-2 gap-x-6 gap-y-3">
                        <div>
                          <dt className="text-[13px] text-muted-foreground">Vị trí công tác</dt>
                          <dd className="mt-1 font-medium text-foreground">
                            {detailData?.recruiter?.position || "Chưa cập nhật"}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[13px] text-muted-foreground">Xác minh doanh nghiệp</dt>
                          <dd className="mt-1 font-medium text-foreground">
                            {detailData?.recruiter?.isVerified ? "Đã xác thực" : "Chờ xác thực"}
                          </dd>
                        </div>
                        {detailData?.recruiter?.companyId && (
                          <div className="col-span-2">
                            <dt className="text-[13px] text-muted-foreground">Mã doanh nghiệp</dt>
                            <dd className="mt-1 font-medium text-foreground tabular-nums">
                              {detailData.recruiter.companyId}
                            </dd>
                          </div>
                        )}
                      </dl>
                    </div>
                  )}
                </>
              )}
            </CardContent>

            <div className="px-6 py-3.5 border-t border-border/60 flex items-center justify-end gap-2.5 shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDetailUser(null)}
                className="h-9 text-xs"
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
                  className="h-9 text-xs font-semibold"
                >
                  Khóa tài khoản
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
                  className="h-9 text-xs font-semibold bg-[#1E7B44] hover:bg-[#166534] text-white"
                >
                  Mở khóa tài khoản
                </Button>
              )}
            </div>
          </Card>
        </ModalBackdrop>
      )}
    </div>
  );
}

export default UsersManagementPage;
