import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Modal } from "./Modal";
import { Loader2 } from "lucide-react";

const basicInfoSchema = z.object({
  fullName: z.string().trim().min(2, "Họ và tên tối thiểu 2 ký tự"),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
  contactEmail: z.string().trim().email("Email không hợp lệ").or(z.literal("")).optional(),
  phone: z.preprocess(
    (val) => (typeof val === "string" ? val.replace(/[\s.-]/g, "").trim() : val),
    z
      .string()
      .regex(/^(0|\+84)[0-9]{9}$/, "Số điện thoại không hợp lệ (10 số)")
      .or(z.literal(""))
      .optional()
  ),
  dateOfBirth: z.string().optional(),
  address: z.string().optional(),
  githubUrl: z
    .string()
    .trim()
    .refine((val) => !val || val.startsWith("https://github.com/"), {
      message: "Link GitHub phải bắt đầu bằng https://github.com/",
    })
    .optional(),
});

export const EditBasicInfoModal = ({
  isOpen,
  onClose,
  initialData,
  onSave,
}) => {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(basicInfoSchema),
    defaultValues: {
      fullName: "",
      gender: "MALE",
      contactEmail: "",
      phone: "",
      dateOfBirth: "",
      address: "",
      githubUrl: "",
    },
  });

  useEffect(() => {
    if (isOpen && initialData) {
      const dob =
        typeof initialData.dateOfBirth === "string"
          ? initialData.dateOfBirth.split("T")[0]
          : "";
      reset({
        fullName: initialData.fullName || "",
        gender: initialData.gender || "MALE",
        contactEmail: initialData.contactEmail || "",
        phone: initialData.phone || "",
        dateOfBirth: dob,
        address: initialData.address || "",
        githubUrl: initialData.githubUrl || "",
      });
    }
  }, [isOpen, initialData, reset]);

  const onSubmit = async (data) => {
    const payload = {
      fullName: data.fullName.trim(),
      gender: data.gender || null,
      contactEmail: data.contactEmail?.trim() || null,
      phone: data.phone ? data.phone.replace(/[\s.-]/g, "").trim() : null,
      dateOfBirth: data.dateOfBirth?.trim() || null,
      address: data.address?.trim() || null,
      githubUrl: data.githubUrl?.trim() || null,
    };
    const success = await onSave(payload);
    if (success) {
      onClose();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={isSubmitting ? () => {} : onClose}
      title="Chỉnh sửa thông tin cơ bản"
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Họ và tên */}
        <div className="form-control w-full">
          <label className="label py-1">
            <span className="label-text text-xs text-base-content">
              Họ và tên <span className="text-error">*</span>
            </span>
          </label>
          <input
            type="text"
            placeholder="Ví dụ: Nguyễn Minh Anh"
            {...register("fullName")}
            className="w-full h-10 px-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[13px] text-[#152329] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#005F78]"
          />
          {errors.fullName && (
            <p className="text-xs text-error mt-1">{errors.fullName.message}</p>
          )}
        </div>

        {/* Giới tính */}
        <div className="form-control w-full">
          <label className="label py-1">
            <span className="label-text text-xs text-base-content">
              Giới tính
            </span>
          </label>
          <div className="flex items-center gap-6">
            <label className="label cursor-pointer gap-2 justify-start">
              <input
                type="radio"
                value="MALE"
                {...register("gender")}
                className="radio radio-primary radio-xs"
              />
              <span className="label-text text-xs">Nam</span>
            </label>
            <label className="label cursor-pointer gap-2 justify-start">
              <input
                type="radio"
                value="FEMALE"
                {...register("gender")}
                className="radio radio-primary radio-xs"
              />
              <span className="label-text text-xs">Nữ</span>
            </label>
            <label className="label cursor-pointer gap-2 justify-start">
              <input
                type="radio"
                value="OTHER"
                {...register("gender")}
                className="radio radio-primary radio-xs"
              />
              <span className="label-text text-xs">Khác</span>
            </label>
          </div>
        </div>

        {/* Email liên hệ */}
        <div className="form-control w-full">
          <label className="label py-1">
            <span className="label-text text-xs text-base-content">
              Email liên hệ
            </span>
          </label>
          <input
            type="email"
            placeholder="example@gmail.com"
            {...register("contactEmail")}
            className="w-full h-10 px-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[13px] text-[#152329] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#005F78]"
          />
          {errors.contactEmail && (
            <p className="text-xs text-error mt-1">{errors.contactEmail.message}</p>
          )}
        </div>

        {/* Số điện thoại & Ngày sinh */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="form-control w-full">
            <label className="label py-1">
              <span className="label-text text-xs text-base-content">
                Số điện thoại
              </span>
            </label>
            <input
              type="text"
              placeholder="0903 123 456"
              {...register("phone")}
              className="w-full h-10 px-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[13px] text-[#152329] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#005F78]"
            />
            {errors.phone && (
              <p className="text-xs text-error mt-1">{errors.phone.message}</p>
            )}
          </div>

          <div className="form-control w-full">
            <label className="label py-1">
              <span className="label-text text-xs text-base-content">
                Ngày sinh
              </span>
            </label>
            <input
              type="date"
              {...register("dateOfBirth")}
              className="w-full h-10 px-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[13px] text-[#152329] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#005F78]"
            />
          </div>
        </div>

        {/* Địa chỉ */}
        <div className="form-control w-full">
          <label className="label py-1">
            <span className="label-text text-xs text-base-content">
              Địa chỉ
            </span>
          </label>
          <input
            type="text"
            placeholder="Ví dụ: Quận 1, TP. Hồ Chí Minh"
            {...register("address")}
            className="w-full h-10 px-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[13px] text-[#152329] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#005F78]"
          />
        </div>

        {/* GitHub link */}
        <div className="form-control w-full">
          <label className="label py-1">
            <span className="label-text text-xs text-base-content">
              Link GitHub
            </span>
          </label>
          <input
            type="text"
            placeholder="https://github.com/username"
            {...register("githubUrl")}
            className="w-full h-10 px-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[13px] text-[#152329] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#005F78]"
          />
          {errors.githubUrl && (
            <p className="text-xs text-error mt-1">{errors.githubUrl.message}</p>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-[#E5E9F0]">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="h-10 px-4 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] hover:text-[#005F78] text-[#465860] text-[14px] font-medium transition-colors cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="h-10 px-5 rounded-[4px] bg-[#005F78] hover:bg-[#004457] disabled:opacity-50 text-white text-[14px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Lưu thay đổi</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
