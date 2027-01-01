import { create } from "zustand";
import { applicationApi } from "@/features/job/services/applicationApi";
import { toast } from "@/store/useToastStore";

const isLockedJobStatus = (status) => {
  const normalized = String(status || "").toUpperCase();
  return normalized === "BANNED" || normalized === "AUTO_HIDDEN";
};

const computeMetrics = (list) => ({
  total: list.length,
  applied: list.filter((a) => a.applicationStatus === "APPLIED").length,
  viewed: list.filter((a) => a.applicationStatus === "VIEWED").length,
  reviewing: list.filter((a) => a.applicationStatus === "REVIEWING").length,
  interview: list.filter((a) => a.applicationStatus === "INTERVIEW").length,
  hired: list.filter((a) => a.applicationStatus === "HIRED").length,
  rejected: list.filter((a) => a.applicationStatus === "REJECTED").length,
});

export const useRecruiterApplicantStore = create((set, get) => ({
  // ── State ──
  applications: [],
  selectedJobId: "all",
  viewMode: "kanban", // "kanban" | "table"
  searchKeyword: "",
  selectedApplicant: null,
  isDrawerOpen: false,
  loading: false,
  updatingStatus: false,
  _pendingUpdateCount: 0,
  _latestUpdateSeq: {},

  metrics: {
    total: 0,
    applied: 0,
    viewed: 0,
    reviewing: 0,
    interview: 0,
    hired: 0,
    rejected: 0,
  },

  // ── Actions ──

  fetchApplications: async (jobId) => {
    const targetJobId = jobId !== undefined ? jobId : get().selectedJobId;
    set({ loading: true, selectedJobId: targetJobId });

    try {
      const res = await applicationApi.getJobApplications(targetJobId, {
        limit: 100,
      });

      const rawList = Array.isArray(res) ? res : res.data || [];

      // Chuẩn hóa dữ liệu tương thích 100% giữa Backend Prisma (nested models) và Mock Data
      const list = rawList.map((a) => {
        const u = a.jobSeeker?.user || {};
        const j = a.jobPost || {};
        const latestHist = (a.statusHistories && a.statusHistories[0]) || {};
        return {
          ...a,
          id: a.applicationId || a.id,
          applicationId: a.applicationId || a.id,
          jobId: a.jobId || j.jobId,
          candidateName: a.candidateName || u.fullName || "Ứng viên",
          candidateEmail: a.candidateEmail || u.email || "",
          candidatePhone: a.candidatePhone || u.phone || "",
          avatar: a.avatar || u.avatar || "",
          jobTitle: a.jobTitle || j.title || "Vị trí tuyển dụng",
          jobStatus: a.jobStatus || j.status || null,
          applicationStatus: a.applicationStatus || a.status || "APPLIED",
          lastNote: a.lastNote || latestHist.note || "",
          cvUrl: a.cvUrl || "",
          cvTitle: a.cvTitle || "CV.pdf",
        };
      });

      // Tính toán metrics theo trạng thái
      const metrics = computeMetrics(list);

      set({
        applications: list,
        metrics,
        loading: false,
      });
    } catch (err) {
      console.error("[useRecruiterApplicantStore] Lỗi fetchApplications:", err);
      set({ loading: false });
    }
  },

  setSelectedJobId: (jobId) => {
    set({ selectedJobId: jobId });
    get().fetchApplications(jobId);
  },

  setViewMode: (viewMode) => {
    set({ viewMode });
  },

  setSearchKeyword: (searchKeyword) => {
    set({ searchKeyword });
  },

  openDrawer: async (applicant) => {
    set({ selectedApplicant: applicant, isDrawerOpen: true });

    const jobStatus = applicant.jobStatus || applicant.jobPost?.status;

    // Nếu hồ sơ mới nộp (APPLIED) và tin không bị khóa/tạm ẩn, tự động chuyển sang ĐÃ XEM (VIEWED)
    if (applicant.applicationStatus === "APPLIED" && !isLockedJobStatus(jobStatus)) {
      const appId = applicant.id || applicant.applicationId;
      try {
        await get().updateApplicantStatus(
          appId,
          "VIEWED",
          "",
          null,
          false // silent mode (không hiện toast pop-up cho việc xem)
        );
      } catch {
        // bỏ qua nếu lỗi ngầm
      }
    }
  },

  closeDrawer: () => {
    set({ isDrawerOpen: false });
  },

  updateApplicantStatus: async (
    applicationId,
    newStatus,
    note = "",
    interviewDetails = null,
    showToastFeedback = true
  ) => {
    const prevList = get().applications;
    const target = prevList.find(
      (a) => a.id === applicationId || a.applicationId === applicationId
    );

    if (!target) {
      return;
    }

    const jobStatus = target.jobStatus || target.jobPost?.status;
    if (isLockedJobStatus(jobStatus)) {
      if (showToastFeedback) {
        toast.error(
          "Không thể cập nhật trạng thái",
          "Tin tuyển dụng đang bị khóa hoặc tạm ẩn do vi phạm quy định. Bạn chỉ có thể xem hồ sơ."
        );
      }
      return;
    }

    const seq = (get()._latestUpdateSeq[applicationId] || 0) + 1;
    set((state) => ({
      _pendingUpdateCount: state._pendingUpdateCount + 1,
      updatingStatus: true,
      _latestUpdateSeq: {
        ...state._latestUpdateSeq,
        [applicationId]: seq,
      },
    }));

    // Optimistic UI update
    const updatedItem = {
      ...target,
      applicationStatus: newStatus,
      status: newStatus,
      lastNote: note || target.lastNote,
      interviewDetails: interviewDetails || target.interviewDetails,
      statusHistories: [
        {
          status: newStatus,
          applicationStatus: newStatus,
          changedAt: new Date().toISOString(),
          changedBy: "Nhà tuyển dụng",
          note: note || `Chuyển trạng thái sang ${newStatus}`,
        },
        ...(target.statusHistories || []),
      ],
    };

    const nextList = prevList.map((a) =>
      a.id === applicationId || a.applicationId === applicationId ? updatedItem : a
    );

    set({
      applications: nextList,
      metrics: computeMetrics(nextList),
      selectedApplicant:
        get().selectedApplicant?.id === applicationId ||
        get().selectedApplicant?.applicationId === applicationId
          ? updatedItem
          : get().selectedApplicant,
    });

    try {
      const serverResponse = await applicationApi.updateApplicationStatus(applicationId, {
        status: newStatus,
        note,
        interviewDetails,
      });

      const isLatestForApp = get()._latestUpdateSeq[applicationId] === seq;
      if (serverResponse && isLatestForApp) {
        set((state) => {
          const syncedList = state.applications.map((a) =>
            a.id === applicationId || a.applicationId === applicationId
              ? {
                  ...a,
                  ...serverResponse,
                  interviewDetails: interviewDetails || a.interviewDetails,
                }
              : a
          );
          return {
            applications: syncedList,
            metrics: computeMetrics(syncedList),
            selectedApplicant:
              state.selectedApplicant?.id === applicationId ||
              state.selectedApplicant?.applicationId === applicationId
                ? {
                    ...state.selectedApplicant,
                    ...serverResponse,
                    interviewDetails:
                      interviewDetails || state.selectedApplicant.interviewDetails,
                  }
                : state.selectedApplicant,
          };
        });
      }

      if (showToastFeedback && isLatestForApp) {
        toast.success(
          "Cập nhật thành công",
          `Hồ sơ của ${target.candidateName} đã được chuyển sang vòng: ${newStatus}`
        );
      }
    } catch (err) {
      // Chỉ rollback nếu không có lần cập nhật mới hơn đang chạy cho hồ sơ này
      if (get()._latestUpdateSeq[applicationId] === seq) {
        set((state) => {
          const rolledBackList = state.applications.map((a) =>
            a.id === applicationId || a.applicationId === applicationId ? target : a
          );
          return {
            applications: rolledBackList,
            metrics: computeMetrics(rolledBackList),
            selectedApplicant:
              state.selectedApplicant?.id === applicationId ||
              state.selectedApplicant?.applicationId === applicationId
                ? target
                : state.selectedApplicant,
          };
        });
      }
      toast.error(
        "Không thể cập nhật trạng thái",
        err?.response?.data?.message || err.message || "Vui lòng thử lại"
      );
    } finally {
      set((state) => {
        const nextCount = Math.max(0, state._pendingUpdateCount - 1);
        return {
          _pendingUpdateCount: nextCount,
          updatingStatus: nextCount > 0,
        };
      });
    }
  },
}));

export default useRecruiterApplicantStore;
