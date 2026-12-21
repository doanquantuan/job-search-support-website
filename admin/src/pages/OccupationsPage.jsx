import { useState, useEffect, useCallback } from "react";
import {
  Plus,
  Search,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  X,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import apiClient from "@/lib/apiClient";

export function OccupationsPage() {
  const [occupations, setOccupations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const [selectedOccupation, setSelectedOccupation] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  const [occModalOpen, setOccModalOpen] = useState(false);
  const [editingOcc, setEditingOcc] = useState(null);
  const [occNameInput, setOccNameInput] = useState("");
  const [occSubmitting, setOccSubmitting] = useState(false);

  const [specModalOpen, setSpecModalOpen] = useState(false);
  const [editingSpec, setEditingSpec] = useState(null);
  const [specNameInput, setSpecNameInput] = useState("");
  const [specSubmitting, setSpecSubmitting] = useState(false);

  const fetchOccupations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.get("/occupations");
      const data = res.data?.data || [];
      setOccupations(data);
      if (data.length > 0) {
        setSelectedOccupation((prev) => {
          if (!prev) return data[0];
          const found = data.find((o) => o.occupationId === prev.occupationId);
          return found || data[0];
        });
      } else {
        setSelectedOccupation(null);
      }
    } catch (err) {
      console.error("Lỗi khi tải danh mục ngành nghề:", err);
      setError(
        err.response?.data?.message ||
        "Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối và thử lại."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOccupations();
  }, [fetchOccupations]);

  const showSuccess = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 3500);
  };

  const handleOpenAddOcc = () => {
    setEditingOcc(null);
    setOccNameInput("");
    setOccModalOpen(true);
  };

  const handleOpenEditOcc = (occ, e) => {
    e.stopPropagation();
    setEditingOcc(occ);
    setOccNameInput(occ.occupationName);
    setOccModalOpen(true);
  };

  const handleSaveOcc = async (e) => {
    e.preventDefault();
    if (!occNameInput.trim()) return;

    setOccSubmitting(true);
    try {
      if (editingOcc) {
        await apiClient.patch(`/occupations/${editingOcc.occupationId}`, {
          occupationName: occNameInput.trim(),
        });
        showSuccess(`Đã cập nhật nhóm "${occNameInput.trim()}".`);
      } else {
        await apiClient.post("/occupations", {
          occupationName: occNameInput.trim(),
        });
        showSuccess(`Đã thêm nhóm "${occNameInput.trim()}".`);
      }
      setOccModalOpen(false);
      fetchOccupations();
    } catch (err) {
      alert(err.response?.data?.message || err.message || "Thao tác thất bại!");
    } finally {
      setOccSubmitting(false);
    }
  };

  const handleDeleteOcc = async (occ, e) => {
    e.stopPropagation();
    if (occ.specializations && occ.specializations.length > 0) {
      alert("Không thể xóa nhóm đang chứa vị trí chuyên môn. Hãy xóa các vị trí con trước!");
      return;
    }
    if (!confirm(`Bạn có chắc muốn xóa nhóm "${occ.occupationName}"?`)) return;

    try {
      await apiClient.delete(`/occupations/${occ.occupationId}`);
      showSuccess("Đã xóa nhóm chuyên môn.");
      fetchOccupations();
    } catch (err) {
      alert(err.response?.data?.message || "Không thể xóa nhóm chuyên môn!");
    }
  };

  const handleOpenAddSpec = () => {
    if (!selectedOccupation) return;
    setEditingSpec(null);
    setSpecNameInput("");
    setSpecModalOpen(true);
  };

  const handleOpenEditSpec = (spec) => {
    setEditingSpec(spec);
    setSpecNameInput(spec.specializationName);
    setSpecModalOpen(true);
  };

  const handleSaveSpec = async (e) => {
    e.preventDefault();
    if (!specNameInput.trim() || !selectedOccupation) return;

    setSpecSubmitting(true);
    try {
      if (editingSpec) {
        await apiClient.patch(`/specializations/${editingSpec.specializationId}`, {
          specializationName: specNameInput.trim(),
          occupationId: selectedOccupation.occupationId,
        });
        showSuccess("Đã cập nhật vị trí chuyên môn.");
      } else {
        await apiClient.post("/specializations", {
          specializationName: specNameInput.trim(),
          occupationId: selectedOccupation.occupationId,
        });
        showSuccess("Đã thêm vị trí chuyên môn mới.");
      }
      setSpecModalOpen(false);
      fetchOccupations();
    } catch (err) {
      alert(err.response?.data?.message || err.message || "Thao tác thất bại!");
    } finally {
      setSpecSubmitting(false);
    }
  };

  const handleDeleteSpec = async (spec) => {
    if (!confirm(`Bạn có chắc muốn xóa vị trí "${spec.specializationName}"?`)) return;

    try {
      await apiClient.delete(`/specializations/${spec.specializationId}`);
      showSuccess("Đã xóa vị trí chuyên môn.");
      fetchOccupations();
    } catch (err) {
      alert(err.response?.data?.message || "Không thể xóa vị trí chuyên môn!");
    }
  };

  const filteredSpecs = (selectedOccupation?.specializations || []).filter((s) =>
    s.specializationName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight uppercase">
          Lĩnh vực & Chuyên môn Công nghệ Thông tin
        </h1>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchOccupations}
            disabled={loading}
            className="h-9 gap-1.5 text-xs shadow-sm"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Làm mới</span>
          </Button>
          <Button size="sm" onClick={handleOpenAddOcc} className="h-9 gap-1.5 text-xs font-semibold shadow-sm">
            <Plus className="h-4 w-4" />
            <span>Thêm nhóm</span>
          </Button>
        </div>
      </div>

      {successMsg && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-[#F0F9F3] border border-[#B7E1C4] text-[#166534] dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300 text-xs font-medium">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1E7B44] dark:text-emerald-400" />
          <span>{successMsg}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between p-3.5 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button variant="outline" size="sm" onClick={fetchOccupations} className="h-7 text-xs">
            Thử lại
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <Card className="md:col-span-5 shadow-sm border-border/80 flex flex-col overflow-hidden">
          <CardHeader className="px-6 py-4 border-b border-border/60 space-y-0">
            <div className="flex items-baseline gap-2">
              <CardTitle className="text-base font-bold text-foreground">
                Nhóm chuyên môn
              </CardTitle>
              <span className="text-[13px] font-medium text-muted-foreground tabular-nums">
                ({occupations.length})
              </span>
            </div>
          </CardHeader>
          <CardContent className="p-0 overflow-y-auto max-h-[600px] flex-1">
            {loading ? (
              <div className="py-12 text-center text-xs text-muted-foreground">
                Đang tải danh mục...
              </div>
            ) : occupations.length === 0 ? (
              <div className="py-12 px-6 text-center text-xs text-muted-foreground">
                Chưa có nhóm chuyên môn nào.
              </div>
            ) : (
              <div className="divide-y divide-border/50">
                {occupations.map((occ) => {
                  const isSelected = selectedOccupation?.occupationId === occ.occupationId;
                  const specCount = occ.specializations?.length || 0;

                  return (
                    <div
                      key={occ.occupationId}
                      onClick={() => setSelectedOccupation(occ)}
                      className={`flex items-center justify-between gap-3 px-6 py-3.5 text-xs cursor-pointer border-l-2 ${
                        isSelected
                          ? "border-primary bg-primary/5 text-primary font-semibold"
                          : "border-transparent hover:bg-muted/20 text-foreground"
                      }`}
                    >
                      <div className="flex items-baseline gap-2 min-w-0">
                        <span className="truncate">{occ.occupationName}</span>
                        <span className="text-[12px] text-muted-foreground tabular-nums shrink-0">
                          ({specCount})
                        </span>
                      </div>

                      <div className="inline-flex items-center gap-3 shrink-0 font-normal">
                        <button
                          type="button"
                          onClick={(e) => handleOpenEditOcc(occ, e)}
                          className="text-xs font-normal text-muted-foreground hover:text-foreground hover:underline"
                        >
                          Sửa
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteOcc(occ, e)}
                          className="text-xs font-normal text-destructive hover:underline"
                        >
                          Xóa
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="md:col-span-7 shadow-sm border-border/80 flex flex-col overflow-hidden">
          <CardHeader className="px-6 py-4 border-b border-border/60 space-y-0">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div className="flex items-baseline gap-2 min-w-0">
                <CardTitle className="text-base font-bold text-foreground truncate">
                  {selectedOccupation ? selectedOccupation.occupationName : "Vị trí chuyên môn"}
                </CardTitle>
                {selectedOccupation && (
                  <span className="text-[13px] font-medium text-muted-foreground tabular-nums shrink-0">
                    ({filteredSpecs.length})
                  </span>
                )}
              </div>

              {selectedOccupation && (
                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 shrink-0">
                  <div className="relative w-full sm:w-52">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Tìm vị trí..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-9 h-9 text-xs"
                    />
                  </div>
                  <Button size="sm" onClick={handleOpenAddSpec} className="h-9 gap-1.5 text-xs font-semibold shrink-0">
                    <Plus className="h-3.5 w-3.5" />
                    <span>Thêm vị trí</span>
                  </Button>
                </div>
              )}
            </div>
          </CardHeader>

          <CardContent className="p-0 overflow-y-auto max-h-[600px] flex-1">
            {!selectedOccupation ? (
              <div className="py-12 px-6 text-center text-xs text-muted-foreground">
                Chọn một nhóm chuyên môn bên trái để xem danh sách vị trí.
              </div>
            ) : filteredSpecs.length === 0 ? (
              <div className="py-12 px-6 text-center text-xs text-muted-foreground">
                Chưa có vị trí chuyên môn nào phù hợp.
              </div>
            ) : (
              <div className="divide-y divide-border/50">
                {filteredSpecs.map((spec) => (
                  <div
                    key={spec.specializationId}
                    className="flex items-center justify-between gap-3 px-6 py-3.5 hover:bg-muted/20 text-xs"
                  >
                    <span className="font-medium text-foreground truncate">
                      {spec.specializationName}
                    </span>

                    <div className="inline-flex items-center gap-4 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleOpenEditSpec(spec)}
                        className="text-xs font-normal text-primary hover:underline"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSpec(spec)}
                        className="text-xs font-normal text-destructive hover:underline"
                      >
                        Xóa
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {occModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#152329]/50"
          onClick={() => !occSubmitting && setOccModalOpen(false)}
        >
          <Card
            className="w-full max-w-sm shadow-lg border-border overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <CardHeader className="px-6 py-4 border-b border-border/60 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base font-bold text-foreground">
                {editingOcc ? "Sửa nhóm chuyên môn" : "Thêm nhóm chuyên môn"}
              </CardTitle>
              <button
                type="button"
                disabled={occSubmitting}
                onClick={() => setOccModalOpen(false)}
                aria-label="Đóng"
                className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </CardHeader>
            <form onSubmit={handleSaveOcc}>
              <CardContent className="px-6 py-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground block">
                    Tên nhóm chuyên môn
                  </label>
                  <Input
                    required
                    placeholder="VD: Phát triển phần mềm"
                    value={occNameInput}
                    onChange={(e) => setOccNameInput(e.target.value)}
                    className="h-9 text-xs"
                    autoFocus
                  />
                </div>
              </CardContent>
              <div className="px-6 py-3.5 border-t border-border/60 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={occSubmitting}
                  onClick={() => setOccModalOpen(false)}
                  className="h-9 text-xs"
                >
                  Hủy
                </Button>
                <Button type="submit" size="sm" disabled={occSubmitting} className="h-9 text-xs font-semibold">
                  {occSubmitting ? "Đang lưu..." : "Lưu"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {specModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#152329]/50"
          onClick={() => !specSubmitting && setSpecModalOpen(false)}
        >
          <Card
            className="w-full max-w-sm shadow-lg border-border overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <CardHeader className="px-6 py-4 border-b border-border/60 flex flex-row items-start justify-between gap-3 space-y-0">
              <div className="min-w-0">
                <CardTitle className="text-base font-bold text-foreground">
                  {editingSpec ? "Sửa vị trí chuyên môn" : "Thêm vị trí chuyên môn"}
                </CardTitle>
                <p className="text-[13px] text-muted-foreground truncate mt-0.5">
                  {selectedOccupation?.occupationName}
                </p>
              </div>
              <button
                type="button"
                disabled={specSubmitting}
                onClick={() => setSpecModalOpen(false)}
                aria-label="Đóng"
                className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </CardHeader>
            <form onSubmit={handleSaveSpec}>
              <CardContent className="px-6 py-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground block">
                    Tên vị trí chuyên môn
                  </label>
                  <Input
                    required
                    placeholder="VD: Lập trình Frontend"
                    value={specNameInput}
                    onChange={(e) => setSpecNameInput(e.target.value)}
                    className="h-9 text-xs"
                    autoFocus
                  />
                </div>
              </CardContent>
              <div className="px-6 py-3.5 border-t border-border/60 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={specSubmitting}
                  onClick={() => setSpecModalOpen(false)}
                  className="h-9 text-xs"
                >
                  Hủy
                </Button>
                <Button type="submit" size="sm" disabled={specSubmitting} className="h-9 text-xs font-semibold">
                  {specSubmitting ? "Đang lưu..." : "Lưu"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}

export default OccupationsPage;
