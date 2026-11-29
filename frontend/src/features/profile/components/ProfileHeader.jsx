import React, { useState, useEffect } from "react";
import { Camera } from "lucide-react";
import { getInitials } from "@/lib/utils";
import { Button, Panel } from "@/components/ui";

export const ProfileHeader = ({
  avatar,
  fullName = "Chưa đặt tên",
  role = "JOB_SEEKER",
  extra = null,
  onAvatarClick = null,
  onEditClick = null,
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [avatar]);

  const roleLabels = {
    JOB_SEEKER: "Ứng viên",
    RECRUITER: "Nhà tuyển dụng",
    ADMIN: "Quản trị viên",
  };

  const showImage = Boolean(avatar) && !imgError;

  return (
    <Panel className="p-5 sm:p-6 mb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="relative flex-shrink-0">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full border border-line overflow-hidden bg-petrol-700 flex items-center justify-center text-white text-xl font-semibold select-none">
              {showImage ? (
                <img
                  src={avatar}
                  alt={fullName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                  onError={() => setImgError(true)}
                />
              ) : (
                <span>{getInitials(fullName)}</span>
              )}
            </div>

            {onAvatarClick && (
              <button
                type="button"
                onClick={onAvatarClick}
                title="Đổi ảnh đại diện"
                aria-label="Đổi ảnh đại diện"
                className="w-8 h-8 rounded-full bg-surface border border-line-strong text-ink hover:border-petrol-600 flex items-center justify-center absolute -bottom-0.5 -right-0.5 transition-colors cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-[20px] sm:text-[22px] font-bold text-ink tracking-tight truncate">
                {fullName}
              </h1>
              <span className="text-[12px] font-medium px-2 py-0.5 rounded-tag border border-line bg-mist text-ink-soft">
                {roleLabels[role] || "Ứng viên"}
              </span>
            </div>

            {extra && (
              <p className="text-[13px] text-ink-soft mt-1 max-w-xl">
                {extra}
              </p>
            )}
          </div>
        </div>

        {onEditClick && (
          <Button
            variant="secondary"
            size="sm"
            onClick={onEditClick}
            className="self-start sm:self-auto shrink-0"
          >
            Chỉnh sửa thông tin
          </Button>
        )}
      </div>
    </Panel>
  );
};

export default ProfileHeader;
