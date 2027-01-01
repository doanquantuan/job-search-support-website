import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  Save,
  ArrowLeft,
  Plus,
  Trash2,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { jobApi } from "@/features/job/services/jobApi";
import { useRecruiterJobStore } from "@/store/useRecruiterJobStore";
import { MASTER_CATEGORIES } from "@/constants/categories";
import { TagInput } from "@/components/common/TagInput";
import { StatusBadge } from "@/components/common/StatusBadge";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { toast } from "@/store/useToastStore";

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
  "Không yêu cầu",
  "Dưới 1 năm",
  "1 - 3 năm",
  "3 - 5 năm",
  "Trên 5 năm",
].map((exp) => ({ value: exp, label: exp }));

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

const STATUS_OPTIONS = [
  { value: "PUBLISHED", label: "Công khai (Đang tuyển)" },
  { value: "DRAFT", label: "Bản nháp" },
  { value: "CLOSED", label: "Đã đóng nhận đơn" },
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
  "Docker",
  "Figma",
  "AWS",
  "Tiếng Anh giao tiếp",
];

const parseDateToInputFormat = (dateVal) => {
  if (!dateVal) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateVal)) return dateVal;
  try {
    const d = new Date(dateVal);
    if (!isNaN(d.getTime())) {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    }
  } catch (_e) {}
  return "";
};

const parseMultilineToList = (val, fallback = []) => {
  if (Array.isArray(val) && val.length > 0) return val;
  if (typeof val === "string" && val.trim().length > 0) {
    const lines = val
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    if (lines.length > 0) return lines;
  }
  return fallback;
};

const inputClass =
  "w-full h-10 px-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[14px] text-[#152329] placeholder:text-[#4F616A] focus:outline-none focus:border-[#005F78]";

export const EditJobPostPage = () => {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const { updateJobPost } = useRecruiterJobStore();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState(null);
  const [dbOccupations, setDbOccupations] = useState([]);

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
    if (formData?.industry) pushName(formData.industry);
    if (names.length === 0) {
      MASTER_CATEGORIES.forEach((cat) => pushName(cat.name));
    }

    return [
      ...names.map((name) => ({ value: name, label: name })),
      ...(seen.has("khác") ? [] : [{ value: "Khác", label: "Khác" }]),
    ];
  }, [dbOccupations, formData?.industry]);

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
  }, []);

  useEffect(() => {
    const loadJob = async () => {
      setLoading(true);
      try {
        const job = await jobApi.getJobById(jobId);
        if (job) {
          setFormData({
            title: job.title || "",
            industry: job.industry || "Công nghệ thông tin",
            jobLevel:
              job.rawJobLevel ||
              (JOB_LEVELS.some((l) => l.value === job.jobLevel)
                ? job.jobLevel
                : "MIDDLE"),
            workMode:
              job.rawWorkMode ||
              (WORK_MODES.some((m) => m.value === job.workMode)
                ? job.workMode
                : "HYBRID"),
            employmentType:
              job.rawEmploymentType ||
              (EMPLOYMENT_TYPES.some((e) => e.value === job.employmentType)
                ? job.employmentType
                : "FULL_TIME"),
            educationLevel:
              job.rawEducationLevel ||
              (EDUCATION_LEVELS.some((el) => el.value === job.educationLevel)
                ? job.educationLevel
                : "NO_REQUIREMENT"),
            workingHours: job.workingHours || "",
            quantity: job.vacancies || job.quantity || 1,
            salaryType:
              job.salaryType === "NEGOTIABLE" ? "NEGOTIABLE" : "RANGE",
            salaryMin: job.salaryMin != null ? Number(job.salaryMin) : "",
            salaryMax: job.salaryMax != null ? Number(job.salaryMax) : "",
            province: job.province || "",
            address: job.address || "",
            deadline: parseDateToInputFormat(job.rawDeadline || job.deadline),
            experience: job.experience || "",
            skills: Array.isArray(job.skills) ? job.skills : [],
            description: job.description || "",
            requirements: parseMultilineToList(job.requirements, [""]),
            benefits: parseMultilineToList(job.benefits, [""]),
            status: job.status || "PUBLISHED",
          });
        } else {
          toast.error("Không tìm thấy tin", "Tin tuyển dụng không tồn tại hoặc đã bị xóa.");
          navigate("/recruiter/jobs");
        }
      } catch (err) {
        toast.error("Lỗi tải tin tuyển dụng", err.message);
      } finally {
        setLoading(false);
      }
    };

    loadJob();
  }, [jobId]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleAddItem = (field) => {
    setFormData((prev) => ({
      ...prev,
      [field]: [...(prev[field] || []), ""],
    }));
  };

  const handleUpdateItem = (field, index, value) => {
    setFormData((prev) => {
      const list = [...(prev[field] || [])];
      list[index] = value;
      return { ...prev, [field]: list };
    });
  };

  const handleRemoveItem = (field, index) => {
    setFormData((prev) => {
      const list = [...(prev[field] || [])];
      list.splice(index, 1);
      return { ...prev, [field]: list.length > 0 ? list : [""] };
    });
  };

  const isLocked =
    formData?.status === "BANNED" || formData?.status === "AUTO_HIDDEN";

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isLocked) {
      toast.error(
        "Không thể chỉnh sửa",
        "Tin tuyển dụng đang bị khóa hoặc tạm ẩn bởi quản trị viên."
      );
      return;
    }
    if (!formData.title.trim()) {
      toast.error("Thiếu thông tin", "Vui lòng nhập tiêu đề vị trí tuyển dụng.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...formData,
        vacancies: Number(formData.quantity) || 1,
        requirements: (formData.requirements || [])
          .map((item) => (typeof item === "string" ? item.trim() : ""))
          .filter(Boolean),
        benefits: (formData.benefits || [])
          .map((item) => (typeof item === "string" ? item.trim() : ""))
          .filter(Boolean),
      };
      await updateJobPost(jobId, payload);
      navigate("/recruiter/jobs");
    } catch {
      // error handled in store
    } finally {
      setSaving(false);
    }
  };

  if (loading || !formData) {
    return (
      <div className="bg-white rounded-[4px] border border-[#D5E2E7] flex flex-col items-center justify-center min-h-[40vh] gap-3">
        <Loader2 className="w-6 h-6 text-[#005F78] animate-spin" />
        <p className="text-[13px] text-[#4F616A]">Đang tải tin tuyển dụng…</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Header Bar */}
      <div className="flex items-center gap-3">
        <Link
          to="/recruiter/jobs"
          className="h-9 w-9 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] text-[#465860] hover:text-[#005F78] inline-flex items-center justify-center transition-colors shrink-0"
          title="Quay lại danh sách tin"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-[22px] leading-[28px] font-semibold text-[#152329] tracking-tight">
            Chỉnh sửa tin tuyển dụng
          </h1>
          <StatusBadge status={formData.status} size="sm" />
        </div>
      </div>

      {isLocked && (
        <div className="p-4 rounded-[4px] border border-red-200 bg-red-50 text-red-800 flex items-start gap-3 text-[13px]">
          <AlertCircle className="w-5 h-5 text-[#C83E2B] shrink-0 mt-0.5" />
          <div>
            <strong>Tin tuyển dụng đang bị khóa/tạm ẩn:</strong> Quản trị viên hoặc hệ thống kiểm duyệt đã khóa tin này do vi phạm quy định. Bạn không thể chỉnh sửa nội dung hoặc tự mở lại trạng thái tuyển dụng.
          </div>
        </div>
      )}

      {/* Unified Form Container */}
      <div className="bg-white rounded-[4px] border border-[#D5E2E7]">
        <div className="divide-y divide-[#E5E9F0]">
          {/* Thông tin vị trí */}
          <section className="p-5 sm:p-6 space-y-5">
            <h2 className="text-[15px] font-semibold text-[#152329]">
              Thông tin vị trí
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-[13px] font-medium text-[#152329] block">
                  Tiêu đề công việc <span className="text-[#C83E2B]">*</span>
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => handleChange("title", e.target.value)}
                  placeholder="Ví dụ: Senior React Developer / Kế toán trưởng"
                  className={inputClass}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-medium text-[#152329] block">
                  Nhóm ngành nghề
                </label>
                <SelectDropdown
                  value={formData.industry}
                  onChange={(val) => handleChange("industry", val)}
                  options={industryOptions}
                  placeholder="Chọn ngành nghề"
                  buttonClassName="w-full"
                  menuWidthClass="w-full"
                  ariaLabel="Nhóm ngành nghề"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-medium text-[#152329] block">
                  Cấp bậc
                </label>
                <SelectDropdown
                  value={formData.jobLevel}
                  onChange={(val) => handleChange("jobLevel", val)}
                  options={JOB_LEVELS}
                  placeholder="Chọn cấp bậc"
                  buttonClassName="w-full"
                  menuWidthClass="w-full"
                  ariaLabel="Cấp bậc"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-medium text-[#152329] block">
                  Hình thức làm việc
                </label>
                <SelectDropdown
                  value={formData.workMode}
                  onChange={(val) => handleChange("workMode", val)}
                  options={WORK_MODES}
                  placeholder="Chọn hình thức làm việc"
                  buttonClassName="w-full"
                  menuWidthClass="w-full"
                  ariaLabel="Hình thức làm việc"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-medium text-[#152329] block">
                  Loại hợp đồng
                </label>
                <SelectDropdown
                  value={formData.employmentType}
                  onChange={(val) => handleChange("employmentType", val)}
                  options={EMPLOYMENT_TYPES}
                  placeholder="Chọn loại hợp đồng"
                  buttonClassName="w-full"
                  menuWidthClass="w-full"
                  ariaLabel="Loại hợp đồng"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-medium text-[#152329] block">
                  Trình độ học vấn
                </label>
                <SelectDropdown
                  value={formData.educationLevel}
                  onChange={(val) => handleChange("educationLevel", val)}
                  options={EDUCATION_LEVELS}
                  placeholder="Chọn trình độ học vấn"
                  buttonClassName="w-full"
                  menuWidthClass="w-full"
                  ariaLabel="Trình độ học vấn"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-medium text-[#152329] block">
                  Kinh nghiệm
                </label>
                <SelectDropdown
                  value={formData.experience}
                  onChange={(val) => handleChange("experience", val)}
                  options={EXPERIENCE_OPTIONS}
                  placeholder="Chọn kinh nghiệm"
                  buttonClassName="w-full"
                  menuWidthClass="w-full"
                  ariaLabel="Kinh nghiệm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-medium text-[#152329] block">
                  Số lượng tuyển
                </label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={formData.quantity}
                  onChange={(e) => handleChange("quantity", e.target.value)}
                  className={`${inputClass} tabular-nums`}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-medium text-[#152329] block">
                  Thời gian làm việc
                </label>
                <input
                  type="text"
                  value={formData.workingHours}
                  onChange={(e) => handleChange("workingHours", e.target.value)}
                  placeholder="Thứ 2 - Thứ 6 (08:30 - 17:30)"
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          {/* Lương & Địa điểm */}
          <section className="p-5 sm:p-6 space-y-5">
            <h2 className="text-[15px] font-semibold text-[#152329]">
              Lương & Địa điểm
            </h2>

            <div className="space-y-3">
              <label className="text-[13px] font-medium text-[#152329] block">
                Chế độ lương
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg">
                <button
                  type="button"
                  onClick={() => handleChange("salaryType", "RANGE")}
                  className={`h-10 px-4 rounded-[4px] border text-[13px] transition-colors cursor-pointer ${
                    formData.salaryType === "RANGE"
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
                    formData.salaryType === "NEGOTIABLE"
                      ? "border-[#005F78] bg-[#005F78] text-white font-semibold"
                      : "border-[#D5E2E7] bg-white text-[#465860] hover:border-[#005F78] font-medium"
                  }`}
                >
                  Thỏa thuận theo năng lực
                </button>
              </div>

              {formData.salaryType === "RANGE" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div className="space-y-1.5">
                    <label className="text-[13px] font-medium text-[#152329] block">
                      Mức lương tối thiểu (VNĐ / tháng)
                    </label>
                    <input
                      type="number"
                      step="1000000"
                      value={formData.salaryMin}
                      onChange={(e) => handleChange("salaryMin", e.target.value)}
                      placeholder="15000000"
                      className={`${inputClass} tabular-nums`}
                    />
                    <p className="text-[12px] text-[#4F616A] tabular-nums">
                      = {Number(formData.salaryMin || 0) / 1000000} triệu VNĐ
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[13px] font-medium text-[#152329] block">
                      Mức lương tối đa (VNĐ / tháng)
                    </label>
                    <input
                      type="number"
                      step="1000000"
                      value={formData.salaryMax}
                      onChange={(e) => handleChange("salaryMax", e.target.value)}
                      placeholder="25000000"
                      className={`${inputClass} tabular-nums`}
                    />
                    <p className="text-[12px] text-[#4F616A] tabular-nums">
                      = {Number(formData.salaryMax || 0) / 1000000} triệu VNĐ
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[13px] font-medium text-[#152329] block">
                  Tỉnh / Thành phố
                </label>
                <SelectDropdown
                  value={formData.province}
                  onChange={(val) => handleChange("province", val)}
                  options={PROVINCE_OPTIONS}
                  placeholder="Chọn tỉnh / thành phố"
                  buttonClassName="w-full"
                  menuWidthClass="w-full"
                  ariaLabel="Tỉnh / Thành phố"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-medium text-[#152329] block">
                  Hạn chót nhận hồ sơ
                </label>
                <input
                  type="date"
                  value={formData.deadline}
                  onChange={(e) => handleChange("deadline", e.target.value)}
                  className={`${inputClass} tabular-nums`}
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="text-[13px] font-medium text-[#152329] block">
                  Địa chỉ làm việc chi tiết
                </label>
                <input
                  type="text"
                  autoComplete="off"
                  value={formData.address}
                  onChange={(e) => handleChange("address", e.target.value)}
                  placeholder="Số tòa nhà, Tên đường, Phường/Xã, Quận/Huyện"
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          {/* Yêu cầu & Quyền lợi */}
          <section className="p-5 sm:p-6 space-y-5">
            <h2 className="text-[15px] font-semibold text-[#152329]">
              Yêu cầu & Quyền lợi
            </h2>

            <TagInput
              label="Kỹ năng chuyên môn *"
              tags={formData.skills}
              onChange={(newSkills) => handleChange("skills", newSkills)}
              suggestions={POPULAR_SKILLS}
              placeholder="Gõ kỹ năng (ví dụ: ReactJS) rồi nhấn Enter..."
            />

            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-[#152329] block">
                Mô tả công việc
              </label>
              <textarea
                rows={5}
                value={formData.description}
                onChange={(e) => handleChange("description", e.target.value)}
                className="w-full p-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[14px] text-[#152329] placeholder:text-[#4F616A] leading-relaxed focus:outline-none focus:border-[#005F78]"
                placeholder="Mô tả các nhiệm vụ và trách nhiệm chính của vị trí..."
              />
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-[13px] font-medium text-[#152329]">
                  Yêu cầu ứng viên
                </label>
                <button
                  type="button"
                  onClick={() => handleAddItem("requirements")}
                  className="h-8 px-3 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] text-[#005F78] text-[12px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm dòng</span>
                </button>
              </div>

              <div className="space-y-2">
                {formData.requirements?.map((req, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={req}
                      onChange={(e) => handleUpdateItem("requirements", idx, e.target.value)}
                      className="flex-1 h-9 px-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[13px] text-[#152329] placeholder:text-[#4F616A] focus:outline-none focus:border-[#005F78]"
                      placeholder="Nhập yêu cầu ứng viên..."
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
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-[13px] font-medium text-[#152329]">
                  Quyền lợi
                </label>
                <button
                  type="button"
                  onClick={() => handleAddItem("benefits")}
                  className="h-8 px-3 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] text-[#005F78] text-[12px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm dòng</span>
                </button>
              </div>

              <div className="space-y-2">
                {formData.benefits?.map((ben, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={ben}
                      onChange={(e) => handleUpdateItem("benefits", idx, e.target.value)}
                      className="flex-1 h-9 px-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[13px] text-[#152329] placeholder:text-[#4F616A] focus:outline-none focus:border-[#005F78]"
                      placeholder="Nhập quyền lợi ứng viên..."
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
            </div>

            <div className="space-y-1.5 max-w-xs">
              <label className="text-[13px] font-medium text-[#152329] block">
                Trạng thái tin tuyển dụng
              </label>
              <SelectDropdown
                value={formData.status}
                onChange={(val) => handleChange("status", val)}
                options={STATUS_OPTIONS}
                placeholder="Chọn trạng thái"
                buttonClassName="w-full"
                menuWidthClass="w-full"
                ariaLabel="Trạng thái tin tuyển dụng"
              />
            </div>
          </section>
        </div>

        {/* Footer Action Bar (cố định cuối form, cuộn tự nhiên theo trang) */}
        <div className="bg-[#FAFBFD] border-t border-[#E5E9F0] px-5 sm:px-6 py-4 rounded-b-[4px] flex items-center justify-end gap-2.5">
          <Link
            to="/recruiter/jobs"
            className="h-9 px-4 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] text-[13px] font-semibold text-[#465860] inline-flex items-center transition-colors"
          >
            Hủy bỏ
          </Link>
          <button
            type="submit"
            disabled={saving || isLocked}
            className="h-9 px-5 rounded-[4px] bg-[#005F78] hover:bg-[#004457] disabled:opacity-60 disabled:cursor-not-allowed text-white text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{saving ? "Đang lưu..." : "Lưu thay đổi"}</span>
          </button>
        </div>
      </div>
    </form>
  );
};

export default EditJobPostPage;
