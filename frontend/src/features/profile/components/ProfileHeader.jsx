import React, { useState, useEffect } from "react";
import { Camera } from "lucide-react";
import { getInitials } from "@/lib/utils";
import { Button } from "@/components/ui";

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
    <div className="bg-white border border-[#D5E2E7] rounded-[4px] overflow-hidden mb-5">
      <div
        className="h-16 w-full"
        style={{
          backgroundImage: "linear-gradient(270deg, #006D87 0%, #002F3D 74%)",
        }}
      />
      <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="relative flex-shrink-0 -mt-12">
            <div className="w-20 h-20 rounded-full border-2 border-white shadow-sm overflow-hidden bg-[#003B4C] flex items-center justify-center text-white text-[20px] font-bold select-none">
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
                className="w-7 h-7 rounded-full bg-white border border-[#D5E2E7] text-[#005F78] hover:bg-[#D98218] hover:text-white hover:border-[#D98218] flex items-center justify-center absolute -bottom-0.5 -right-0.5 transition-colors cursor-pointer shadow-xs"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-[20px] sm:text-[22px] font-bold text-[#152329] tracking-tight truncate">
                {fullName}
              </h1>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-[4px] bg-[#E5F2F6] border border-[#B8D7E2] text-[#005F78]">
                {roleLabels[role] || "Ứng viên"}
              </span>
            </div>

            {extra && (
              <div className="text-[13px] text-[#465860] mt-1.5 max-w-xl">
                {extra}
              </div>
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
    </div>
  );
};

export default ProfileHeader;
