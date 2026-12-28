import { create } from "zustand";
import apiClient from "../lib/apiClient";

let pendingProfileSync = null;
let syncedUserId = null;

const getInitialUser = () => {
  try {
    const raw = localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const persistUser = (user) => {
  try {
    localStorage.setItem("user", JSON.stringify(user));
  } catch (e) {
    console.warn("Không thể lưu user vào localStorage:", e);
  }
};

export const useAuthStore = create((set, get) => ({
  user: getInitialUser(),
  accessToken: localStorage.getItem("accessToken") || null,
  isAuthenticated: !!localStorage.getItem("accessToken"),

  loginSuccess: (user, accessToken) => {
    set((state) => {
      const isSameUser = Boolean(state.user && user && state.user.id === user.id);
      if (!isSameUser) {
        syncedUserId = null;
      }
      const mergedUser = user
        ? {
            ...(isSameUser ? state.user : {}),
            ...user,
            avatar:
              user.avatar !== undefined
                ? user.avatar
                : isSameUser
                  ? (state.user.avatar ?? null)
                  : null,
          }
        : state.user;

      if (mergedUser) {
        persistUser(mergedUser);
      }
      if (accessToken) {
        localStorage.setItem("accessToken", accessToken);
      }

      return {
        user: mergedUser,
        accessToken: accessToken || state.accessToken,
        isAuthenticated: true,
      };
    });
  },

  updateUser: (partialUser) => {
    set((state) => {
      if (!state.user) return {};
      const updatedUser = { ...state.user, ...partialUser };
      persistUser(updatedUser);
      return { user: updatedUser };
    });
  },

  syncUserProfile: async (force = false) => {
    const currentUser = get().user;
    if (!currentUser?.id) return null;
    if (!force && syncedUserId === currentUser.id && currentUser.avatar !== undefined) {
      return currentUser;
    }
    if (pendingProfileSync) {
      return pendingProfileSync;
    }

    const targetId = currentUser.id;
    pendingProfileSync = (async () => {
      try {
        const { profileService } = await import("@/features/profile/services/profile.service");
        const data =
          currentUser.role === "JOB_SEEKER"
            ? await profileService.getJobSeekerMe()
            : await profileService.getUserProfile();

        if (!data || get().user?.id !== targetId) return null;

        const nextAvatar =
          data.avatar !== undefined
            ? data.avatar
            : data.user?.avatar !== undefined
              ? data.user.avatar
              : null;
        const nextFullName = data.fullName || data.user?.fullName;

        const latest = get().user;
        const patch = {};
        if (nextAvatar !== (latest?.avatar ?? null)) {
          patch.avatar = nextAvatar;
        }
        if (nextFullName && nextFullName !== latest?.fullName) {
          patch.fullName = nextFullName;
        }

        syncedUserId = targetId;
        if (Object.keys(patch).length > 0) {
          get().updateUser(patch);
        }
        return get().user;
      } catch {
        return null;
      } finally {
        pendingProfileSync = null;
      }
    })();

    return pendingProfileSync;
  },

  logout: async () => {
    syncedUserId = null;
    pendingProfileSync = null;
    localStorage.removeItem("user");
    localStorage.removeItem("accessToken");

    set({
      user: null,
      accessToken: null,
      isAuthenticated: false,
    });

    try {
      await apiClient.post("/auth/logout");
    } catch {
      // Bỏ qua lỗi mạng/token hết hạn để vẫn dọn dẹp phiên ở client
    }
  },
}));
