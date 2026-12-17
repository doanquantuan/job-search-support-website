import {
  Users,
  ShieldCheck,
  ShieldAlert,
  Briefcase,
  AlertTriangle,
  MessageSquare,
  Bell,
} from "lucide-react";

/**
 * Định dạng thời gian tương đối tiếng Việt ("Vừa xong", "5 phút trước", ...)
 */
export const formatRelativeTime = (dateInput) => {
  if (!dateInput) return "";
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return "";

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 45) return "Vừa xong";
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes} phút trước`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} giờ trước`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} ngày trước`;

  return date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

/**
 * Trả về metadata hiển thị (icon, màu sắc, nhãn, kiểu toast) cho từng loại thông báo
 */
export const getNotificationVisualMeta = (notification) => {
  const type = notification?.type || "SYSTEM";
  const meta = notification?.metadata || {};

  switch (type) {
    case "COMPANY": {
      const status = meta.verificationStatus || meta.status;
      if (status === "APPROVED" || status === "VERIFIED") {
        return {
          label: "Xác thực công ty",
          Icon: ShieldCheck,
          iconWrapClass: "bg-[#ECFDF5] text-[#1E7B44] border border-[#A7F3D0]",
          badgeClass: "bg-[#ECFDF5] text-[#1E7B44] border-[#A7F3D0]",
          toastType: "success",
        };
      }
      if (status === "REJECTED" || status === "ADDITIONAL_INFO_REQUIRED") {
        return {
          label: "Xác thực công ty",
          Icon: ShieldAlert,
          iconWrapClass: "bg-[#FEF5E7] text-[#9A5506] border border-[#F3D19E]",
          badgeClass: "bg-[#FEF5E7] text-[#9A5506] border-[#F3D19E]",
          toastType: "warning",
        };
      }
      return {
        label: "Công ty",
        Icon: ShieldCheck,
        iconWrapClass: "bg-[#E5F2F6] text-[#005F78] border border-[#B8D7E2]",
        badgeClass: "bg-[#E5F2F6] text-[#005F78] border-[#B8D7E2]",
        toastType: "info",
      };
    }

    case "APPLICATION":
      return {
        label: "Ứng tuyển",
        Icon: Users,
        iconWrapClass: "bg-[#E5F2F6] text-[#005F78] border border-[#B8D7E2]",
        badgeClass: "bg-[#E5F2F6] text-[#005F78] border-[#B8D7E2]",
        toastType: "info",
      };

    case "JOB":
      return {
        label: "Tin tuyển dụng",
        Icon: Briefcase,
        iconWrapClass: "bg-[#FEF5E7] text-[#9A5506] border border-[#F3D19E]",
        badgeClass: "bg-[#FEF5E7] text-[#9A5506] border-[#F3D19E]",
        toastType: "warning",
      };

    case "SECURITY":
      return {
        label: "Bảo mật",
        Icon: AlertTriangle,
        iconWrapClass: "bg-[#FEF2F2] text-[#C83E2B] border border-[#FECACA]",
        badgeClass: "bg-[#FEF2F2] text-[#C83E2B] border-[#FECACA]",
        toastType: "warning",
      };

    case "MESSAGE":
      return {
        label: "Tin nhắn",
        Icon: MessageSquare,
        iconWrapClass: "bg-[#FEF5E7] text-[#9A5506] border border-[#F3D19E]",
        badgeClass: "bg-[#FEF5E7] text-[#9A5506] border-[#F3D19E]",
        toastType: "info",
      };

    case "SYSTEM":
    default:
      return {
        label: "Hệ thống",
        Icon: Bell,
        iconWrapClass: "bg-[#F7FAFB] text-[#4F616A] border border-[#D5E2E7]",
        badgeClass: "bg-[#F7FAFB] text-[#4F616A] border-[#D5E2E7]",
        toastType: "info",
      };
  }
};

/**
 * Chuẩn hóa đường dẫn điều hướng khi người dùng click vào thông báo
 */
export const resolveNotificationTargetUrl = (notification, userRole) => {
  const rawUrl = notification?.targetUrl;
  if (!rawUrl) {
    return userRole === "RECRUITER" ? "/recruiter/notifications" : "/profile";
  }

  // Tương thích ngược với các bản ghi cũ lưu /recruiter/company/verification
  if (rawUrl === "/recruiter/company/verification") {
    return "/recruiter/verification";
  }

  // Chuyển hướng các đường dẫn ứng tuyển cũ về /my-applications
  if (rawUrl.startsWith("/applications/")) {
    const appId = rawUrl.replace("/applications/", "");
    return `/my-applications?applicationId=${appId}`;
  }
  if (rawUrl === "/applications") {
    return "/my-applications";
  }

  return rawUrl;
};
