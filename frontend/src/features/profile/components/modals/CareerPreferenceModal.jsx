import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Modal } from "./Modal";
import { Loader2 } from "lucide-react";

const optionalSalary = z.preprocess(
  (value) => value === "" ? null : value,
  z.coerce.number().positive("Mức lương phải lớn hơn 0").max(9_999_999_999.99).nullable().optional(),
);

const careerSchema = z
  .object({
    expectedSalaryMin: optionalSalary,
    expectedSalaryMax: optionalSalary,
    preferredLocation: z.string().optional(),
    careerGoal: z.string().max(1000, "Mục tiêu tối đa 1000 ký tự").optional(),
  })
  .refine(
    (data) => {
      if (
        data.expectedSalaryMin != null &&
        data.expectedSalaryMax != null
      ) {
        return data.expectedSalaryMax >= data.expectedSalaryMin;
      }
      return true;
    },
    {
      message: "Lương tối đa phải lớn hơn hoặc bằng lương tối thiểu",
      path: ["expectedSalaryMax"],
    }
  );

export const CareerPreferenceModal = ({
  isOpen,
  onClose,
  initialData,
  onSave,
}) => {
  const [goalChars, setGoalChars] = useState(0);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(careerSchema),
    defaultValues: {
      expectedSalaryMin: "",
      expectedSalaryMax: "",
      preferredLocation: "",
      careerGoal: "",
    },
  });

  const currentGoal = watch("careerGoal");
  useEffect(() => {
    setGoalChars(currentGoal ? currentGoal.length : 0);
  }, [currentGoal]);

  useEffect(() => {
    if (initialData) {
      reset({
        expectedSalaryMin: initialData.expectedSalaryMin ?? "",
        expectedSalaryMax: initialData.expectedSalaryMax ?? "",
        preferredLocation: initialData.preferredLocation || "",
        careerGoal: initialData.careerGoal || "",
      });
      setGoalChars(initialData.careerGoal ? initialData.careerGoal.length : 0);
    } else {
      reset({
        expectedSalaryMin: "",
        expectedSalaryMax: "",
        preferredLocation: "",
        careerGoal: "",
      });
      setGoalChars(0);
    }
  }, [initialData, reset]);

  const onSubmit = async (data) => {
    const payload = {
      expectedSalaryMin: data.expectedSalaryMin ? Number(data.expectedSalaryMin) : null,
      expectedSalaryMax: data.expectedSalaryMax ? Number(data.expectedSalaryMax) : null,
      preferredLocation: data.preferredLocation || null,
      careerGoal: data.careerGoal || null,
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
      title="Mục tiêu nghề nghiệp"
      subtitle="Thiết lập kỳ vọng công việc và định hướng phát triển bản thân"
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Lương kỳ vọng */}
        <div className="form-control w-full">
          <label className="label py-1">
            <span className="label-text text-sm font-semibold text-base-content">
              Mức lương kỳ vọng (VNĐ / tháng)
            </span>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <input
                type="number"
                step="500000"
                placeholder="Tối thiểu (vd: 15000000)"
                {...register("expectedSalaryMin")}
                className="w-full h-10 px-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[13px] text-[#152329] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#005F78]"
              />
              {errors.expectedSalaryMin && (
                <p className="text-xs text-error mt-1">
                  {errors.expectedSalaryMin.message}
                </p>
              )}
            </div>

            <div>
              <input
                type="number"
                step="500000"
                placeholder="Tối đa (vd: 25000000)"
                {...register("expectedSalaryMax")}
                className="w-full h-10 px-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[13px] text-[#152329] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#005F78]"
              />
              {errors.expectedSalaryMax && (
                <p className="text-xs text-error mt-1">
                  {errors.expectedSalaryMax.message}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Địa điểm làm việc */}
        <div className="form-control w-full">
          <label className="label py-1">
            <span className="label-text text-sm font-semibold text-base-content">
              Địa điểm mong muốn
            </span>
          </label>
          <input
            type="text"
            placeholder="Ví dụ: TP. Hồ Chí Minh hoặc Remote, Hà Nội..."
            {...register("preferredLocation")}
            className="w-full h-10 px-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[13px] text-[#152329] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#005F78]"
          />
        </div>

        {/* Mục tiêu nghề nghiệp */}
        <div className="form-control w-full">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[13px] font-semibold text-[#152329]">
              Mục tiêu phát triển nghề nghiệp
            </span>
            <span className="text-[12px] text-[#4F616A] tabular-nums">{goalChars}/1000</span>
          </div>
          <textarea
            rows={4}
            maxLength={1000}
            placeholder="Chia sẻ định hướng ngắn hạn, dài hạn và các giá trị bạn muốn mang lại..."
            {...register("careerGoal")}
            className="w-full p-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[13px] text-[#152329] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#005F78] resize-none"
          />
          {errors.careerGoal && (
            <p className="text-[12px] text-[#C83E2B] mt-1">{errors.careerGoal.message}</p>
          )}
        </div>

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
