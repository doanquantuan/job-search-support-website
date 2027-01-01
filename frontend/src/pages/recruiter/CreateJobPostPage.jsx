import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  MapPin,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Save,
  Send,
  Plus,
  Trash2,
  Building2,
  Loader2,
} from "lucide-react";
import { useRecruiterJobStore } from "@/store/useRecruiterJobStore";
import { companyApi } from "@/features/company/services/companyApi";
import { jobApi } from "@/features/job/services/jobApi";
import { MASTER_CATEGORIES } from "@/constants/categories";
import { TagInput } from "@/components/common/TagInput";
import { StatusBadge } from "@/components/common/StatusBadge";
import { SelectDropdown } from "@/components/common/SelectDropdown";

const WIZARD_STEPS = [
  { id: 1, title: "Vị trí & Cấp bậc" },
  { id: 2, title: "Lương & Địa điểm" },
  { id: 3, title: "Yêu cầu & Quyền lợi" },
  { id: 4, title: "Xem trước & Đăng tin" },
];

const JOB_LEVELS = [
  { value: "INTERN", label: "Thực tập sinh (Intern)" },
  { value: "FRESHER", label: "Fresher / Mới tốt nghiệp" },
  { value: "JUNIOR", label: "Nhân viên (Junior - 1 đến 2 năm)" },
  { value: "MIDDLE", label: "Chuyên viên (Middle - 2 đến 4 năm)" },
  { value: "SENIOR", label: "Chuyên viên cấp cao (Senior - 4+ năm)" },
  { value: "LEAD", label: "Trưởng nhóm (Team Lead / Tech Lead)" },
  { value: "MANAGER", label: "Quản lý / Giám đốc bộ phận (Manager)" },
];

const WORK_MODES = [
  { value: "HYBRID", label: "Làm việc kết hợp (Hybrid)" },
  { value: "ONSITE", label: "Tại văn phòng (On-site)" },
  { value: "REMOTE", label: "Từ xa hoàn toàn (100% Remote)" },
];

const EMPLOYMENT_TYPES = [
  { value: "FULL_TIME", label: "Toàn thời gian (Full-time)" },
  { value: "PART_TIME", label: "Bán thời gian (Part-time)" },
  { value: "CONTRACT", label: "Hợp đồng dự án (Contract)" },
  { value: "INTERNSHIP", label: "Thực tập có trợ cấp" },
];

const EDUCATION_LEVELS = [
  { value: "NO_REQUIREMENT", label: "Không yêu cầu bằng cấp" },
  { value: "HIGH_SCHOOL", label: "Tốt nghiệp THPT / Trung cấp" },
  { value: "COLLEGE", label: "Cao đẳng" },
  { value: "UNIVERSITY", label: "Đại học / Cử nhân" },
  { value: "POSTGRADUATE", label: "Sau đại học (Thạc sĩ / Tiến sĩ)" },
];

const EXPERIENCE_OPTIONS = [
  { value: "Không yêu cầu", label: "Không yêu cầu kinh nghiệm" },
  { value: "Dưới 1 năm", label: "Dưới 1 năm" },
  { value: "1 - 3 năm", label: "1 – 3 năm kinh nghiệm" },
  { value: "3 - 5 năm", label: "3 – 5 năm kinh nghiệm" },
  { value: "Trên 5 năm", label: "Trên 5 năm kinh nghiệm" },
];

const PROVINCE_OPTIONS = [
  "TP. Hồ Chí Minh",
  "Hà Nội",
  "Đà Nẵng",
  "Bình Dương",
  "Đồng Nai",
  "Cần Thơ",
  "Hải Phòng",
  "Bắc Ninh",
  "Toàn quốc",
].map((prov) => ({ value: prov, label: prov }));

const POPULAR_SKILLS = [
  "React",
  "TypeScript",
  "JavaScript",
  "Node.js",
  "Python",
  "Java",
  "TailwindCSS",
  "SQL",
  "PostgreSQL",
  "Figma",
  "Git",
  "Docker",
  "Tiếng Anh giao tiếp",
  "Kỹ năng đàm phán",
  "Quản lý dự án",
];

const inputClass =
  "w-full h-10 px-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[14px] text-[#152329] placeholder:text-[#4F616A] focus:outline-none focus:border-[#005F78]";

export const CreateJobPostPage = () => {
  const navigate = useNavigate();
  const { jobFormDraft, setJobFormDraft, createJobPost, saving } =
    useRecruiterJobStore();

  const [currentStep, setCurrentStep] = useState(1);
  const [companyInfo, setCompanyInfo] = useState(null);
  const [dbOccupations, setDbOccupations] = useState([]);
  const [validationErrors, setValidationErrors] = useState({});

  const industryOptions = useMemo(() => {
    const names = [];
    const seen = new Set();
    const pushName = (name) => {
      const clean = typeof name === "string" ? name.trim() : "";
      if (!clean || seen.has(clean.toLowerCase())) return;
      seen.add(clean.toLowerCase());
      names.push(clean);
    };

    dbOccupations.forEach((occ) => pushName(occ?.occupationName));
    if (names.length === 0) {
      MASTER_CATEGORIES.forEach((cat) => pushName(cat.name));
    }

    return [
      ...names.map((name) => ({ value: name, label: name })),
      ...(seen.has("khác") ? [] : [{ value: "Khác", label: "Ngành nghề khác" }]),
    ];
  }, [dbOccupations]);

  useEffect(() => {
    jobApi
      .getOccupations()
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setDbOccupations(
            data.filter((occ) => occ?.occupationName && occ.occupationName.trim().length > 2)
          );
        }
      })
      .catch(() => {});

    companyApi
      .getMyCompany()
      .then((c) => {
        setCompanyInfo(c);
        const currentDraft = useRecruiterJobStore.getState().jobFormDraft;
        const companyDefaults = {};
        if (c?.address && !currentDraft.address) companyDefaults.address = c.address;
        if (c?.province && !currentDraft.province) companyDefaults.province = c.province;
        if (Object.keys(companyDefaults).length > 0) {
          setJobFormDraft(companyDefaults);
        }
      })
      .catch(() => {});
  }, []);

  const salaryType = jobFormDraft.salaryType || "RANGE";
  const requirementItems =
    jobFormDraft.requirements && jobFormDraft.requirements.length > 0
      ? jobFormDraft.requirements
      : [""];
  const benefitItems =
    jobFormDraft.benefits && jobFormDraft.benefits.length > 0
      ? jobFormDraft.benefits
      : [""];

  const handleChange = (field, value) => {
    setJobFormDraft({ [field]: value });
    if (validationErrors[field]) {
      setValidationErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const getStepErrors = (step) => {
    const errors = {};

    if (step === 1) {
      if (!jobFormDraft.title?.trim()) {
        errors.title = "Vui lòng nhập tiêu đề vị trí tuyển dụng";
      }
      if (!jobFormDraft.industry?.trim()) {
        errors.industry = "Vui lòng chọn nhóm ngành nghề";
      }
      if (!jobFormDraft.jobLevel) {
        errors.jobLevel = "Vui lòng chọn cấp bậc chuyên môn";
      }
      if (!jobFormDraft.workMode) {
        errors.workMode = "Vui lòng chọn hình thức làm việc";
      }
      if (!jobFormDraft.employmentType) {
        errors.employmentType = "Vui lòng chọn loại hợp đồng lao động";
      }
    } else if (step === 2) {
      if (salaryType === "RANGE") {
        if (!jobFormDraft.salaryMin || Number(jobFormDraft.salaryMin) <= 0) {
          errors.salaryMin = "Vui lòng nhập mức lương tối thiểu";
        }
        if (!jobFormDraft.salaryMax || Number(jobFormDraft.salaryMax) <= 0) {
          errors.salaryMax = "Vui lòng nhập mức lương tối đa";
        } else if (
          jobFormDraft.salaryMin &&
          Number(jobFormDraft.salaryMax) < Number(jobFormDraft.salaryMin)
        ) {
          errors.salaryMax = "Mức lương tối đa phải lớn hơn mức lương tối thiểu";
        }
      }
      if (!jobFormDraft.province?.trim()) {
        errors.province = "Vui lòng chọn tỉnh / thành phố";
      }
      if (!jobFormDraft.address?.trim()) {
        errors.address = "Vui lòng nhập địa chỉ làm việc";
      }
    } else if (step === 3) {
      if (!jobFormDraft.description?.trim()) {
        errors.description = "Vui lòng nhập mô tả công việc";
      }
      if (!jobFormDraft.skills || jobFormDraft.skills.length === 0) {
        errors.skills = "Vui lòng thêm ít nhất 1 kỹ năng yêu cầu";
      }
      if (!(jobFormDraft.requirements || []).some((item) => item?.trim())) {
        errors.requirements = "Vui lòng nhập ít nhất 1 yêu cầu ứng viên";
      }
      if (!(jobFormDraft.benefits || []).some((item) => item?.trim())) {
        errors.benefits = "Vui lòng nhập ít nhất 1 quyền lợi & đãi ngộ";
      }
    }

    return errors;
  };

  const validateCurrentStep = () => {
    const errors = getStepErrors(currentStep);
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNextStep = () => {
    if (validateCurrentStep()) {
      setCurrentStep((prev) => Math.min(prev + 1, 4));
    }
  };

  const handlePrevStep = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const handleAddItem = (field) => {
    const currentList =
      jobFormDraft[field] && jobFormDraft[field].length > 0
        ? jobFormDraft[field]
        : [""];
    setJobFormDraft({ [field]: [...currentList, ""] });
  };

  const handleUpdateItem = (field, index, value) => {
    const baseList =
      jobFormDraft[field] && jobFormDraft[field].length > 0
        ? jobFormDraft[field]
        : [""];
    const currentList = [...baseList];
    currentList[index] = value;
    setJobFormDraft({ [field]: currentList });
    if (validationErrors[field]) {
      setValidationErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const handleRemoveItem = (field, index) => {
    const baseList =
      jobFormDraft[field] && jobFormDraft[field].length > 0
        ? jobFormDraft[field]
        : [""];
    const currentList = [...baseList];
    currentList.splice(index, 1);
    setJobFormDraft({ [field]: currentList });
  };

  const handleSubmit = async (isDraft = false) => {
    if (!isDraft) {
      for (const step of [1, 2, 3]) {
        const errors = getStepErrors(step);
        if (Object.keys(errors).length > 0) {
          setValidationErrors(errors);
          setCurrentStep(step);
          return;
        }
      }
    }

    try {
      const cleanedDraft = {
        ...jobFormDraft,
        salaryType,
        requirements: (jobFormDraft.requirements || [])
          .map((item) => (typeof item === "string" ? item.trim() : ""))
          .filter(Boolean),
        benefits: (jobFormDraft.benefits || [])
          .map((item) => (typeof item === "string" ? item.trim() : ""))
          .filter(Boolean),
      };
      await createJobPost(cleanedDraft, isDraft);
      navigate("/recruiter/jobs");
    } catch {
      // error handled in store
    }
  };

  const activeStepMeta = WIZARD_STEPS.find((s) => s.id === currentStep);

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] leading-[28px] font-semibold text-[#152329] tracking-tight">
            Đăng tin mới
          </h1>
        </div>

        <button
          type="button"
          onClick={() => handleSubmit(true)}
          disabled={saving || !(jobFormDraft.title || "").trim()}
          className="h-9 px-3.5 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] hover:text-[#005F78] disabled:opacity-50 text-[13px] font-semibold text-[#152329] inline-flex items-center gap-1.5 transition-colors cursor-pointer self-start sm:self-auto"
          title="Lưu lại dạng bản nháp để hoàn thiện sau"
        >
          <Save className="w-4 h-4" />
          <span>Lưu bản nháp</span>
        </button>
      </div>

      {/* Unified Wizard Container: Stepper + Form Body + Sticky Footer */}
      <div className="bg-white rounded-[4px] border border-[#D5E2E7]">
        {/* Horizontal 4-Step Editorial Stepper */}
        <div className="grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-[#E5E9F0] border-b border-[#E5E9F0]">
          {WIZARD_STEPS.map((step) => {
            const isCompleted = currentStep > step.id;
            const isCurrent = currentStep === step.id;

            return (
              <button
                key={step.id}
                aria-current={isCurrent ? "step" : undefined}
                type="button"
                onClick={() => {
                  if (step.id < currentStep || validateCurrentStep()) {
                    setCurrentStep(step.id);
                  }
                }}
                className={`relative p-4 text-left transition-colors cursor-pointer ${
                  isCurrent ? "bg-[#FAFBFD]" : "hover:bg-[#FAFBFD]"
                }`}
              >
                {isCurrent && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#005F78]" />
                )}
                <div className="flex items-center gap-3">
                  <span
                    className={`w-7 h-7 rounded-[4px] flex items-center justify-center text-[12px] font-semibold tabular-nums shrink-0 ${
                      isCurrent
                        ? "bg-[#005F78] text-white"
                        : isCompleted
                        ? "bg-[#1E7B44] text-white"
                        : "bg-[#F4F7F9] border border-[#D5E2E7] text-[#4F616A]"
                    }`}
                  >
                    {isCompleted ? <CheckCircle2 className="w-4 h-4" /> : step.id}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-[13px] font-semibold truncate ${
                        isCurrent
                          ? "text-[#005F78]"
                          : isCompleted
                          ? "text-[#152329]"
                          : "text-[#4F616A]"
                      }`}
                    >
                      {step.title}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Step Content (cùng khối nền trắng) */}
        <div className="p-5 sm:p-6">
          <AnimatePresence mode="wait">
            {currentStep === 1 && (
              <motion.div
                key="step-1"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14, ease: "easeOut" }}
                className="space-y-5"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-1.5 md:col-span-2">
                    <label className="text-[13px]  text-[#152329] block">
                      Tiêu đề công việc <span className="text-[#C83E2B]">*</span>
                    </label>
                    <input
                      type="text"
                      value={jobFormDraft.title || ""}
                      onChange={(e) => handleChange("title", e.target.value)}
                      placeholder="Ví dụ: Senior Frontend Engineer (React / TypeScript)"
                      className={`${inputClass} ${
                        validationErrors.title ? "border-[#C83E2B]" : ""
                      }`}
                    />
                    {validationErrors.title && (
                      <p className="text-[12px] text-[#C83E2B]">{validationErrors.title}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[13px] text-[#152329] block">
                      Nhóm ngành nghề <span className="text-[#C83E2B]">*</span>
                    </label>
                    <SelectDropdown
                      value={jobFormDraft.industry || ""}
                      onChange={(val) => handleChange("industry", val)}
                      options={industryOptions}
                      placeholder="Chọn ngành nghề"
                      buttonClassName={`w-full ${validationErrors.industry ? "border-[#C83E2B]" : ""}`}
                      menuWidthClass="w-full"
                      ariaLabel="Nhóm ngành nghề"
                    />
                    {validationErrors.industry && (
                      <p className="text-[12px] text-[#C83E2B]">{validationErrors.industry}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[13px] text-[#152329] block">
                      Cấp bậc chuyên môn <span className="text-[#C83E2B]">*</span>
                    </label>
                    <SelectDropdown
                      value={jobFormDraft.jobLevel || ""}
                      onChange={(val) => handleChange("jobLevel", val)}
                      options={JOB_LEVELS}
                      placeholder="Chọn cấp bậc"
                      buttonClassName={`w-full ${validationErrors.jobLevel ? "border-[#C83E2B]" : ""}`}
                      menuWidthClass="w-full"
                      ariaLabel="Cấp bậc chuyên môn"
                    />
                    {validationErrors.jobLevel && (
                      <p className="text-[12px] text-[#C83E2B]">{validationErrors.jobLevel}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[13px] text-[#152329] block">
                      Hình thức làm việc <span className="text-[#C83E2B]">*</span>
                    </label>
                    <SelectDropdown
                      value={jobFormDraft.workMode || ""}
                      onChange={(val) => handleChange("workMode", val)}
                      options={WORK_MODES}
                      placeholder="Chọn hình thức làm việc"
                      buttonClassName={`w-full ${validationErrors.workMode ? "border-[#C83E2B]" : ""}`}
                      menuWidthClass="w-full"
                      ariaLabel="Hình thức làm việc"
                    />
                    {validationErrors.workMode && (
                      <p className="text-[12px] text-[#C83E2B]">{validationErrors.workMode}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[13px] text-[#152329] block">
                      Loại hợp đồng lao động <span className="text-[#C83E2B]">*</span>
                    </label>
                    <SelectDropdown
                      value={jobFormDraft.employmentType || ""}
                      onChange={(val) => handleChange("employmentType", val)}
                      options={EMPLOYMENT_TYPES}
                      placeholder="Chọn loại hợp đồng"
                      buttonClassName={`w-full ${validationErrors.employmentType ? "border-[#C83E2B]" : ""}`}
                      menuWidthClass="w-full"
                      ariaLabel="Loại hợp đồng lao động"
                    />
                    {validationErrors.employmentType && (
                      <p className="text-[12px] text-[#C83E2B]">{validationErrors.employmentType}</p>
                    )}
                  </div>

                  <div className="space-y-1.5 md:col-span-2">
                    <label className="text-[13px] text-[#152329] block">
                      Yêu cầu trình độ học vấn <span className="text-[#C83E2B]">*</span>
                    </label>
                    <SelectDropdown
                      value={jobFormDraft.educationLevel || "NO_REQUIREMENT"}
                      onChange={(val) => handleChange("educationLevel", val)}
                      options={EDUCATION_LEVELS}
                      placeholder="Chọn trình độ học vấn"
                      buttonClassName="w-full"
                      menuWidthClass="w-full"
                      ariaLabel="Yêu cầu trình độ học vấn"
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {currentStep === 2 && (
              <motion.div
                key="step-2"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14, ease: "easeOut" }}
                className="space-y-6"
              >
                {/* Chế độ lương */}
                <div className="space-y-3">
                  <label className="text-[13px] text-[#152329] block">
                    Chế độ lương <span className="text-[#C83E2B]">*</span>
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg">
                    <button
                      type="button"
                      onClick={() => handleChange("salaryType", "RANGE")}
                      className={`h-10 px-4 rounded-[4px] border text-[13px] transition-colors cursor-pointer ${
                        salaryType === "RANGE"
                          ? "border-[#005F78] bg-[#005F78] text-white font-semibold"
                          : "border-[#D5E2E7] bg-white text-[#465860] hover:border-[#005F78] font-medium"
                      }`}
                    >
                      Khoảng lương cụ thể (VNĐ)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleChange("salaryType", "NEGOTIABLE")}
                      className={`h-10 px-4 rounded-[4px] border text-[13px] transition-colors cursor-pointer ${
                        salaryType === "NEGOTIABLE"
                          ? "border-[#005F78] bg-[#005F78] text-white font-semibold"
                          : "border-[#D5E2E7] bg-white text-[#465860] hover:border-[#005F78] font-medium"
                      }`}
                    >
                      Thỏa thuận theo năng lực
                    </button>
                  </div>

                  {salaryType === "RANGE" && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                      <div className="space-y-1.5">
                        <label className="text-[13px] text-[#152329] block">
                          Mức lương tối thiểu (VNĐ / tháng) <span className="text-[#C83E2B]">*</span>
                        </label>
                        <input
                          type="number"
                          step="1000000"
                          value={jobFormDraft.salaryMin ?? ""}
                          onChange={(e) => handleChange("salaryMin", e.target.value)}
                          placeholder="15000000"
                          className={`${inputClass} tabular-nums ${
                            validationErrors.salaryMin ? "border-[#C83E2B]" : ""
                          }`}
                        />
                        {validationErrors.salaryMin ? (
                          <p className="text-[12px] text-[#C83E2B]">{validationErrors.salaryMin}</p>
                        ) : (
                          <p className="text-[12px] text-[#4F616A] tabular-nums">
                            = {Number(jobFormDraft.salaryMin || 0) / 1000000} triệu VNĐ
                          </p>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[13px] text-[#152329] block">
                          Mức lương tối đa (VNĐ / tháng) <span className="text-[#C83E2B]">*</span>
                        </label>
                        <input
                          type="number"
                          step="1000000"
                          value={jobFormDraft.salaryMax ?? ""}
                          onChange={(e) => handleChange("salaryMax", e.target.value)}
                          placeholder="25000000"
                          className={`${inputClass} tabular-nums ${
                            validationErrors.salaryMax ? "border-[#C83E2B]" : ""
                          }`}
                        />
                        {validationErrors.salaryMax ? (
                          <p className="text-[12px] text-[#C83E2B]">{validationErrors.salaryMax}</p>
                        ) : (
                          <p className="text-[12px] text-[#4F616A] tabular-nums">
                            = {Number(jobFormDraft.salaryMax || 0) / 1000000} triệu VNĐ
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Địa điểm */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-[#E5E9F0]">
                  <div className="space-y-1.5">
                    <label className="text-[13px] text-[#152329] block">
                      Tỉnh / Thành phố <span className="text-[#C83E2B]">*</span>
                    </label>
                    <SelectDropdown
                      value={jobFormDraft.province || ""}
                      onChange={(val) => handleChange("province", val)}
                      options={PROVINCE_OPTIONS}
                      placeholder="Chọn tỉnh / thành phố"
                      buttonClassName={`w-full ${validationErrors.province ? "border-[#C83E2B]" : ""}`}
                      menuWidthClass="w-full"
                      ariaLabel="Tỉnh / Thành phố"
                    />
                    {validationErrors.province && (
                      <p className="text-[12px] text-[#C83E2B]">{validationErrors.province}</p>
                    )}
                  </div>

                  <div className="space-y-1.5 md:col-span-2">
                    <label className="text-[13px] text-[#152329] block">
                      Địa chỉ làm việc chi tiết <span className="text-[#C83E2B]">*</span>
                    </label>
                    <input
                      type="text"
                      value={jobFormDraft.address || ""}
                      onChange={(e) => handleChange("address", e.target.value)}
                      placeholder="Số tòa nhà, Tên đường, Phường/Xã, Quận/Huyện"
                      className={`${inputClass} ${
                        validationErrors.address ? "border-[#C83E2B]" : ""
                      }`}
                    />
                    {validationErrors.address && (
                      <p className="text-[12px] text-[#C83E2B]">{validationErrors.address}</p>
                    )}
                  </div>
                </div>

                {/* Số lượng, Giờ làm việc & Hạn chót */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#E5E9F0]">
                  <div className="space-y-1.5">
                    <label className="text-[13px] text-[#152329] block">
                      Số lượng cần tuyển
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={jobFormDraft.quantity ?? ""}
                      onChange={(e) => handleChange("quantity", e.target.value)}
                      placeholder="1"
                      className={`${inputClass} tabular-nums`}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[13px] text-[#152329] block">
                      Thời gian làm việc
                    </label>
                    <input
                      type="text"
                      value={jobFormDraft.workingHours || ""}
                      onChange={(e) => handleChange("workingHours", e.target.value)}
                      placeholder="Thứ 2 - Thứ 6 (08:30 - 17:30)"
                      className={inputClass}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[13px] font-semibold text-[#152329] block">
                      Hạn chót nhận hồ sơ
                    </label>
                    <input
                      type="date"
                      min={new Date().toISOString().split("T")[0]}
                      value={jobFormDraft.deadline || ""}
                      onChange={(e) => handleChange("deadline", e.target.value)}
                      className={`${inputClass} tabular-nums`}
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {currentStep === 3 && (
              <motion.div
                key="step-3"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14, ease: "easeOut" }}
                className="space-y-6"
              >
                <TagInput
                  label="Kỹ năng chuyên môn yêu cầu *"
                  tags={jobFormDraft.skills || []}
                  onChange={(newSkills) => handleChange("skills", newSkills)}
                  suggestions={POPULAR_SKILLS}
                  placeholder="Gõ kỹ năng (ví dụ: ReactJS) rồi nhấn Enter..."
                  error={validationErrors.skills}
                />

                <div className="space-y-1.5 max-w-md">
                  <label className="text-[13px] font-semibold text-[#152329] block">
                    Yêu cầu số năm kinh nghiệm
                  </label>
                  <SelectDropdown
                    value={jobFormDraft.experience || ""}
                    onChange={(val) => handleChange("experience", val)}
                    options={EXPERIENCE_OPTIONS}
                    placeholder="Chọn kinh nghiệm"
                    buttonClassName="w-full"
                    menuWidthClass="w-full"
                    ariaLabel="Yêu cầu số năm kinh nghiệm"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[13px] font-semibold text-[#152329]">
                      Mô tả công việc <span className="text-[#C83E2B]">*</span>
                    </label>
                    <span className="text-[12px] text-[#4F616A] tabular-nums">
                      {(jobFormDraft.description || "").length} ký tự
                    </span>
                  </div>
                  <textarea
                    rows={5}
                    value={jobFormDraft.description || ""}
                    onChange={(e) => handleChange("description", e.target.value)}
                    placeholder="Mô tả các trách nhiệm hàng ngày, quy trình làm việc và mục tiêu của vị trí..."
                    className={`w-full p-3 rounded-[4px] border bg-white text-[14px] text-[#152329] placeholder:text-[#4F616A] leading-relaxed focus:outline-none focus:border-[#005F78] ${
                      validationErrors.description ? "border-[#C83E2B]" : "border-[#D5E2E7]"
                    }`}
                  />
                  {validationErrors.description && (
                    <p className="text-[12px] text-[#C83E2B]">{validationErrors.description}</p>
                  )}
                </div>

                {/* Yêu cầu ứng viên */}
                <div className="space-y-2.5 pt-4 border-t border-[#E5E9F0]">
                  <div className="flex items-center justify-between">
                    <label className="text-[13px] font-semibold text-[#152329]">
                      Yêu cầu ứng viên <span className="text-[#C83E2B]">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => handleAddItem("requirements")}
                      className="h-8 px-3 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] text-[#005F78] text-[12px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Thêm yêu cầu</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {requirementItems.map((req, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="w-6 text-center text-[12px] text-[#4F616A] font-semibold tabular-nums">
                          {idx + 1}.
                        </span>
                        <input
                          type="text"
                          value={req}
                          onChange={(e) => handleUpdateItem("requirements", idx, e.target.value)}
                          placeholder={`Yêu cầu số ${idx + 1}...`}
                          className={`flex-1 h-9 px-3 rounded-[4px] border bg-white text-[13px] text-[#152329] placeholder:text-[#4F616A] focus:outline-none focus:border-[#005F78] ${
                            validationErrors.requirements ? "border-[#C83E2B]" : "border-[#D5E2E7]"
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveItem("requirements", idx)}
                          className="h-9 w-9 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#C83E2B] text-[#4F616A] hover:text-[#C83E2B] inline-flex items-center justify-center transition-colors cursor-pointer"
                          title="Xóa dòng"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                  {validationErrors.requirements && (
                    <p className="text-[12px] text-[#C83E2B]">{validationErrors.requirements}</p>
                  )}
                </div>

                {/* Quyền lợi */}
                <div className="space-y-2.5 pt-4 border-t border-[#E5E9F0]">
                  <div className="flex items-center justify-between">
                    <label className="text-[13px] font-semibold text-[#152329]">
                      Quyền lợi & Đãi ngộ <span className="text-[#C83E2B]">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => handleAddItem("benefits")}
                      className="h-8 px-3 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] text-[#005F78] text-[12px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Thêm đãi ngộ</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {benefitItems.map((ben, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="w-6 text-center text-[12px] text-[#4F616A] font-semibold tabular-nums">
                          {idx + 1}.
                        </span>
                        <input
                          type="text"
                          value={ben}
                          onChange={(e) => handleUpdateItem("benefits", idx, e.target.value)}
                          placeholder={`Quyền lợi số ${idx + 1}...`}
                          className={`flex-1 h-9 px-3 rounded-[4px] border bg-white text-[13px] text-[#152329] placeholder:text-[#4F616A] focus:outline-none focus:border-[#005F78] ${
                            validationErrors.benefits ? "border-[#C83E2B]" : "border-[#D5E2E7]"
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveItem("benefits", idx)}
                          className="h-9 w-9 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#C83E2B] text-[#4F616A] hover:text-[#C83E2B] inline-flex items-center justify-center transition-colors cursor-pointer"
                          title="Xóa dòng"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                  {validationErrors.benefits && (
                    <p className="text-[12px] text-[#C83E2B]">{validationErrors.benefits}</p>
                  )}
                </div>
              </motion.div>
            )}

            {currentStep === 4 && (
              <motion.div
                key="step-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14, ease: "easeOut" }}
                className="space-y-6"
              >
                {/* Ready Callout */}
                <div className="p-4 rounded-[4px] bg-[#F0F9F3] border border-[#B7E1C4] flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-[#1E7B44] shrink-0" />
                    <div>
                      <h2 className="font-semibold text-[14px] text-[#152329]">
                        Xem trước tin tuyển dụng
                      </h2>
                    </div>
                  </div>
                  <StatusBadge status="PUBLISHED" size="md" />
                </div>

                {/* Job Preview Content (trong cùng container, không lồng khung card thứ hai) */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 border-b border-[#E5E9F0]">
                  <div className="space-y-1.5">
                    {jobFormDraft.industry && (
                      <span className="inline-block px-2.5 py-0.5 rounded-[4px] bg-[#E5F2F6] text-[#005F78] border border-[#B8D7E2] text-[12px] font-semibold">
                        {jobFormDraft.industry}
                      </span>
                    )}
                    <h3 className="text-[22px] leading-[28px] font-semibold text-[#152329]">
                      {jobFormDraft.title || "Chưa nhập tiêu đề"}
                    </h3>
                    <p className="text-[13px] text-[#465860] flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5">
                        <Building2 className="w-4 h-4 text-[#005F78]" />
                        {companyInfo?.companyName || companyInfo?.name || "Chưa đặt tên công ty"}
                      </span>
                      <span className="text-[#4F616A]">·</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-4 h-4 text-[#4F616A]" />
                        {jobFormDraft.province || "Chưa chọn địa điểm"}
                      </span>
                    </p>
                  </div>

                  <div className="sm:text-right shrink-0">
                    <p className="text-[12px] text-[#4F616A]">Mức thu nhập</p>
                    <p className="text-[20px] font-semibold text-[#9A5506] tabular-nums">
                      {salaryType === "RANGE"
                        ? jobFormDraft.salaryMax && Number(jobFormDraft.salaryMax) > 0
                          ? `${Number(jobFormDraft.salaryMin || 0) / 1000000} – ${
                              Number(jobFormDraft.salaryMax) / 1000000
                            } triệu VNĐ`
                          : `Từ ${Number(jobFormDraft.salaryMin || 0) / 1000000} triệu VNĐ`
                        : "Thỏa thuận theo năng lực"}
                    </p>
                  </div>
                </div>

                <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4 py-4 border-b border-[#E5E9F0] text-[13px]">
                  <div>
                    <dt className="text-[12px] text-[#4F616A]">Cấp bậc</dt>
                    <dd className="font-semibold text-[#152329] mt-0.5">
                      {JOB_LEVELS.find((l) => l.value === jobFormDraft.jobLevel)?.label ||
                        jobFormDraft.jobLevel ||
                        "Chưa chọn"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[12px] text-[#4F616A]">Hình thức</dt>
                    <dd className="font-semibold text-[#152329] mt-0.5">
                      {WORK_MODES.find((w) => w.value === jobFormDraft.workMode)?.label ||
                        jobFormDraft.workMode ||
                        "Chưa chọn"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[12px] text-[#4F616A]">Trình độ học vấn</dt>
                    <dd className="font-semibold text-[#152329] mt-0.5">
                      {EDUCATION_LEVELS.find((el) => el.value === jobFormDraft.educationLevel)?.label ||
                        jobFormDraft.educationLevel ||
                        "Không yêu cầu"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[12px] text-[#4F616A]">Kinh nghiệm</dt>
                    <dd className="font-semibold text-[#152329] mt-0.5">
                      {jobFormDraft.experience || "Không yêu cầu"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[12px] text-[#4F616A]">Giờ làm việc</dt>
                    <dd className="font-semibold text-[#152329] mt-0.5">
                      {jobFormDraft.workingHours || "Thứ 2 - Thứ 6"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[12px] text-[#4F616A]">Hạn nộp hồ sơ</dt>
                    <dd className="font-semibold text-[#152329] tabular-nums mt-0.5">
                      {jobFormDraft.deadline || "Không giới hạn"}
                    </dd>
                  </div>
                </dl>

                <div className="space-y-2">
                  <h4 className="text-[14px] font-semibold text-[#152329]">Kỹ năng chuyên môn</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {(jobFormDraft.skills || []).map((s) => (
                      <span
                        key={s}
                        className="px-2.5 py-0.5 rounded-[4px] text-[12px] font-semibold bg-[#E5F2F6] text-[#005F78] border border-[#B8D7E2]"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <h4 className="text-[14px] font-semibold text-[#152329]">Mô tả công việc</h4>
                  <p className="text-[14px] text-[#465860] whitespace-pre-line leading-relaxed">
                    {jobFormDraft.description}
                  </p>
                </div>

                {jobFormDraft.requirements?.filter(Boolean).length > 0 && (
                  <div className="space-y-1.5">
                    <h4 className="text-[14px] font-semibold text-[#152329]">Yêu cầu ứng viên</h4>
                    <ul className="list-disc list-inside space-y-1 text-[14px] text-[#465860]">
                      {jobFormDraft.requirements.filter(Boolean).map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {jobFormDraft.benefits?.filter(Boolean).length > 0 && (
                  <div className="space-y-1.5">
                    <h4 className="text-[14px] font-semibold text-[#152329]">Quyền lợi được hưởng</h4>
                    <ul className="list-disc list-inside space-y-1 text-[14px] text-[#465860]">
                      {jobFormDraft.benefits.filter(Boolean).map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer Action Bar (gộp liền cuối khối, cuộn tự nhiên theo trang) */}
        <div className="bg-[#FAFBFD] border-t border-[#E5E9F0] px-5 sm:px-6 py-4 rounded-b-[4px] flex items-center justify-between gap-3">
          <div>
            {currentStep > 1 ? (
              <button
                type="button"
                onClick={handlePrevStep}
                className="h-9 px-3.5 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] text-[13px] font-semibold text-[#465860] hover:text-[#152329] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Quay lại</span>
              </button>
            ) : (
              <span className="text-[13px] text-[#4F616A] tabular-nums">
                Bước {currentStep} / 4 · {activeStepMeta?.title}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {currentStep < 4 ? (
              <button
                type="button"
                onClick={handleNextStep}
                className="h-9 px-5 rounded-[4px] bg-[#005F78] hover:bg-[#004457] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>Tiếp tục</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleSubmit(true)}
                  disabled={saving}
                  className="h-9 px-4 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] text-[13px] font-semibold text-[#465860] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Lưu nháp</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSubmit(false)}
                  disabled={saving}
                  className="h-9 px-5 rounded-[4px] bg-[#D98218] hover:bg-[#BF6F0E] disabled:opacity-60 text-[#152329] text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>{saving ? "Đang xuất bản..." : "Đăng tin ngay"}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateJobPostPage;
