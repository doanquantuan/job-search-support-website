import { apiClient } from "@/lib/apiClient";

export const GITHUB_LOGIN_MODE = "jobloria:github-login-mode";

export const authApi = {
  login: async (credentials) => {
    const response = await apiClient.post("/auth/login", credentials);
    return response.data;
  },

  register: async (data) => {
    const response = await apiClient.post("/auth/register", data);
    return response.data;
  },

  verifyOtp: async (data) => {
    const response = await apiClient.post("/auth/verify-otp", data);
    return response.data;
  },

  resendOtp: async (data) => {
    const response = await apiClient.post("/auth/resend-otp", data);
    return response.data;
  },

  forgotPassword: async (data) => {
    const response = await apiClient.post("/auth/forgot-password", data);
    return response.data;
  },

  resetPassword: async (data) => {
    const response = await apiClient.post("/auth/reset-password", data);
    return response.data;
  },

  oauthLogin: async ({ provider, token, role = "JOB_SEEKER" }) => {
    const response = await apiClient.post("/auth/oauth", {
      provider,
      token,
      role,
    });
    return response.data;
  },

  oauthProviders: async (signal) => {
    const response = await apiClient.get("/auth/oauth/providers", { signal });
    return response.data;
  },

  startGitHubOAuth: async (role, origin) => {
    const response = await apiClient.post("/auth/oauth/github/start", { role, origin });
    return response.data;
  },

  completeGitHubOAuth: async (code, state) => {
    const response = await apiClient.post("/auth/oauth/github/complete", { code, state });
    return response.data;
  },

  // Refresh token — gọi thủ công nếu cần (interceptor đã tự xử lý)
  refreshToken: async () => {
    const response = await apiClient.post("/auth/refresh");
    return response.data;
  },

  // Logout — xóa cookie refreshToken phía backend
  logout: async () => {
    const response = await apiClient.post("/auth/logout");
    return response.data;
  },
};
