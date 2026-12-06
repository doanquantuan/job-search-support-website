import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Briefcase,
  DollarSign,
  MapPin,
  FileText,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Save,
  Send,
  Plus,
  Trash2,
  Building2,
} from "lucide-react";
import { useRecruiterJobStore } from "@/store/useRecruiterJobStore";
import { companyApi } from "@/features/company/services/companyApi";
import { MASTER_CATEGORIES } from "@/constants/categories";
import { TagInput } from "@/components/common/TagInput";

const WIZARD_STEPS = [
  { id: 1, title: "Vị trí & Cấp bậc", desc: "Thông tin chức danh và phân loại" },
  { id: 2, title: "Lương & Địa điểm", desc: "Mức thu nhập và nơi làm việc" },
  { id: 3, title: "Yêu cầu & Quyền lợi", desc: "Kỹ năng, mô tả và chế độ đãi ngộ" },
  { id: 4, title: "Xem trước & Đăng tin", desc: "Kiểm tra và hoàn tất đăng tuyển" },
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

const PROVINCES = [
  "TP. Hồ Chí Minh",
  "Hà Nội",
  "Đà Nẵng",
  "Bình Dương",
  "Đồng Nai",
  "Cần Thơ",
  "Hải Phòng",
  "Bắc Ninh",
  "Toàn quốc",
];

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

export const CreateJobPostPage = () => {
  const navigate = useNavigate();
  const { jobFormDraft, setJobFormDraft, createJobPost, saving } =
    useRecruiterJobStore();

  const [currentStep, setCurrentStep] = useState(1);
  const [companyInfo, setCompanyInfo] = useState(null);
  const [validationErrors, setValidationErrors] = useState({});

  useEffect(() => {
    companyApi
      .getMyCompany()
      .then((c) => {
        setCompanyInfo(c);
        if (c?.address && !jobFormDraft.address) {
          setJobFormDraft({ address: c.address, province: c.province });
        }
      })
      .catch(() => {});
  }, []);

  const handleChange = (field, value) => {
    setJobFormDraft({ [field]: value });
    if (validationErrors[field]) {
      setValidationErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const validateCurrentStep = () => {
    const errors = {};

    if (currentStep === 1) {
      if (!jobFormDraft.title?.trim()) {
        errors.title = "Vui lòng nhập tiêu đề vị trí tuyển dụng";
      }
    } else if (currentStep === 2) {
      if (jobFormDraft.salaryType === "RANGE") {
        if (!jobFormDraft.salaryMin || Number(jobFormDraft.salaryMin) <= 0) {
          errors.salaryMin = "Vui lòng nhập mức lương tối thiểu";
        }
        if (
          jobFormDraft.salaryMax &&
          Number(jobFormDraft.salaryMax) < Number(jobFormDraft.salaryMin)
        ) {
          errors.salaryMax = "Mức lương tối đa phải lớn hơn mức lương tối thiểu";
        }
      }
      if (!jobFormDraft.address?.trim()) {
        errors.address = "Vui lòng nhập địa chỉ làm việc";
      }
    } else if (currentStep === 3) {
      if (!jobFormDraft.description?.trim()) {
        errors.description = "Vui lòng nhập mô tả công việc";
      }
      if (!jobFormDraft.skills || jobFormDraft.skills.length === 0) {
        errors.skills = "Vui lòng thêm ít nhất 1 kỹ năng yêu cầu";
      }
    }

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

  // Dynamic Array Handlers for Requirements & Benefits
  const handleAddItem = (field) => {
    const currentList = jobFormDraft[field] || [];
    setJobFormDraft({ [field]: [...currentList, ""] });
  };

  const handleUpdateItem = (field, index, value) => {
    const currentList = [...(jobFormDraft[field] || [])];
    currentList[index] = value;
    setJobFormDraft({ [field]: currentList });
  };

  const handleRemoveItem = (field, index) => {
    const currentList = [...(jobFormDraft[field] || [])];
    currentList.splice(index, 1);
    setJobFormDraft({ [field]: currentList });
  };

  const handleSubmit = async (isDraft = false) => {
    if (!isDraft && !validateCurrentStep()) return;

    try {
      await createJobPost(jobFormDraft, isDraft);
      navigate("/recruiter/jobs");
    } catch {
      // error handled in store
    }
  };

  return (
    <div className="space-y-4 pb-12">
      {/* ── Top Header trực tiếp trên nền trang ─────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-base-content">
            Tạo tin tuyển dụng mới
          </h1>
          <p className="text-xs sm:text-sm text-base-content/60 mt-0.5">
            Hoàn thiện 4 bước bên dưới để đăng tải vị trí tuyển dụng.
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleSubmit(true)}
          disabled={saving || !jobFormDraft.title.trim()}
          className="btn btn-outline btn-sm gap-1.5 self-start sm:self-auto"
          title="Lưu lại dạng bản nháp để hoàn thiện sau"
        >
          <Save className="w-4 h-4" />
          <span>Lưu bản nháp</span>
        </button>
      </div>

      {/* ── Khối Form chính duy nhất (Stepper + Nội dung + Chân trang) ──────── */}
      <div className="bg-base-100 rounded-none border border-base-300 overflow-hidden">
        {/* Step Navigation Bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 border-b border-base-200 bg-base-200/30">
          {WIZARD_STEPS.map((step) => {
            const isCompleted = currentStep > step.id;
            const isCurrent = currentStep === step.id;

            return (
              <button
                key={step.id}
                type="button"
                onClick={() => {
                  if (step.id < currentStep || validateCurrentStep()) {
                    setCurrentStep(step.id);
                  }
                }}
                className={`px-4 py-3 text-left transition-colors relative border-b-2 ${
                  isCurrent
                    ? "border-primary bg-base-100 text-primary"
                    : isCompleted
                    ? "border-transparent text-base-content hover:bg-base-100/60"
                    : "border-transparent text-base-content/50 hover:bg-base-100/40"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                      isCurrent
                        ? "bg-primary text-white"
                        : isCompleted
                        ? "bg-emerald-600 text-white"
                        : "bg-base-300 text-base-content/60"
                    }`}
                  >
                    {isCompleted ? <CheckCircle2 className="w-3.5 h-3.5" /> : step.id}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold truncate">{step.title}</p>
                    <p className="text-[11px] opacity-70 truncate hidden sm:block">
                      {step.desc}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Step Form Body */}
        <div className="p-5 sm:p-6">
          {currentStep === 1 && (
            <div className="space-y-4">
              <div className="border-b border-base-200 pb-2.5">
                <h3 className="text-sm font-bold text-base-content flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-primary" />
                  Bước 1: Vị trí & Định danh công việc
                </h3>
                <p className="text-xs text-base-content/60 mt-0.5">
                  Xác định chức danh, nhóm ngành nghề và cấp bậc để tiếp cận đúng ứng viên mục tiêu.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Tiêu đề công việc */}
                <div className="space-y-1 md:col-span-2">
                  <label className="text-xs font-semibold text-base-content">
                    Tiêu đề công việc <span className="text-error">*</span>
                  </label>
                  <input
                    type="text"
                    value={jobFormDraft.title}
                    onChange={(e) => handleChange("title", e.target.value)}
                    placeholder="Ví dụ: Senior Frontend Engineer (React / TypeScript)"
                    className={`input input-bordered input-sm w-full text-xs sm:text-sm focus:input-primary ${
                      validationErrors.title ? "input-error" : ""
                    }`}
                  />
                  {validationErrors.title && (
                    <p className="text-xs text-error">{validationErrors.title}</p>
                  )}
                </div>

                {/* Ngành nghề hoạt động */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-base-content">
                    Nhóm ngành nghề <span className="text-error">*</span>
                  </label>
                  <select
                    value={jobFormDraft.industry}
                    onChange={(e) => handleChange("industry", e.target.value)}
                    className="select select-bordered select-sm w-full text-xs sm:text-sm focus:select-primary"
                  >
                    {MASTER_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                    <option value="Khác">Ngành nghề khác</option>
                  </select>
                </div>

                {/* Cấp bậc công việc */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-base-content">
                    Cấp bậc chuyên môn <span className="text-error">*</span>
                  </label>
                  <select
                    value={jobFormDraft.jobLevel}
                    onChange={(e) => handleChange("jobLevel", e.target.value)}
                    className="select select-bordered select-sm w-full text-xs sm:text-sm focus:select-primary"
                  >
                    {JOB_LEVELS.map((lvl) => (
                      <option key={lvl.value} value={lvl.value}>
                        {lvl.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Hình thức làm việc */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-base-content">
                    Hình thức làm việc <span className="text-error">*</span>
                  </label>
                  <select
                    value={jobFormDraft.workMode}
                    onChange={(e) => handleChange("workMode", e.target.value)}
                    className="select select-bordered select-sm w-full text-xs sm:text-sm focus:select-primary"
                  >
                    {WORK_MODES.map((wm) => (
                      <option key={wm.value} value={wm.value}>
                        {wm.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Loại hợp đồng */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-base-content">
                    Loại hợp đồng lao động <span className="text-error">*</span>
                  </label>
                  <select
                    value={jobFormDraft.employmentType}
                    onChange={(e) => handleChange("employmentType", e.target.value)}
                    className="select select-bordered select-sm w-full text-xs sm:text-sm focus:select-primary"
                  >
                    {EMPLOYMENT_TYPES.map((et) => (
                      <option key={et.value} value={et.value}>
                        {et.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Trình độ học vấn */}
                <div className="space-y-1 md:col-span-2">
                  <label className="text-xs font-semibold text-base-content">
                    Yêu cầu trình độ học vấn <span className="text-error">*</span>
                  </label>
                  <select
                    value={jobFormDraft.educationLevel || "NO_REQUIREMENT"}
                    onChange={(e) => handleChange("educationLevel", e.target.value)}
                    className="select select-bordered select-sm w-full text-xs sm:text-sm focus:select-primary"
                  >
                    {EDUCATION_LEVELS.map((el) => (
                      <option key={el.value} value={el.value}>
                        {el.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-4">
              <div className="border-b border-base-200 pb-2.5">
                <h3 className="text-sm font-bold text-base-content flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-primary" />
                  Bước 2: Mức đãi ngộ & Địa điểm làm việc
                </h3>
                <p className="text-xs text-base-content/60 mt-0.5">
                  Mức thu nhập minh bạch giúp ứng viên dễ dàng đánh giá mức độ phù hợp.
                </p>
              </div>

              <div className="space-y-4">
                {/* Lựa chọn loại mức lương */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-base-content">
                    Chế độ lương <span className="text-error">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2.5 max-w-lg">
                    <button
                      type="button"
                      onClick={() => handleChange("salaryType", "RANGE")}
                      className={`px-3 py-2 rounded-md border text-xs font-medium text-center transition-all ${
                        jobFormDraft.salaryType === "RANGE"
                          ? "bg-primary/10 border-primary text-primary font-semibold shadow-xs"
                          : "bg-base-100 border-base-300 text-base-content/70 hover:bg-base-200/50"
                      }`}
                    >
                      Khoảng lương cụ thể (VNĐ)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleChange("salaryType", "NEGOTIABLE")}
                      className={`px-3 py-2 rounded-md border text-xs font-medium text-center transition-all ${
                        jobFormDraft.salaryType === "NEGOTIABLE"
                          ? "bg-primary/10 border-primary text-primary font-semibold shadow-xs"
                          : "bg-base-100 border-base-300 text-base-content/70 hover:bg-base-200/50"
                      }`}
                    >
                      Thỏa thuận theo năng lực
                    </button>
                  </div>
                </div>

                {/* Input khoảng lương */}
                {jobFormDraft.salaryType === "RANGE" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-base-200/40 p-3.5 rounded-none border border-base-200">
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-base-content">
                          Mức lương tối thiểu (VNĐ / tháng) <span className="text-error">*</span>
                        </label>
                        <input
                          type="number"
                          step="1000000"
                          value={jobFormDraft.salaryMin}
                          onChange={(e) => handleChange("salaryMin", e.target.value)}
                          placeholder="15000000"
                          className="input input-bordered input-sm w-full text-xs sm:text-sm focus:input-primary"
                        />
                        <p className="text-2xs text-base-content/50">
                          = {Number(jobFormDraft.salaryMin || 0) / 1000000} triệu VNĐ
                        </p>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-base-content">
                          Mức lương tối đa (VNĐ / tháng)
                        </label>
                        <input
                          type="number"
                          step="1000000"
                          value={jobFormDraft.salaryMax}
                          onChange={(e) => handleChange("salaryMax", e.target.value)}
                          placeholder="25000000"
                          className="input input-bordered input-sm w-full text-xs sm:text-sm focus:input-primary"
                        />
                        <p className="text-2xs text-base-content/50">
                          = {Number(jobFormDraft.salaryMax || 0) / 1000000} triệu VNĐ
                        </p>
                      </div>
                    </div>
                  )}

                {/* Địa điểm làm việc */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-base-content">
                      Tỉnh / Thành phố <span className="text-error">*</span>
                    </label>
                    <select
                      value={jobFormDraft.province}
                      onChange={(e) => handleChange("province", e.target.value)}
                      className="select select-bordered select-sm w-full text-xs sm:text-sm focus:select-primary"
                    >
                      {PROVINCES.map((prov) => (
                        <option key={prov} value={prov}>
                          {prov}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1 md:col-span-2">
                    <label className="text-xs font-semibold text-base-content">
                      Địa chỉ làm việc chi tiết <span className="text-error">*</span>
                    </label>
                    <input
                      type="text"
                      value={jobFormDraft.address}
                      onChange={(e) => handleChange("address", e.target.value)}
                      placeholder="Số tòa nhà, Tên đường, Phường/Xã, Quận/Huyện"
                      className={`input input-bordered input-sm w-full text-xs sm:text-sm focus:input-primary ${
                        validationErrors.address ? "input-error" : ""
                      }`}
                    />
                    {validationErrors.address && (
                      <p className="text-xs text-error">{validationErrors.address}</p>
                    )}
                  </div>
                </div>

                {/* Số lượng, Giờ làm việc & Hạn chót */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-base-content">
                      Số lượng cần tuyển
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={jobFormDraft.quantity}
                      onChange={(e) => handleChange("quantity", e.target.value)}
                      className="input input-bordered input-sm w-full text-xs sm:text-sm focus:input-primary"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-base-content">
                      Thời gian làm việc
                    </label>
                    <input
                      type="text"
                      value={jobFormDraft.workingHours || ""}
                      onChange={(e) => handleChange("workingHours", e.target.value)}
                      placeholder="Thứ 2 - Thứ 6 (08:30 - 17:30)"
                      className="input input-bordered input-sm w-full text-xs sm:text-sm focus:input-primary"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-base-content">
                      Hạn chót nhận hồ sơ
                    </label>
                    <input
                      type="date"
                      min={new Date().toISOString().split("T")[0]}
                      value={jobFormDraft.deadline}
                      onChange={(e) => handleChange("deadline", e.target.value)}
                      className="input input-bordered input-sm w-full text-xs sm:text-sm focus:input-primary"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-4">
              <div className="border-b border-base-200 pb-2.5">
                <h3 className="text-sm font-bold text-base-content flex items-center gap-2">
                  <FileText className="w-4 h-4 text-primary" />
                  Bước 3: Yêu cầu chuyên môn & Quyền lợi
                </h3>
                <p className="text-xs text-base-content/60 mt-0.5">
                  Mô tả chi tiết công việc, các kỹ năng bắt buộc và chính sách đãi ngộ dành cho nhân sự.
                </p>
              </div>

              {/* TagInput Reusable Component */}
              <div className="space-y-1">
                <TagInput
                  label="Kỹ năng chuyên môn yêu cầu *"
                  tags={jobFormDraft.skills}
                  onChange={(newSkills) => handleChange("skills", newSkills)}
                  suggestions={POPULAR_SKILLS}
                  placeholder="Gõ kỹ năng (ví dụ: ReactJS) rồi nhấn Enter..."
                  error={validationErrors.skills}
                  helperText="Ứng viên tìm kiếm công việc theo các từ khóa kỹ năng này."
                />
              </div>

              {/* Kinh nghiệm */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-base-content">
                  Yêu cầu số năm kinh nghiệm
                </label>
                <select
                  value={jobFormDraft.experience}
                  onChange={(e) => handleChange("experience", e.target.value)}
                  className="select select-bordered select-sm w-full text-xs sm:text-sm focus:select-primary"
                >
                  <option value="Không yêu cầu">Không yêu cầu kinh nghiệm</option>
                  <option value="Dưới 1 năm">Dưới 1 năm</option>
                  <option value="1 - 3 năm">1 – 3 năm kinh nghiệm</option>
                  <option value="3 - 5 năm">3 – 5 năm kinh nghiệm</option>
                  <option value="Trên 5 năm">Trên 5 năm kinh nghiệm</option>
                </select>
              </div>

              {/* Mô tả công việc */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-base-content">
                    Mô tả công việc (Job Description) <span className="text-error">*</span>
                  </label>
                  <span className="text-2xs text-base-content/50">
                    {jobFormDraft.description.length} ký tự
                  </span>
                </div>
                <textarea
                  rows={4}
                  value={jobFormDraft.description}
                  onChange={(e) => handleChange("description", e.target.value)}
                  placeholder="Mô tả các trách nhiệm hàng ngày, quy trình làm việc và mục tiêu của vị trí..."
                  className={`textarea textarea-bordered textarea-sm w-full text-xs sm:text-sm focus:textarea-primary leading-relaxed ${
                    validationErrors.description ? "textarea-error" : ""
                  }`}
                />
                {validationErrors.description && (
                  <p className="text-xs text-error">{validationErrors.description}</p>
                )}
              </div>

              {/* Yêu cầu ứng viên (Dynamic List) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-base-content">
                    Yêu cầu ứng viên (Requirements)
                  </label>
                  <button
                    type="button"
                    onClick={() => handleAddItem("requirements")}
                    className="btn btn-ghost btn-xs text-primary gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Thêm yêu cầu
                  </button>
                </div>

                <div className="space-y-2">
                  {jobFormDraft.requirements?.map((req, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="w-6 text-center text-xs text-base-content/40 font-bold">
                        {idx + 1}.
                      </span>
                      <input
                        type="text"
                        value={req}
                        onChange={(e) => handleUpdateItem("requirements", idx, e.target.value)}
                        placeholder={`Yêu cầu số ${idx + 1}...`}
                        className="input input-bordered input-sm flex-1 text-xs sm:text-sm focus:input-primary"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveItem("requirements", idx)}
                        className="btn btn-ghost btn-sm btn-square text-error"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quyền lợi ứng viên (Dynamic List) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-base-content">
                    Quyền lợi & Đãi ngộ (Benefits)
                  </label>
                  <button
                    type="button"
                    onClick={() => handleAddItem("benefits")}
                    className="btn btn-ghost btn-xs text-primary gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Thêm đãi ngộ
                  </button>
                </div>

                <div className="space-y-2">
                  {jobFormDraft.benefits?.map((ben, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="w-6 text-center text-xs text-base-content/40 font-bold">
                        {idx + 1}.
                      </span>
                      <input
                        type="text"
                        value={ben}
                        onChange={(e) => handleUpdateItem("benefits", idx, e.target.value)}
                        placeholder={`Quyền lợi số ${idx + 1}...`}
                        className="input input-bordered input-sm flex-1 text-xs sm:text-sm focus:input-primary"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveItem("benefits", idx)}
                        className="btn btn-ghost btn-sm btn-square text-error"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {currentStep === 4 && (
            <div className="space-y-4">
              {/* Preview Notice */}
              <div className="bg-emerald-50 p-3.5 rounded-none border-l-4 border-emerald-500 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div>
                    <h4 className="font-semibold text-xs sm:text-sm text-emerald-900">
                      Tin tuyển dụng đã sẵn sàng đăng tải
                    </h4>
                    <p className="text-xs text-emerald-800/80">
                      Kiểm tra lại thông tin tóm tắt bên dưới trước khi bấm xuất bản chính thức.
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 shrink-0">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  Sẵn sàng đăng
                </span>
              </div>

              {/* Full Job Preview */}
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-base-200">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                      {jobFormDraft.industry}
                    </p>
                    <h2 className="text-lg sm:text-xl font-bold text-base-content">
                      {jobFormDraft.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-base-content/70 flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-primary" />
                      <span>{companyInfo?.companyName || companyInfo?.name || "Chưa đặt tên công ty"}</span>
                      <span>•</span>
                      <MapPin className="w-4 h-4 text-base-content/50" />
                      <span>{jobFormDraft.province}</span>
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="text-xs text-base-content/60 font-medium">Mức thu nhập</p>
                    <p className="text-base sm:text-lg font-bold text-primary">
                      {jobFormDraft.salaryType === "RANGE"
                        ? jobFormDraft.salaryMax && Number(jobFormDraft.salaryMax) > 0
                          ? `${Number(jobFormDraft.salaryMin || 0) / 1000000} – ${
                              Number(jobFormDraft.salaryMax) / 1000000
                            } triệu VNĐ`
                          : `Từ ${Number(jobFormDraft.salaryMin || 0) / 1000000} triệu VNĐ`
                        : "Thỏa thuận theo năng lực"}
                    </p>
                  </div>
                </div>

                {/* Key Metrics Row */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 p-4 bg-base-200/40 rounded-none border border-base-200">
                  <div>
                    <p className="text-2xs text-base-content/50">Cấp bậc</p>
                    <p className="text-xs font-bold text-base-content mt-0.5">
                      {JOB_LEVELS.find((l) => l.value === jobFormDraft.jobLevel)?.label ||
                        jobFormDraft.jobLevel}
                    </p>
                  </div>
                  <div>
                    <p className="text-2xs text-base-content/50">Hình thức</p>
                    <p className="text-xs font-bold text-base-content mt-0.5">
                      {WORK_MODES.find((w) => w.value === jobFormDraft.workMode)?.label ||
                        jobFormDraft.workMode}
                    </p>
                  </div>
                  <div>
                    <p className="text-2xs text-base-content/50">Trình độ học vấn</p>
                    <p className="text-xs font-bold text-base-content mt-0.5">
                      {EDUCATION_LEVELS.find((el) => el.value === jobFormDraft.educationLevel)?.label ||
                        jobFormDraft.educationLevel ||
                        "Không yêu cầu"}
                    </p>
                  </div>
                  <div>
                    <p className="text-2xs text-base-content/50">Kinh nghiệm</p>
                    <p className="text-xs font-bold text-base-content mt-0.5">
                      {jobFormDraft.experience}
                    </p>
                  </div>
                  <div>
                    <p className="text-2xs text-base-content/50">Giờ làm việc</p>
                    <p className="text-xs font-bold text-base-content mt-0.5">
                      {jobFormDraft.workingHours || "Thứ 2 - Thứ 6"}
                    </p>
                  </div>
                  <div>
                    <p className="text-2xs text-base-content/50">Hạn nộp hồ sơ</p>
                    <p className="text-xs font-bold text-base-content mt-0.5">
                      {jobFormDraft.deadline || "Không giới hạn"}
                    </p>
                  </div>
                </div>

                {/* Skills */}
                <div className="space-y-2">
                  <h4 className="text-sm font-bold text-base-content">Kỹ năng chuyên môn:</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {jobFormDraft.skills.map((s) => (
                      <span
                        key={s}
                        className="px-2.5 py-1 rounded-md bg-base-200 text-base-content text-xs font-medium"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <h4 className="text-sm font-bold text-base-content">Mô tả công việc:</h4>
                  <p className="text-sm text-base-content/80 whitespace-pre-line leading-relaxed">
                    {jobFormDraft.description}
                  </p>
                </div>

                {/* Requirements */}
                {jobFormDraft.requirements?.filter(Boolean).length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-bold text-base-content">Yêu cầu ứng viên:</h4>
                    <ul className="list-disc list-inside space-y-1 text-sm text-base-content/80">
                      {jobFormDraft.requirements.filter(Boolean).map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Benefits */}
                {jobFormDraft.benefits?.filter(Boolean).length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-bold text-base-content">Quyền lợi được hưởng:</h4>
                    <ul className="list-disc list-inside space-y-1 text-sm text-base-content/80">
                      {jobFormDraft.benefits.filter(Boolean).map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Action Footer tích hợp cuối khối form */}
        <div className="px-6 py-4 bg-base-200/30 border-t border-base-200 flex items-center justify-between">
          <div>
            {currentStep > 1 && (
              <button
                type="button"
                onClick={handlePrevStep}
                className="btn btn-ghost btn-sm gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Quay lại</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {currentStep < 4 ? (
              <button
                type="button"
                onClick={handleNextStep}
                className="btn btn-primary btn-sm text-white px-5 gap-1.5"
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
                  className="btn btn-ghost btn-sm gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>Lưu nháp</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSubmit(false)}
                  disabled={saving}
                  className="btn btn-primary btn-sm text-white px-6 gap-1.5"
                >
                  {saving ? (
                    <span className="loading loading-spinner loading-xs" />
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
