import React, { useState, useEffect } from "react";
import {
  ShieldCheck,
  FileText,
  UploadCloud,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ExternalLink,
  Check,
  RefreshCw,
  Info,
  Loader2,
} from "lucide-react";
import { companyApi } from "@/features/company/services/companyApi";
import { useToastStore } from "@/store/useToastStore";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import cvPdfIcon from "@/assets/cv-pdf-icon.svg";

const COMPANY_SIZE_OPTIONS = [
  { value: "SIZE_1_50", label: "1 - 50 nhân viên" },
  { value: "SIZE_51_200", label: "51 - 200 nhân viên" },
  { value: "SIZE_201_500", label: "201 - 500 nhân viên" },
  { value: "SIZE_501_1000", label: "501 - 1.000 nhân viên" },
  { value: "SIZE_1001_5000", label: "1.000+ nhân viên" },
];

const inputClass =
  "w-full h-10 px-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[14px] text-[#152329] placeholder:text-[#4F616A] focus:outline-none focus:border-[#005F78]";

export const CompanyVerificationPage = () => {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [verification, setVerification] = useState(null);
  const [isResubmitting, setIsResubmitting] = useState(false);
  const [licenseUrl, setLicenseUrl] = useState(null);

  const [formData, setFormData] = useState({
    companyName: "",
    taxCode: "",
    industry: "",
    companySize: "SIZE_51_200",
    province: "TP. Hồ Chí Minh",
    address: "",
    phone: "",
    email: "",
    website: "",
  });

  const [selectedFile, setSelectedFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [formErrors, setFormErrors] = useState({});

  const showToast = useToastStore((state) => state.showToast);

  const loadData = async () => {
    setLoading(true);
    try {
      const statusRes = await companyApi.getVerificationStatus();
      setVerification(statusRes);

      if (statusRes) {
        setFormData((prev) => ({
          ...prev,
          companyName: statusRes.companyName || prev.companyName,
          taxCode: statusRes.taxCode || prev.taxCode,
          industry:
            statusRes.industry || prev.industry || "Công nghệ thông tin & Phần mềm",
          companySize: statusRes.companySize || prev.companySize,
          province: statusRes.province || prev.province,
          address: statusRes.address || prev.address,
          phone: statusRes.phone || prev.phone,
          email: statusRes.email || prev.email,
        }));
      }

      companyApi
        .getLicenseUrl()
        .then((res) => {
          if (res?.url) setLicenseUrl(res.url);
        })
        .catch(() => {});
    } catch (err) {
      console.warn("Không thể tải trạng thái xác thực:", err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const validateAndSetFile = (file) => {
    const validTypes = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
    if (!validTypes.includes(file.type)) {
      showToast?.({
        type: "error",
        message: "Chỉ chấp nhận tệp định dạng PDF, JPG, PNG hoặc WEBP.",
      });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast?.({
        type: "error",
        message: "Dung lượng tệp giấy phép kinh doanh không được vượt quá 10MB.",
      });
      return;
    }
    setSelectedFile(file);
    setFormErrors((prev) => ({ ...prev, file: null }));
  };

  const validateForm = () => {
    const errors = {};
    if (!formData.companyName?.trim()) errors.companyName = "Tên công ty là bắt buộc.";
    if (!formData.taxCode?.trim()) {
      errors.taxCode = "Mã số thuế là bắt buộc.";
    } else if (!/^[0-9]{10}(-[0-9]{3})?$/.test(formData.taxCode.trim())) {
      errors.taxCode =
        "Mã số thuế gồm 10 số (hoặc 10 số kèm 3 số chi nhánh, vd: 0101234567).";
    }
    if (!formData.address?.trim()) errors.address = "Địa chỉ trụ sở là bắt buộc.";
    if (!formData.phone?.trim()) errors.phone = "Số điện thoại liên hệ là bắt buộc.";
    if (!formData.email?.trim()) errors.email = "Email doanh nghiệp là bắt buộc.";
    if (
      !selectedFile &&
      !verification?.businessLicenseUrl &&
      verification?.verificationStatus !== "APPROVED"
    ) {
      errors.file = "Vui lòng đính kèm tệp Giấy phép kinh doanh.";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    const body = new FormData();
    Object.keys(formData).forEach((key) => {
      if (formData[key]) body.append(key, formData[key]);
    });
    if (selectedFile) {
      body.append("businessLicense", selectedFile);
    }

    try {
      if (verification?.verificationStatus === "REJECTED" || isResubmitting) {
        await companyApi.updateVerification(body);
      } else {
        await companyApi.registerVerification(body);
      }

      showToast?.({
        type: "success",
        message:
          "Đã nộp hồ sơ xác thực doanh nghiệp thành công. Quản trị viên sẽ xét duyệt trong 24-48 giờ làm việc.",
      });

      setIsResubmitting(false);
      setVerification((prev) => ({
        ...prev,
        ...formData,
        verificationStatus: "PENDING",
        submittedAt: new Date().toISOString(),
        rejectionReason: null,
        rejectReason: null,
      }));
    } catch (err) {
      showToast?.({
        type: "error",
        message:
          err.response?.data?.message ||
          err.message ||
          "Gửi hồ sơ thất bại. Vui lòng kiểm tra lại.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const status = verification?.verificationStatus || "NOT_SUBMITTED";
  const isApproved = status === "APPROVED";
  const isPending = status === "PENDING";
  const isRejected = status === "REJECTED";

  const activeStep = isApproved ? 3 : isPending ? 2 : 1;

  const steps = [
    { id: 1, title: "Nộp hồ sơ pháp lý", desc: "Điền mã số thuế & giấy phép kinh doanh" },
    { id: 2, title: "Quản trị viên thẩm định", desc: "Đối chiếu hồ sơ trong 24–48 giờ làm việc" },
    { id: 3, title: "Hoàn tất xác thực", desc: "Cấp trạng thái xác thực doanh nghiệp" },
  ];

  return (
    <div className="space-y-5 pb-12">
      {/* Header Bar (directly on canvas) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] leading-[28px] font-semibold text-[#152329] tracking-tight">
            Xác thực doanh nghiệp
          </h1>
          <p className="text-[13px] text-[#4F616A] mt-1">
            Xác minh tư cách pháp nhân để mở đầy đủ quyền đăng tin tuyển dụng và gia tăng độ tin cậy với ứng viên.
          </p>
        </div>

        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="h-9 px-3.5 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] hover:text-[#005F78] text-[13px] font-semibold text-[#465860] inline-flex items-center gap-1.5 transition-colors cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Làm mới</span>
        </button>
      </div>

      {loading && !verification ? (
        <div className="bg-white rounded-[4px] border border-[#D5E2E7]">
          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E5E9F0] border-b border-[#E5E9F0]">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="p-5 flex items-center gap-3.5">
                <div className="w-9 h-9 rounded-[4px] bg-[#E5E9F0] shrink-0" />
                <div className="space-y-2 flex-1">
                  <div className="h-3.5 w-32 bg-[#E5E9F0] rounded-[4px]" />
                  <div className="h-3 w-44 bg-[#EFF6F8] rounded-[4px]" />
                </div>
              </div>
            ))}
          </div>
          <div className="p-6 space-y-3">
            <div className="h-4 w-56 bg-[#E5E9F0] rounded-[4px]" />
            <div className="h-3.5 w-80 bg-[#EFF6F8] rounded-[4px]" />
          </div>
        </div>
      ) : (
        <>
          {/* Status Callouts (kept distinct when active so legal status alerts stand out clearly) */}
          {isApproved && (
            <div className="p-4 rounded-[4px] bg-[#F0F9F3] border border-[#B7E1C4] flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#1E7B44] shrink-0 mt-0.5" />
              <div className="text-[13px]">
                <h4 className="font-semibold text-[#152329]">
                  Doanh nghiệp đã được xác thực chính thức
                </h4>
                <p className="text-[#465860] mt-0.5 leading-relaxed">
                  Hồ sơ pháp lý của bạn đã được Quản trị viên phê duyệt. Tất cả tin tuyển dụng của công ty sẽ hiển thị trạng thái đã xác thực.
                </p>
              </div>
            </div>
          )}

          {isPending && (
            <div className="p-4 rounded-[4px] bg-[#FEF5E7] border border-[#F3D19E] flex items-start gap-3">
              <Clock className="w-5 h-5 text-[#9A5506] shrink-0 mt-0.5" />
              <div className="text-[13px]">
                <h4 className="font-semibold text-[#152329]">
                  Hồ sơ xác thực đang trong hàng đợi phê duyệt
                </h4>
                <p className="text-[#465860] mt-0.5 leading-relaxed">
                  Bạn đã nộp hồ sơ ngày{" "}
                  <strong className="text-[#152329] tabular-nums">
                    {new Date(verification?.submittedAt || Date.now()).toLocaleDateString("vi-VN")}
                  </strong>
                  . Đội ngũ kiểm duyệt đang đối chiếu mã số thuế và giấy phép kinh doanh.
                </p>
              </div>
            </div>
          )}

          {isRejected && (
            <div className="p-4 rounded-[4px] bg-[#FEF2F2] border border-[#FECACA] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-[#C83E2B] shrink-0 mt-0.5" />
                <div className="text-[13px]">
                  <h4 className="font-semibold text-[#C83E2B]">Hồ sơ xác thực bị từ chối</h4>
                  <p className="text-[#465860] mt-0.5 leading-relaxed">
                    <strong className="text-[#152329]">Lý do:</strong>{" "}
                    {verification?.rejectionReason ||
                      verification?.rejectReason ||
                      "Ảnh chụp giấy phép kinh doanh bị mờ hoặc mã số thuế chưa trùng khớp."}
                  </p>
                </div>
              </div>
              {!isResubmitting && (
                <button
                  type="button"
                  onClick={() => setIsResubmitting(true)}
                  className="h-9 px-4 rounded-[4px] bg-[#C83E2B] hover:bg-[#A63222] text-white text-[13px] font-semibold shrink-0 transition-colors cursor-pointer"
                >
                  Nộp bổ sung hồ sơ
                </button>
              )}
            </div>
          )}

          {/* Unified Verification Card: 3-Step Strip + Form Body + Integrated Footer */}
          <div className="bg-white rounded-[4px] border border-[#D5E2E7]">
            {/* 3-Step Verification Progress Strip */}
            <div
              className={`grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E5E9F0] ${
                !isApproved || isResubmitting ? "border-b border-[#E5E9F0]" : ""
              }`}
            >
              {steps.map((step) => {
                const isDone = activeStep > step.id || (step.id === 3 && isApproved);
                const isCurrent = activeStep === step.id && !isDone;

                return (
                  <div key={step.id} className="p-5 flex items-center gap-3.5">
                    <div
                      className={`w-9 h-9 rounded-[4px] flex items-center justify-center font-semibold text-[13px] tabular-nums shrink-0 ${
                        isDone
                          ? "bg-[#1E7B44] text-white"
                          : isCurrent
                          ? "bg-[#005F78] text-white"
                          : "bg-[#F4F7F9] border border-[#D5E2E7] text-[#4F616A]"
                      }`}
                    >
                      {isDone ? <Check className="w-4 h-4 stroke-[2.5]" /> : step.id}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-[14px] text-[#152329]">{step.title}</p>
                      <p className="text-[12px] text-[#4F616A] mt-0.5">{step.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Main Verification Form */}
            {(!isApproved || isResubmitting) && (
              <form onSubmit={handleSubmit}>
                <div className="p-5 sm:p-6 space-y-5">
                  <div className="pb-4 border-b border-[#E5E9F0]">
                    <h2 className="text-[15px] font-semibold text-[#152329]">
                      Thông tin pháp lý doanh nghiệp
                    </h2>
                    <p className="text-[12px] text-[#4F616A] mt-0.5">
                      Vui lòng cung cấp thông tin trùng khớp với Giấy chứng nhận đăng ký kinh doanh.
                    </p>
                  </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-[13px] font-semibold text-[#152329] block">
                  Tên doanh nghiệp chính thức <span className="text-[#C83E2B]">*</span>
                </label>
                <input
                  type="text"
                  value={formData.companyName}
                  onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                  placeholder="Ví dụ: CÔNG TY TNHH CÔNG NGHỆ TECHFLOW"
                  className={`${inputClass} ${
                    formErrors.companyName ? "border-[#C83E2B]" : ""
                  }`}
                />
                {formErrors.companyName && (
                  <p className="text-[12px] text-[#C83E2B]">{formErrors.companyName}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold text-[#152329] block">
                  Mã số thuế <span className="text-[#C83E2B]">*</span>
                </label>
                <input
                  type="text"
                  value={formData.taxCode}
                  onChange={(e) => setFormData({ ...formData, taxCode: e.target.value })}
                  placeholder="Ví dụ: 0316892345"
                  className={`${inputClass} tabular-nums ${
                    formErrors.taxCode ? "border-[#C83E2B]" : ""
                  }`}
                />
                {formErrors.taxCode && (
                  <p className="text-[12px] text-[#C83E2B]">{formErrors.taxCode}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold text-[#152329] block">
                  Lĩnh vực kinh doanh <span className="text-[#C83E2B]">*</span>
                </label>
                <input
                  type="text"
                  value={formData.industry}
                  onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                  placeholder="Ví dụ: Công nghệ thông tin & Phần mềm"
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold text-[#152329] block">
                  Quy mô nhân sự
                </label>
                <SelectDropdown
                  value={formData.companySize}
                  onChange={(val) => setFormData({ ...formData, companySize: val })}
                  options={COMPANY_SIZE_OPTIONS}
                  placeholder="Chọn quy mô nhân sự"
                  buttonClassName="w-full"
                  menuWidthClass="w-full"
                  ariaLabel="Quy mô nhân sự"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold text-[#152329] block">
                  Tỉnh / Thành phố
                </label>
                <input
                  type="text"
                  value={formData.province}
                  onChange={(e) => setFormData({ ...formData, province: e.target.value })}
                  placeholder="TP. Hồ Chí Minh"
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-[13px] font-semibold text-[#152329] block">
                  Địa chỉ trụ sở chính <span className="text-[#C83E2B]">*</span>
                </label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Tòa nhà, Số nhà, Đường, Phường/Xã, Quận/Huyện"
                  className={`${inputClass} ${
                    formErrors.address ? "border-[#C83E2B]" : ""
                  }`}
                />
                {formErrors.address && (
                  <p className="text-[12px] text-[#C83E2B]">{formErrors.address}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold text-[#152329] block">
                  Số điện thoại liên hệ <span className="text-[#C83E2B]">*</span>
                </label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="028 3822 9999"
                  className={`${inputClass} tabular-nums ${
                    formErrors.phone ? "border-[#C83E2B]" : ""
                  }`}
                />
                {formErrors.phone && (
                  <p className="text-[12px] text-[#C83E2B]">{formErrors.phone}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold text-[#152329] block">
                  Email nhận thông báo <span className="text-[#C83E2B]">*</span>
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="contact@company.example"
                  className={`${inputClass} ${
                    formErrors.email ? "border-[#C83E2B]" : ""
                  }`}
                />
                {formErrors.email && (
                  <p className="text-[12px] text-[#C83E2B]">{formErrors.email}</p>
                )}
              </div>
            </div>

            {/* File Upload */}
            <div className="pt-2 space-y-2">
              <label className="text-[13px] font-semibold text-[#152329] flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-[#005F78]" />
                <span>Tệp Giấy phép đăng ký kinh doanh (GPKD)</span>
                <span className="text-[#C83E2B]">*</span>
              </label>

              <div
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                className={`relative border-2 border-dashed rounded-[4px] p-6 sm:p-8 text-center transition-colors ${
                  dragActive
                    ? "border-[#005F78] bg-[#EFF6F8]"
                    : "border-[#D5E2E7] hover:border-[#005F78] bg-[#FAFBFD]"
                }`}
              >
                <input
                  type="file"
                  id="license-file-input"
                  onChange={handleFileChange}
                  accept=".pdf,image/png,image/jpeg,image/webp"
                  className="hidden"
                />

                <div className="flex flex-col items-center justify-center space-y-2.5">
                  {selectedFile ? (
                    <>
                      <img src={cvPdfIcon} alt="" className="w-11 h-14 object-contain" />
                      <div className="space-y-1">
                        <p className="font-semibold text-[14px] text-[#152329]">
                          {selectedFile.name}
                        </p>
                        <p className="text-[12px] text-[#4F616A] tabular-nums">
                          Dung lượng: {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                        <button
                          type="button"
                          onClick={() => setSelectedFile(null)}
                          className="text-[12px] font-semibold text-[#C83E2B] hover:underline pt-1 inline-block cursor-pointer"
                        >
                          Chọn tệp khác
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <UploadCloud className="w-8 h-8 text-[#005F78]" />
                      <div className="space-y-1">
                        <p className="font-medium text-[14px] text-[#152329]">
                          Kéo thả tệp vào đây, hoặc{" "}
                          <label
                            htmlFor="license-file-input"
                            className="text-[#005F78] hover:text-[#9A5506] hover:underline font-semibold cursor-pointer"
                          >
                            duyệt tìm tệp
                          </label>
                        </p>
                        <p className="text-[12px] text-[#4F616A]">
                          Hỗ trợ PDF, JPG, PNG, WEBP (tối đa 10 MB)
                        </p>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {formErrors.file && (
                <p className="text-[12px] text-[#C83E2B]">{formErrors.file}</p>
              )}

              {licenseUrl && (
                <div className="flex items-center gap-2 text-[13px] text-[#465860] pt-1">
                  <Info className="w-4 h-4 text-[#005F78] shrink-0" />
                  <span>Hồ sơ hiện tại đã có tệp GPKD:</span>
                  <a
                    href={licenseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#005F78] hover:text-[#9A5506] hover:underline inline-flex items-center gap-1 font-semibold"
                  >
                    <span>Xem tệp đã tải lên</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>

                </div>

                {/* Submit Actions (integrated footer bar) */}
                <div className="bg-[#FAFBFD] border-t border-[#E5E9F0] px-5 sm:px-6 py-4 rounded-b-[4px] flex items-center justify-end gap-2.5">
                  {isResubmitting && (
                    <button
                      type="button"
                      onClick={() => setIsResubmitting(false)}
                      className="h-10 px-4 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] text-[13px] font-semibold text-[#465860] transition-colors cursor-pointer"
                    >
                      Hủy bỏ
                    </button>
                  )}

                  <button
                    type="submit"
                    disabled={submitting || isPending}
                    className="h-10 px-5 rounded-[4px] bg-[#005F78] hover:bg-[#004457] disabled:opacity-50 text-white text-[14px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Đang gửi hồ sơ...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4" />
                        <span>
                          {isResubmitting ? "Cập nhật hồ sơ xác thực" : "Gửi hồ sơ thẩm định"}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default CompanyVerificationPage;
