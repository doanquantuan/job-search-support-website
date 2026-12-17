import React, { useState, useEffect, useRef, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  Camera,
  Upload,
  Globe,
  Mail,
  Phone,
  MapPin,
  Clock,
  Calendar,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Plus,
  X,
  Save,
  RotateCcw,
  ShieldCheck,
  HeartHandshake,
  Image as ImageIcon,
  ZoomIn,
  Loader2,
} from "lucide-react";
import { companyApi } from "@/features/company/services/companyApi";
import { ImageLightboxModal } from "@/features/company/components/ImageLightboxModal";
import { SectionCard } from "@/components/common/SectionCard";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { StatusBadge } from "@/components/common/StatusBadge";
import { toast } from "@/store/useToastStore";
import { MASTER_CATEGORIES } from "@/constants/categories";

const MAX_ENV_IMAGES = 10;
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];

const COMPANY_SIZES = [
  { value: "SIZE_1_50", label: "1 - 50 nhân viên (Startup)" },
  { value: "SIZE_51_200", label: "51 - 200 nhân viên (Vừa & Nhỏ)" },
  { value: "SIZE_201_500", label: "201 - 500 nhân viên (Doanh nghiệp vừa)" },
  { value: "SIZE_501_1000", label: "501 - 1.000 nhân viên (Doanh nghiệp lớn)" },
  { value: "SIZE_1001_5000", label: "1.000+ nhân viên (Tập đoàn)" },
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
  "Bà Rịa - Vũng Tàu",
  "Quảng Nam",
  "Thừa Thiên Huế",
  "Khánh Hòa",
].map((prov) => ({ value: prov, label: prov }));

const PRESET_BENEFITS = [
  "Lương tháng 13 & Thưởng KPI",
  "Gói bảo hiểm sức khỏe toàn diện",
  "Trang bị máy tính cá nhân cấu hình cao",
  "Chế độ làm việc kết hợp (Hybrid)",
  "Du lịch & Team Building hàng năm",
  "Trợ cấp ăn trưa & Gửi xe miễn phí",
  "Khám sức khỏe định kỳ hàng năm",
  "Hỗ trợ đào tạo & Thi chứng chỉ",
  "Phòng pantry trà, cà phê & bánh ngọt tự do",
  "14 - 16 ngày phép năm hưởng nguyên lương",
];

const inputClass =
  "w-full h-10 px-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[14px] text-[#152329] placeholder:text-[#6A7C85] focus:outline-none focus:border-[#005F78]";

export const MyCompanyManagementPage = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("general");
  const [newBenefitInput, setNewBenefitInput] = useState("");

  const logoInputRef = useRef(null);
  const envInputRef = useRef(null);

  const [companyData, setCompanyData] = useState({
    id: "",
    companyName: "",
    taxCode: "",
    industry: "Công nghệ thông tin",
    companySize: "SIZE_51_200",
    description: "",
    website: "",
    email: "",
    phone: "",
    province: "TP. Hồ Chí Minh",
    address: "",
    logo: "",
    environmentImages: [],
    workingDays: "Thứ 2 - Thứ 6 (08:30 - 17:30)",
    founded: "",
    verificationStatus: "NOT_REGISTERED",
    benefits: [],
  });

  const [initialData, setInitialData] = useState(null);
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState("");
  const [retainedEnvironments, setRetainedEnvironments] = useState([]);
  const [newEnvItems, setNewEnvItems] = useState([]);
  const [isDraggingEnv, setIsDraggingEnv] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(null);

  const industryOptions = useMemo(
    () => [
      ...MASTER_CATEGORIES.map((cat) => ({ value: cat.name, label: cat.name })),
      { value: "Khác", label: "Khác / Đa ngành" },
    ],
    []
  );

  useEffect(() => {
    const fetchCompany = async () => {
      setLoading(true);
      try {
        const [res, verificationRes] = await Promise.all([
          companyApi.getMyCompany(),
          companyApi.getVerificationStatus().catch(() => null),
        ]);

        const verificationStatus =
          res?.verificationStatus ||
          verificationRes?.verificationStatus ||
          "NOT_REGISTERED";

        if (res) {
          const loaded = {
            id: res.id || res.companyId || "",
            companyName: res.companyName || res.name || "",
            taxCode: res.taxCode || "",
            industry: res.industry || "Công nghệ thông tin",
            companySize: res.companySize || "SIZE_51_200",
            description: res.description || "",
            website: res.website || "",
            email: res.email || "",
            phone: res.phone || "",
            province: res.province || "TP. Hồ Chí Minh",
            address: res.address || "",
            logo: res.logo || "",
            environmentImages: Array.isArray(res.environmentImages)
              ? res.environmentImages
              : [],
            workingDays: res.workingDays || "Thứ 2 - Thứ 6 (08:30 - 17:30)",
            founded: res.foundedYear ? String(res.foundedYear) : res.founded || "",
            verificationStatus,
            benefits: Array.isArray(res.benefits) ? res.benefits : [],
          };
          setCompanyData(loaded);
          setInitialData(loaded);
          setLogoPreview(loaded.logo);
          setRetainedEnvironments(loaded.environmentImages);
        } else {
          const emptyState = {
            id: verificationRes?.companyId || "",
            companyName: verificationRes?.companyName || "",
            taxCode: verificationRes?.taxCode || "",
            industry: verificationRes?.industry || "Công nghệ thông tin",
            companySize: verificationRes?.companySize || "SIZE_51_200",
            description: "",
            website: "",
            email: "",
            phone: "",
            province: verificationRes?.province || "TP. Hồ Chí Minh",
            address: verificationRes?.address || "",
            logo: "",
            environmentImages: [],
            workingDays: "Thứ 2 - Thứ 6 (08:30 - 17:30)",
            founded: "",
            verificationStatus,
            benefits: [],
          };
          setCompanyData(emptyState);
          setInitialData(emptyState);
          setRetainedEnvironments([]);
        }
      } catch (err) {
        console.error("Lỗi khi tải thông tin công ty:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchCompany();
  }, []);

  const handleInputChange = (field, value) => {
    setCompanyData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type)) {
      toast.warning("Định dạng không hợp lệ", "Logo chỉ hỗ trợ định dạng JPG, PNG hoặc WEBP.");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      toast.warning("Kích thước quá lớn", "Vui lòng chọn ảnh logo dưới 5MB.");
      e.target.value = "";
      return;
    }
    if (logoPreview && logoPreview.startsWith("blob:")) {
      URL.revokeObjectURL(logoPreview);
    }
    setLogoFile(file);
    const url = URL.createObjectURL(file);
    setLogoPreview(url);
    e.target.value = "";
  };

  const addEnvironmentFiles = (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    const currentTotal = retainedEnvironments.length + newEnvItems.length;
    const remainingSlots = MAX_ENV_IMAGES - currentTotal;

    if (remainingSlots <= 0) {
      toast.warning(
        "Đã đạt giới hạn ảnh",
        `Mỗi công ty chỉ được lưu tối đa ${MAX_ENV_IMAGES} ảnh môi trường làm việc.`
      );
      return;
    }

    const validItems = [];
    let skippedType = 0;
    let skippedSize = 0;

    for (const file of files) {
      if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type)) {
        skippedType++;
        continue;
      }
      if (file.size > MAX_IMAGE_SIZE_BYTES) {
        skippedSize++;
        continue;
      }
      if (validItems.length >= remainingSlots) {
        break;
      }
      validItems.push({
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    if (skippedType > 0) {
      toast.warning(
        "Định dạng không hỗ trợ",
        `Đã bỏ qua ${skippedType} tệp không phải JPG, PNG hoặc WEBP.`
      );
    }
    if (skippedSize > 0) {
      toast.warning(
        "Ảnh vượt quá 5MB",
        `Đã bỏ qua ${skippedSize} ảnh có dung lượng lớn hơn 5MB.`
      );
    }
    if (files.length - skippedType - skippedSize > remainingSlots) {
      toast.info(
        "Chỉ thêm tối đa số ảnh còn trống",
        `Hệ thống chỉ nhận thêm ${remainingSlots} ảnh để không vượt quá ${MAX_ENV_IMAGES} ảnh.`
      );
    }

    if (validItems.length > 0) {
      setNewEnvItems((prev) => [...prev, ...validItems]);
      toast.info(
        `Đã thêm ${validItems.length} ảnh môi trường`,
        "Nhấn 'Lưu thay đổi' để tải lên hệ thống."
      );
    }
  };

  const handleGoToEnvironmentsSection = () => {
    setActiveTab("culture");
    setTimeout(() => {
      const el = document.getElementById("company-environments-section");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 120);
  };

  const handleEnvFileChange = (e) => {
    addEnvironmentFiles(e.target.files);
    e.target.value = "";
  };

  const handleEnvDrop = (e) => {
    e.preventDefault();
    setIsDraggingEnv(false);
    addEnvironmentFiles(e.dataTransfer?.files);
  };

  const handleRemoveRetainedEnv = (urlToRemove) => {
    setRetainedEnvironments((prev) => prev.filter((url) => url !== urlToRemove));
  };

  const handleRemoveNewEnv = (idToRemove) => {
    setNewEnvItems((prev) => {
      const target = prev.find((item) => item.id === idToRemove);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((item) => item.id !== idToRemove);
    });
  };

  const handleAddBenefit = (benefit) => {
    const trimmed = (benefit || newBenefitInput).trim();
    if (!trimmed) return;
    if (companyData.benefits.includes(trimmed)) {
      toast.warning("Đã tồn tại", "Phúc lợi này đã có trong danh sách");
      return;
    }
    setCompanyData((prev) => ({
      ...prev,
      benefits: [...prev.benefits, trimmed],
    }));
    setNewBenefitInput("");
  };

  const handleRemoveBenefit = (indexToRemove) => {
    setCompanyData((prev) => ({
      ...prev,
      benefits: prev.benefits.filter((_, idx) => idx !== indexToRemove),
    }));
  };

  const handleResetForm = () => {
    if (initialData) {
      if (logoPreview && logoPreview.startsWith("blob:")) {
        URL.revokeObjectURL(logoPreview);
      }
      newEnvItems.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });
      setCompanyData(initialData);
      setLogoPreview(initialData.logo);
      setLogoFile(null);
      setRetainedEnvironments(initialData.environmentImages || []);
      setNewEnvItems([]);
      toast.info("Đã khôi phục dữ liệu ban đầu");
    }
  };

  const isVerified = Boolean(
    companyData.verificationStatus === "APPROVED" &&
      companyData.companyName &&
      companyData.taxCode
  );
  const isPending = companyData.verificationStatus === "PENDING";
  const isRejected = companyData.verificationStatus === "REJECTED";
  const isNotRegistered =
    !companyData.verificationStatus ||
    companyData.verificationStatus === "NOT_REGISTERED";

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!companyData.companyName.trim()) {
      toast.error("Thiếu thông tin", "Vui lòng nhập tên công ty");
      return;
    }
    if (!companyData.email.trim()) {
      toast.error("Thiếu thông tin", "Vui lòng nhập email liên hệ");
      return;
    }

    if (isNotRegistered) {
      toast.warning(
        "Cần xác thực tài khoản",
        "Doanh nghiệp chưa hoàn tất khởi tạo pháp lý. Vui lòng chuyển sang trang 'Xác thực công ty' để tải lên Giấy phép kinh doanh (GPKD)."
      );
      return;
    }

    if (retainedEnvironments.length + newEnvItems.length > MAX_ENV_IMAGES) {
      toast.error(
        "Vượt quá giới hạn ảnh",
        `Mỗi công ty chỉ được lưu tối đa ${MAX_ENV_IMAGES} ảnh môi trường làm việc.`
      );
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      const profileFields = [
        "companyName",
        "companySize",
        "industry",
        "description",
        "website",
        "email",
        "phone",
        "province",
        "address",
        "founded",
      ];
      profileFields.forEach((key) => {
        if (companyData[key] !== undefined && companyData[key] !== null) {
          formData.append(key, companyData[key]);
        }
      });

      formData.append("retainedEnvironments", JSON.stringify(retainedEnvironments));

      if (logoFile) {
        formData.append("logo", logoFile);
      }
      newEnvItems.forEach((item) => {
        formData.append("environments", item.file);
      });

      const updated = await companyApi.updateMyCompany(formData);

      if (logoPreview && logoPreview.startsWith("blob:")) {
        URL.revokeObjectURL(logoPreview);
      }
      newEnvItems.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });

      const syncedEnvs = Array.isArray(updated?.environmentImages)
        ? updated.environmentImages
        : retainedEnvironments;
      const syncedLogo = updated?.logo ?? companyData.logo;

      const syncedData = {
        ...companyData,
        companyName: updated?.companyName ?? companyData.companyName,
        companySize: updated?.companySize ?? companyData.companySize,
        industry: updated?.industry ?? companyData.industry,
        description: updated?.description ?? companyData.description,
        website: updated?.website ?? companyData.website,
        email: updated?.email ?? companyData.email,
        phone: updated?.phone ?? companyData.phone,
        province: updated?.province ?? companyData.province,
        address: updated?.address ?? companyData.address,
        logo: syncedLogo,
        environmentImages: syncedEnvs,
      };

      setCompanyData(syncedData);
      setInitialData(syncedData);
      setLogoPreview(syncedLogo);
      setLogoFile(null);
      setRetainedEnvironments(syncedEnvs);
      setNewEnvItems([]);

      toast.success(
        "Cập nhật thành công",
        "Thông tin công ty, logo và ảnh môi trường đã được lưu lên hệ thống."
      );
    } catch (err) {
      console.warn("Lỗi cập nhật công ty:", err.message);
      if (err.response?.status === 404) {
        toast.warning(
          "Chưa đăng ký doanh nghiệp",
          "Vui lòng thực hiện Xác thực công ty (tải lên GPKD) để khởi tạo hồ sơ doanh nghiệp."
        );
      } else {
        toast.error("Lỗi cập nhật", err.response?.data?.message || err.message);
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-[4px] border border-[#D5E2E7] flex flex-col items-center justify-center min-h-[45vh] gap-3">
        <Loader2 className="w-6 h-6 text-[#005F78] animate-spin" />
        <p className="text-[13px] text-[#6A7C85]">Đang tải hồ sơ doanh nghiệp...</p>
      </div>
    );
  }

  const combinedEnvPreviews = [
    ...retainedEnvironments.map((url) => ({ type: "saved", id: url, url })),
    ...newEnvItems.map((item) => ({ type: "new", id: item.id, url: item.previewUrl })),
  ];
  const allEnvUrlsForLightbox = combinedEnvPreviews.map((item) => item.url);
  const totalEnvCount = combinedEnvPreviews.length;

  return (
    <div className="space-y-6 pb-16">
      <ImageLightboxModal
        images={allEnvUrlsForLightbox}
        currentIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
        altPrefix={`Ảnh môi trường ${companyData.companyName || "công ty"}`}
      />

      <input
        ref={envInputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleEnvFileChange}
      />

      {/* Top Cover Banner & Brand Identity */}
      <div className="rounded-[4px] overflow-hidden bg-white border border-[#D5E2E7]">
        {/* Banner ảnh môi trường */}
        <div
          className="relative h-48 sm:h-60 group"
          style={{
            backgroundImage: "linear-gradient(270deg, #006D87 0%, #002F3D 74%)",
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingEnv(true);
          }}
          onDragLeave={() => setIsDraggingEnv(false)}
          onDrop={handleEnvDrop}
        >
          {combinedEnvPreviews.length > 0 ? (
            <img
              src={combinedEnvPreviews[0].url}
              alt="Ảnh môi trường công ty"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-white/60 gap-1.5">
              <ImageIcon className="w-10 h-10" />
              <span className="text-[13px] font-medium">Chưa có ảnh môi trường làm việc</span>
            </div>
          )}

          <div
            className={`absolute inset-0 transition-colors ${
              isDraggingEnv
                ? "bg-[#005F78]/45 border-2 border-dashed border-white"
                : "bg-[#00222C]/30"
            }`}
          />

          {/* Top-left count */}
          <div className="absolute top-3 left-4 flex items-center gap-2 z-10">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-[#00222C]/75 text-white text-[12px] font-medium border border-white/15 tabular-nums">
              <ImageIcon className="w-3.5 h-3.5" />
              <span>
                Ảnh môi trường ({totalEnvCount}/{MAX_ENV_IMAGES})
              </span>
            </span>
            {newEnvItems.length > 0 && (
              <span className="px-2 py-1 rounded-[4px] bg-[#D98218] text-white text-[11px] font-semibold tabular-nums">
                +{newEnvItems.length} chờ lưu
              </span>
            )}
          </div>

          {/* Top-right actions */}
          <div className="absolute top-3 right-4 flex items-center gap-2 z-10">
            {totalEnvCount > 0 && (
              <button
                type="button"
                onClick={handleGoToEnvironmentsSection}
                className="h-8 px-3 rounded-[4px] bg-[#00222C]/75 hover:bg-[#00222C] text-white border border-white/20 text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Xem và quản lý toàn bộ ảnh môi trường"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Quản lý ảnh</span>
              </button>
            )}
            <button
              type="button"
              disabled={totalEnvCount >= MAX_ENV_IMAGES}
              onClick={() => envInputRef.current?.click()}
              className="h-8 px-3 rounded-[4px] bg-white hover:bg-[#EFF6F8] disabled:opacity-50 text-[#152329] text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              title={
                totalEnvCount >= MAX_ENV_IMAGES
                  ? `Đã đạt tối đa ${MAX_ENV_IMAGES} ảnh môi trường`
                  : "Chọn nhiều ảnh môi trường làm việc"
              }
            >
              <Upload className="w-3.5 h-3.5 text-[#005F78]" />
              <span>Tải ảnh môi trường</span>
            </button>
          </div>

          {/* Mini thumbnails preview */}
          {combinedEnvPreviews.length > 0 && (
            <div className="absolute bottom-3 right-4 hidden sm:flex items-center gap-1.5 z-10">
              {combinedEnvPreviews.slice(0, 4).map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className="w-12 h-9 rounded-[4px] overflow-hidden border border-white/80 hover:border-[#D98218] transition-colors cursor-pointer"
                  title="Nhấn để phóng to"
                >
                  <img
                    src={item.url}
                    alt={`Preview ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
              {combinedEnvPreviews.length > 4 && (
                <button
                  type="button"
                  onClick={handleGoToEnvironmentsSection}
                  className="w-12 h-9 rounded-[4px] bg-[#00222C]/80 hover:bg-[#00222C] text-white text-[12px] font-semibold border border-white/80 flex items-center justify-center cursor-pointer tabular-nums"
                  title="Xem tất cả ảnh môi trường"
                >
                  +{combinedEnvPreviews.length - 4}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Identity Row */}
        <div className="px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-center sm:items-center gap-4 min-w-0">
            {/* Logo upload box — nền trắng sạch, object-contain không cắt logo */}
            <div className="relative group shrink-0">
              <div className="w-24 h-24 rounded-[4px] bg-white border border-[#D5E2E7] p-2 flex items-center justify-center overflow-hidden">
                {logoPreview ? (
                  <img
                    src={logoPreview}
                    alt={companyData.companyName}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="text-[#005F78] font-bold text-[28px]">
                    {companyData.companyName.charAt(0) || "C"}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="absolute inset-0 rounded-[4px] bg-[#00222C]/65 text-white flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                title="Tải logo mới"
              >
                <Camera className="w-5 h-5 mb-1" />
                <span className="text-[11px] font-medium">Đổi logo</span>
              </button>
              <input
                ref={logoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleLogoUpload}
              />
            </div>

            <div className="text-center sm:text-left min-w-0 space-y-1">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                <h1 className="text-[20px] sm:text-[22px] leading-[28px] font-bold text-[#152329] truncate">
                  {companyData.companyName || "Chưa đặt tên công ty"}
                </h1>
                {isVerified ? (
                  <StatusBadge status="APPROVED" size="sm" />
                ) : isPending ? (
                  <StatusBadge status="PENDING" size="sm" customLabel="Đang chờ duyệt GPKD" />
                ) : isRejected ? (
                  <Link to="/recruiter/verification">
                    <StatusBadge status="REJECTED" size="sm" customLabel="GPKD bị từ chối" />
                  </Link>
                ) : (
                  <Link to="/recruiter/verification">
                    <StatusBadge status="DRAFT" size="sm" customLabel="Chưa xác thực GPKD" />
                  </Link>
                )}
              </div>
              <p className="text-[13px] text-[#6A7C85] flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span>{companyData.industry}</span>
                <span className="text-slate-300">·</span>
                <span>{companyData.province}</span>
                <span className="text-slate-300">·</span>
                <span className="tabular-nums">
                  MST: {companyData.taxCode || "Chưa cập nhật"}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center justify-center sm:justify-end gap-2.5 shrink-0">
            {companyData.id && isVerified ? (
              <Link
                to={`/companies/${companyData.id}`}
                target="_blank"
                rel="noreferrer"
                className="h-9 px-3.5 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] hover:text-[#005F78] text-[13px] font-semibold text-[#152329] inline-flex items-center gap-1.5 transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Xem trang công khai</span>
              </Link>
            ) : null}
            <button
              type="button"
              onClick={handleSubmit}
              disabled={saving}
              className="h-9 px-4 rounded-[4px] bg-[#005F78] hover:bg-[#004457] disabled:opacity-60 text-white text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>{saving ? "Đang lưu..." : "Lưu thay đổi"}</span>
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="px-6 border-t border-[#E5E9F0] flex gap-6 overflow-x-auto bg-[#FAFBFD]">
          {[
            { id: "general", label: "Thông tin chung", icon: Building2 },
            { id: "contact", label: "Liên hệ & Trụ sở", icon: MapPin },
            { id: "culture", label: "Giới thiệu & Phúc lợi", icon: HeartHandshake },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 py-3.5 text-[14px] border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? "text-[#005F78] border-[#005F78] font-semibold"
                    : "text-[#6A7C85] border-transparent hover:text-[#152329] font-medium"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Verification Callout */}
      {!isVerified && (
        <div className="p-4 rounded-[4px] bg-[#F7FAFB] border border-[#E5E9F0] border-l-[3px] border-l-[#D98218] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-[#D98218] shrink-0 mt-0.5" />
            <div className="text-[13px]">
              <p className="font-semibold text-[#152329]">
                {isPending
                  ? "Hồ sơ pháp lý doanh nghiệp đang chờ duyệt xác thực"
                  : isRejected
                  ? "Hồ sơ xác thực GPKD chưa được phê duyệt"
                  : "Doanh nghiệp chưa hoàn tất xác thực giấy phép kinh doanh"}
              </p>
              <p className="text-[#465860] mt-0.5 leading-relaxed">
                {isPending
                  ? "Hồ sơ Giấy phép Đăng ký Kinh doanh đã được gửi và đang chờ ban quản trị kiểm duyệt."
                  : isRejected
                  ? "Hồ sơ xác thực GPKD bị từ chối hoặc cần bổ sung thông tin. Vui lòng kiểm tra để gửi lại."
                  : "Gửi hồ sơ xác thực GPKD để kích hoạt trạng thái xác thực và đăng tin không giới hạn."}
              </p>
            </div>
          </div>
          <Link
            to="/recruiter/verification"
            className="h-9 px-4 rounded-[4px] bg-[#D98218] hover:bg-[#BF6F0E] text-white text-[13px] font-semibold inline-flex items-center shrink-0 transition-colors"
          >
            {isPending ? "Xem tiến độ duyệt" : "Xác thực ngay"}
          </Link>
        </div>
      )}

      {/* Form Content */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {activeTab === "general" && (
          <SectionCard
            title="Hồ sơ pháp lý & Định danh doanh nghiệp"
            subtitle="Thông tin pháp nhân hiển thị trên tin tuyển dụng và trang công khai của doanh nghiệp."
            size="sm"
            bodyClassName="p-6"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-[13px] font-semibold text-[#152329] block">
                  Tên doanh nghiệp chính thức <span className="text-[#C83E2B]">*</span>
                </label>
                <input
                  type="text"
                  value={companyData.companyName}
                  onChange={(e) => handleInputChange("companyName", e.target.value)}
                  placeholder="Ví dụ: Công ty Cổ phần Công nghệ TechFlow"
                  className={inputClass}
                  required
                />
                <p className="text-[12px] text-[#6A7C85]">
                  Nên trùng khớp với tên trên Giấy chứng nhận Đăng ký Kinh doanh.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold text-[#152329] flex items-center justify-between">
                  <span>Mã số thuế (MST)</span>
                  {isVerified && (
                    <span className="text-[12px] text-[#1E7B44] font-medium inline-flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Đã xác thực</span>
                    </span>
                  )}
                </div>

                {/* Lĩnh vực hoạt động */}
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-base-content">
                    Lĩnh vực hoạt động chính <span className="text-error">*</span>
                  </label>
                  <input
                    type="text"
                    value={companyData.industry}
                    onChange={(e) => handleInputChange("industry", e.target.value)}
                    placeholder="Ví dụ: Công nghệ thông tin"
                    className="input input-bordered w-full focus:input-primary"
                  />
                </div>

                {/* Quy mô nhân sự */}
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-base-content">
                    Quy mô nhân sự <span className="text-error">*</span>
                  </label>
                  <select
                    value={companyData.companySize}
                    onChange={(e) => handleInputChange("companySize", e.target.value)}
                    className="select select-bordered w-full focus:select-primary"
                  >
                    {COMPANY_SIZES.map((size) => (
                      <option key={size.value} value={size.value}>
                        {size.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Năm thành lập */}
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-base-content">
                    Năm thành lập
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-base-content/40" />
                    <input
                      type="number"
                      min="1900"
                      max={new Date().getFullYear()}
                      value={companyData.founded}
                      onChange={(e) => handleInputChange("founded", e.target.value)}
                      placeholder="2020"
                      className="input input-bordered w-full pl-10 focus:input-primary"
                    />
                  </div>
                </div>

                {/* Thời gian làm việc */}
                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-sm font-semibold text-base-content">
                    Thời gian làm việc tiêu chuẩn
                  </label>
                  <div className="relative">
                    <Clock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-base-content/40" />
                    <input
                      type="text"
                      value={companyData.workingDays}
                      onChange={(e) => handleInputChange("workingDays", e.target.value)}
                      placeholder="Ví dụ: Thứ 2 - Thứ 6 (08:30 - 17:30)"
                      className="input input-bordered w-full pl-10 focus:input-primary"
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === "contact" && (
            <motion.div
              key="contact"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="bg-base-100 rounded-2xl border border-base-300 p-6 sm:p-8 space-y-6 shadow-xs"
            >
              <div>
                <h3 className="text-lg font-bold text-base-content flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-primary" />
                  Địa chỉ trụ sở & Kênh liên lạc
                </h3>
                <p className="text-sm text-base-content/60 mt-1">
                  Giúp ứng viên dễ dàng định vị địa điểm làm việc và gửi phản hồi tuyển dụng.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold text-[#152329] block">
                  Lĩnh vực hoạt động chính <span className="text-[#C83E2B]">*</span>
                </label>
                <SelectDropdown
                  value={companyData.industry}
                  onChange={(val) => handleInputChange("industry", val)}
                  options={industryOptions}
                  placeholder="Chọn lĩnh vực hoạt động"
                  buttonClassName="w-full"
                  menuWidthClass="w-full"
                  ariaLabel="Lĩnh vực hoạt động chính"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold text-[#152329] block">
                  Quy mô nhân sự <span className="text-[#C83E2B]">*</span>
                </label>
                <SelectDropdown
                  value={companyData.companySize}
                  onChange={(val) => handleInputChange("companySize", val)}
                  options={COMPANY_SIZES}
                  placeholder="Chọn quy mô nhân sự"
                  buttonClassName="w-full"
                  menuWidthClass="w-full"
                  ariaLabel="Quy mô nhân sự"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold text-[#152329] block">
                  Năm thành lập
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6A7C85]" />
                  <input
                    type="number"
                    min="1900"
                    max={new Date().getFullYear()}
                    value={companyData.founded}
                    onChange={(e) => handleInputChange("founded", e.target.value)}
                    placeholder="2020"
                    className={`${inputClass} pl-9 tabular-nums`}
                  />
                </div>
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="text-[13px] font-semibold text-[#152329] block">
                  Thời gian làm việc tiêu chuẩn
                </label>
                <div className="relative">
                  <Clock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6A7C85]" />
                  <input
                    type="text"
                    value={companyData.workingDays}
                    onChange={(e) => handleInputChange("workingDays", e.target.value)}
                    placeholder="Ví dụ: Thứ 2 - Thứ 6 (08:30 - 17:30)"
                    className={`${inputClass} pl-9`}
                  />
                </div>
              </div>
            </div>
          </SectionCard>
        )}

        {activeTab === "contact" && (
          <SectionCard
            title="Địa chỉ trụ sở & Kênh liên lạc"
            subtitle="Giúp ứng viên định vị địa điểm làm việc và liên hệ trực tiếp với bộ phận tuyển dụng."
            size="sm"
            bodyClassName="p-6"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold text-[#152329] block">
                  Tỉnh / Thành phố trụ sở <span className="text-[#C83E2B]">*</span>
                </label>
                <SelectDropdown
                  value={companyData.province}
                  onChange={(val) => handleInputChange("province", val)}
                  options={PROVINCE_OPTIONS}
                  placeholder="Chọn tỉnh / thành phố"
                  buttonClassName="w-full"
                  menuWidthClass="w-full"
                  ariaLabel="Tỉnh / Thành phố trụ sở"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold text-[#152329] block">
                  Website công ty
                </label>
                <div className="relative">
                  <Globe className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6A7C85]" />
                  <input
                    type="url"
                    value={companyData.website}
                    onChange={(e) => handleInputChange("website", e.target.value)}
                    placeholder="https://company.example.com"
                    className={`${inputClass} pl-9`}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold text-[#152329] block">
                  Email tuyển dụng / liên hệ <span className="text-[#C83E2B]">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6A7C85]" />
                  <input
                    type="email"
                    value={companyData.email}
                    onChange={(e) => handleInputChange("email", e.target.value)}
                    placeholder="hr@company.example.com"
                    className={`${inputClass} pl-9`}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold text-[#152329] block">
                  Hotline / Điện thoại tuyển dụng
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6A7C85]" />
                  <input
                    type="tel"
                    value={companyData.phone}
                    onChange={(e) => handleInputChange("phone", e.target.value)}
                    placeholder="028 3822 9999"
                    className={`${inputClass} pl-9 tabular-nums`}
                  />
                </div>
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="text-[13px] font-semibold text-[#152329] block">
                  Địa chỉ chi tiết văn phòng <span className="text-[#C83E2B]">*</span>
                </label>
                <input
                  type="text"
                  value={companyData.address}
                  onChange={(e) => handleInputChange("address", e.target.value)}
                  placeholder="Số tầng, Tên tòa nhà, Tên đường, Phường/Xã, Quận/Huyện"
                  className={inputClass}
                  required
                />
              </div>
            </div>
          </SectionCard>
        )}

        {activeTab === "culture" && (
          <SectionCard
            title="Môi trường làm việc & Chế độ phúc lợi"
            subtitle="Chia sẻ văn hóa doanh nghiệp, chế độ đãi ngộ và hình ảnh văn phòng thực tế."
            size="sm"
            bodyClassName="p-6 space-y-6"
          >
            {/* Mô tả công ty */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[13px] font-semibold text-[#152329]">
                  Mô tả / Giới thiệu về doanh nghiệp <span className="text-[#C83E2B]">*</span>
                </label>
                <span className="text-[12px] text-[#6A7C85] tabular-nums">
                  {companyData.description.length} ký tự
                </span>
              </div>
              <textarea
                rows={6}
                value={companyData.description}
                onChange={(e) => handleInputChange("description", e.target.value)}
                placeholder="Chia sẻ sứ mệnh, sản phẩm, văn hóa làm việc và thành tựu nổi bật của doanh nghiệp..."
                className="w-full p-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[14px] text-[#152329] placeholder:text-[#6A7C85] leading-relaxed focus:outline-none focus:border-[#005F78]"
                required
              />
            </div>

            {/* Danh sách phúc lợi */}
            <div className="space-y-3 pt-2 border-t border-[#E5E9F0]">
              <div className="flex items-center justify-between">
                <label className="text-[13px] font-semibold text-[#152329]">
                  Chế độ đãi ngộ & Phúc lợi ({companyData.benefits.length})
                </label>
                <span className="text-[12px] text-[#6A7C85]">Nhấn dấu × để gỡ</span>
              </div>

              <div className="flex flex-wrap gap-2 min-h-[48px] p-3 bg-[#FAFBFD] rounded-[4px] border border-[#D5E2E7]">
                {companyData.benefits.map((benefit, index) => (
                  <span
                    key={benefit}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] text-[12px] font-semibold bg-[#E5F2F6] text-[#005F78] border border-[#B8D7E2]"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#005F78] shrink-0" />
                    <span>{benefit}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveBenefit(index)}
                      className="rounded-[2px] p-0.5 text-[#005F78]/70 hover:text-[#005F78] hover:bg-white/60 transition-colors cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}

                {companyData.benefits.length === 0 && (
                  <span className="text-[13px] text-[#6A7C85] py-0.5">
                    Chưa có phúc lợi nào được thêm. Chọn gợi ý bên dưới hoặc tự nhập mới.
                  </span>
                )}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newBenefitInput}
                  onChange={(e) => setNewBenefitInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddBenefit();
                    }
                  }}
                  placeholder="Nhập đãi ngộ đặc biệt khác rồi bấm Thêm..."
                  className="flex-1 h-9 px-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[13px] text-[#152329] placeholder:text-[#6A7C85] focus:outline-none focus:border-[#005F78]"
                />
                <button
                  type="button"
                  onClick={() => handleAddBenefit()}
                  disabled={!newBenefitInput.trim()}
                  className="h-9 px-4 rounded-[4px] bg-[#005F78] hover:bg-[#004457] disabled:opacity-50 text-white text-[13px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm</span>
                </button>
              </div>

              <div className="space-y-1.5 pt-1">
                <p className="text-[12px] font-medium text-[#6A7C85]">
                  Gợi ý phúc lợi phổ biến:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_BENEFITS.map((item) => {
                    const isAdded = companyData.benefits.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        disabled={isAdded}
                        onClick={() => handleAddBenefit(item)}
                        className={`h-7 px-2.5 rounded-[4px] border text-[12px] font-medium transition-colors ${
                          isAdded
                            ? "border-[#E5E9F0] bg-[#F7FAFB] text-[#94A3B8] line-through cursor-not-allowed"
                            : "border-[#D5E2E7] bg-white text-[#465860] hover:border-[#005F78] hover:text-[#005F78] cursor-pointer"
                        }`}
                      >
                        + {item}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Hình ảnh môi trường làm việc */}
            <div
              id="company-environments-section"
              className="space-y-3 pt-5 border-t border-[#E5E9F0]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label className="text-[14px] font-semibold text-[#152329] flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-[#005F78]" />
                    <span>
                      Hình ảnh môi trường làm việc ({totalEnvCount}/{MAX_ENV_IMAGES})
                    </span>
                  </label>
                  <p className="text-[12px] text-[#6A7C85] mt-0.5">
                    Ảnh văn phòng, không gian làm việc, hoạt động nội bộ (JPG, PNG, WEBP — tối đa 5MB/ảnh).
                  </p>
                </div>
                {totalEnvCount < MAX_ENV_IMAGES && (
                  <button
                    type="button"
                    onClick={() => envInputRef.current?.click()}
                    className="h-8 px-3 rounded-[4px] border border-[#005F78] bg-white text-[#005F78] hover:bg-[#005F78] hover:text-white text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Thêm ảnh ({MAX_ENV_IMAGES - totalEnvCount} còn trống)</span>
                  </button>
                )}
              </div>

              {totalEnvCount < MAX_ENV_IMAGES && (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingEnv(true);
                  }}
                  onDragLeave={() => setIsDraggingEnv(false)}
                  onDrop={handleEnvDrop}
                  onClick={() => envInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      envInputRef.current?.click();
                    }
                  }}
                  className={`rounded-[4px] border-2 border-dashed p-6 text-center transition-colors cursor-pointer ${
                    isDraggingEnv
                      ? "border-[#005F78] bg-[#EFF6F8]"
                      : "border-[#D5E2E7] bg-[#FAFBFD] hover:border-[#005F78]"
                  }`}
                >
                  <Upload className="w-7 h-7 text-[#005F78] mx-auto mb-2" />
                  <p className="text-[14px] font-semibold text-[#152329]">
                    Kéo thả nhiều ảnh vào đây hoặc nhấn để chọn tệp
                  </p>
                  <p className="text-[12px] text-[#6A7C85] mt-1">
                    JPG, PNG, WEBP · tối đa 5MB/ảnh · tối đa {MAX_ENV_IMAGES} ảnh
                  </p>
                </div>
              )}

              {combinedEnvPreviews.length > 0 && (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {combinedEnvPreviews.map((item, idx) => (
                      <div
                        key={item.id}
                        className="relative aspect-4/3 rounded-[4px] overflow-hidden bg-[#F4F7F9] border border-[#D5E2E7] group"
                      >
                        <img
                          src={item.url}
                          alt={`Ảnh môi trường ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />

                        {item.type === "new" && (
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-[4px] text-[11px] font-semibold bg-[#D98218] text-white">
                            Chờ lưu
                          </span>
                        )}

                        <div className="absolute inset-0 bg-[#00222C]/0 group-hover:bg-[#00222C]/45 transition-colors flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={() => setLightboxIndex(idx)}
                            className="w-8 h-8 rounded-[4px] bg-white text-[#152329] hover:text-[#005F78] inline-flex items-center justify-center cursor-pointer"
                            title="Xem phóng to"
                            aria-label="Xem phóng to"
                          >
                            <ZoomIn className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              item.type === "saved"
                                ? handleRemoveRetainedEnv(item.url)
                                : handleRemoveNewEnv(item.id)
                            }
                            className="w-8 h-8 rounded-[4px] bg-[#C83E2B] hover:bg-[#A63222] text-white inline-flex items-center justify-center cursor-pointer"
                            title="Gỡ ảnh"
                            aria-label="Gỡ ảnh"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-[12px] text-[#6A7C85]">
                    Mọi thay đổi thêm/gỡ ảnh môi trường và logo sẽ được áp dụng khi bạn nhấn{" "}
                    <strong className="text-[#152329]">Lưu thay đổi</strong>.
                  </p>
                </div>
              )}
            </div>
          </SectionCard>
        )}

        {/* Sticky Save Footer */}
        <div className="bg-white rounded-[4px] border border-[#D5E2E7] p-4 shadow-float flex flex-col sm:flex-row items-center justify-between gap-3 sticky bottom-4 z-20">
          <p className="text-[13px] text-[#6A7C85]">
            Cập nhật đầy đủ thông tin doanh nghiệp và hình ảnh văn phòng giúp tăng tỷ lệ ứng viên quan tâm.
          </p>

          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end shrink-0">
            <button
              type="button"
              onClick={handleResetForm}
              className="h-9 px-3.5 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] text-[13px] font-semibold text-[#465860] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Khôi phục</span>
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-9 px-5 rounded-[4px] bg-[#005F78] hover:bg-[#004457] disabled:opacity-60 text-white text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>{saving ? "Đang lưu thay đổi..." : "Lưu thay đổi"}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default MyCompanyManagementPage;
