import React, { useState, useRef, useEffect } from "react";
import {
  Mail,
  Phone,
  Calendar,
  User as UserIcon,
  MapPin,
  ExternalLink,
  Pencil,
  GraduationCap,
  Briefcase,
  FolderGit2,
  Award as AwardIcon,
  BadgeCheck,
  ChevronDown,
  Check,
} from "lucide-react";

import { SectionCard } from "@/components/common/SectionCard";
import { ProfileHeader } from "./ProfileHeader";
import { ProfileSectionCard } from "./ProfileSectionCard";
import { ProfileTimelineModal } from "./modals/ProfileTimelineModal";
import { AvatarModal } from "./modals/AvatarModal";
import { EditBasicInfoModal } from "./modals/EditBasicInfoModal";
import { SkillsModal } from "./modals/SkillsModal";
import { CareerPreferenceModal } from "./modals/CareerPreferenceModal";
import { ConfirmDeleteModal } from "./modals/ConfirmDeleteModal";

export const JobSeekerProfile = ({
  basicInfo,
  educations = [],
  experiences = [],
  projects = [],
  certificates = [],
  awards = [],
  skills = [],
  careerPreference,
  actions,
}) => {
  const [modalState, setModalState] = useState({
    type: null,
    mode: "create",
    item: null,
  });

  const [deleteLoading, setDeleteLoading] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const statusMenuRef = useRef(null);

  useEffect(() => {
    if (!statusMenuOpen) return;
    const handleClickOutside = (e) => {
      if (statusMenuRef.current && !statusMenuRef.current.contains(e.target)) {
        setStatusMenuOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setStatusMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [statusMenuOpen]);

  const closeModal = () => {
    setModalState({ type: null, mode: "create", item: null });
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      const day = String(d.getDate()).padStart(2, "0");
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const year = d.getFullYear();
      return `${day}/${month}/${year}`;
    } catch {
      return dateStr;
    }
  };

  const formatSalary = (min, max) => {
    if (!min && !max) return null;
    const formatNumber = (num) => {
      if (!num) return "";
      if (num >= 1000000) return `${(num / 1000000).toFixed(0)} triệu`;
      return `${num.toLocaleString("vi-VN")} đ`;
    };
    if (min && max) return `${formatNumber(min)} - ${formatNumber(max)} / tháng`;
    if (min) return `Từ ${formatNumber(min)} / tháng`;
    if (max) return `Đến ${formatNumber(max)} / tháng`;
    return null;
  };

  const getGenderLabel = (g) => {
    if (g === "MALE") return "Nam";
    if (g === "FEMALE") return "Nữ";
    if (g === "OTHER") return "Khác";
    return g || "Chưa cập nhật";
  };

  const renderJobSearchBadge = () => {
    const statusOptions = [
      { value: "LOOKING", label: "Đang tìm việc", dot: "bg-[#1E7B44]" },
      { value: "OPEN_TO_OFFER", label: "Sẵn sàng nhận lời mời", dot: "bg-[#D98218]" },
      { value: "NOT_LOOKING", label: "Không tìm việc", dot: "bg-slate-400" },
    ];
    const status = basicInfo?.jobSearchStatus || "LOOKING";
    const current = statusOptions.find((opt) => opt.value === status) || statusOptions[0];

    const handleSelectStatus = async (nextStatus) => {
      setStatusMenuOpen(false);
      if (nextStatus === status || updatingStatus) return;
      setUpdatingStatus(true);
      try {
        await actions.handleUpdateJobSearchStatus?.(nextStatus);
      } finally {
        setUpdatingStatus(false);
      }
    };

    return (
      <div className="inline-flex items-center gap-2 text-[13px] text-[#465860]">
        <span className="text-[#4F616A]">Trạng thái:</span>
        <div className="relative w-[212px]" ref={statusMenuRef}>
          <button
            type="button"
            disabled={updatingStatus}
            onClick={() => setStatusMenuOpen((prev) => !prev)}
            aria-haspopup="listbox"
            aria-expanded={statusMenuOpen}
            aria-label="Trạng thái tìm việc"
            className="w-full h-8 px-2.5 rounded-[4px] border border-[#D5E2E7] bg-[#F7FAFB] hover:border-[#005F78] inline-flex items-center justify-between gap-2 text-[13px] font-medium text-[#152329] cursor-pointer disabled:opacity-60"
          >
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <span className={`w-2 h-2 rounded-full shrink-0 ${current.dot}`} />
              <span className="truncate">{current.label}</span>
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-[#4F616A] shrink-0" />
          </button>

          {statusMenuOpen && (
            <div
              role="listbox"
              className="absolute left-0 top-full mt-1 w-full bg-white border border-[#D5E2E7] rounded-[4px] shadow-float py-1 z-30"
            >
              {statusOptions.map((opt) => {
                const isSelected = opt.value === status;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelectStatus(opt.value)}
                    className={`w-full px-2.5 py-2 text-left text-[13px] flex items-center justify-between gap-2 cursor-pointer ${
                      isSelected
                        ? "bg-[#EFF6F8] text-[#005F78] font-semibold"
                        : "text-[#465860] hover:bg-[#F7FAFB] hover:text-[#152329]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 min-w-0">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${opt.dot}`} />
                      <span className="truncate">{opt.label}</span>
                    </span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-[#005F78] shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  };

  const handleConfirmDelete = async () => {
    const { item, deleteType } = modalState;
    if (!item) return;

    setDeleteLoading(true);
    const id =
      item.id ||
      item.educationId ||
      item.experienceId ||
      item.projectId ||
      item.certificateId ||
      item.awardId;

    try {
      if (deleteType === "education") await actions.handleDeleteEducation(id);
      if (deleteType === "experience") await actions.handleDeleteExperience(id);
      if (deleteType === "project") await actions.handleDeleteProject(id);
      if (deleteType === "certificate") await actions.handleDeleteCertificate(id);
      if (deleteType === "award") await actions.handleDeleteAward(id);
      closeModal();
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleSaveTimelineItem = async (data) => {
    const { type, mode, item } = modalState;
    const id =
      item?.id ||
      item?.educationId ||
      item?.experienceId ||
      item?.projectId ||
      item?.certificateId ||
      item?.awardId;

    if (type === "education") {
      return mode === "create"
        ? await actions.handleCreateEducation(data)
        : await actions.handleUpdateEducation(id, data);
    }
    if (type === "experience") {
      return mode === "create"
        ? await actions.handleCreateExperience(data)
        : await actions.handleUpdateExperience(id, data);
    }
    if (type === "project") {
      return mode === "create"
        ? await actions.handleCreateProject(data)
        : await actions.handleUpdateProject(id, data);
    }
    if (type === "certificate") {
      return mode === "create"
        ? await actions.handleCreateCertificate(data)
        : await actions.handleUpdateCertificate(id, data);
    }
    if (type === "award") {
      return mode === "create"
        ? await actions.handleCreateAward(data)
        : await actions.handleUpdateAward(id, data);
    }
    return false;
  };

  const renderEditAction = (onClick, label) => (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className="p-1.5 rounded-[4px] text-[#005F78] hover:bg-white border border-transparent hover:border-[#D5E2E7] transition-colors cursor-pointer"
    >
      <Pencil className="w-4 h-4" />
    </button>
  );

  return (
    <div className="space-y-5 font-sans">
      {/* 1. Header Profile Banner */}
      <ProfileHeader
        avatar={basicInfo?.avatar}
        fullName={basicInfo?.fullName || "Nguyễn Minh Anh"}
        role="JOB_SEEKER"
        extra={renderJobSearchBadge()}
        onAvatarClick={() => setModalState({ type: "avatar", mode: "edit", item: null })}
        onEditClick={() => setModalState({ type: "basicInfo", mode: "edit", item: basicInfo })}
      />

      {/* 2. Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Card: Thông tin liên hệ */}
          <SectionCard
            title="Thông tin liên hệ"
            size="sm"
            bodyClassName="p-5"
            rightAction={renderEditAction(
              () => setModalState({ type: "basicInfo", mode: "edit", item: basicInfo }),
              "Chỉnh sửa thông tin liên hệ",
            )}
          >
            <div className="space-y-4 text-[14px]">
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#005F78] mt-0.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] text-[#4F616A] font-semibold">
                    Email
                  </p>
                  <p className="font-medium text-[#152329] break-all mt-0.5">
                    {basicInfo?.contactEmail || "Chưa cập nhật"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#005F78] mt-0.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] text-[#4F616A] font-semibold">
                    Điện thoại
                  </p>
                  <p className="font-medium text-[#152329] tabular-nums mt-0.5">
                    {basicInfo?.phone || "Chưa cập nhật"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Calendar className="w-4 h-4 text-[#005F78] mt-0.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] text-[#4F616A] font-semibold">
                    Ngày sinh
                  </p>
                  <p className="font-medium text-[#152329] tabular-nums mt-0.5">
                    {formatDate(basicInfo?.dateOfBirth) || "Chưa cập nhật"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <UserIcon className="w-4 h-4 text-[#005F78] mt-0.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] text-[#4F616A] font-semibold">
                    Giới tính
                  </p>
                  <p className="font-medium text-[#152329] mt-0.5">
                    {getGenderLabel(basicInfo?.gender)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#005F78] mt-0.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] text-[#4F616A] font-semibold">
                    Địa chỉ
                  </p>
                  <p className="font-medium text-[#152329] mt-0.5">
                    {basicInfo?.address || "Chưa cập nhật"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <svg
                  className="w-4 h-4 text-[#005F78] mt-0.5 shrink-0 fill-current"
                  viewBox="0 0 24 24"
                >
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                </svg>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] text-[#4F616A] font-semibold">
                    GitHub
                  </p>
                  {basicInfo?.githubUrl ? (
                    <a
                      href={basicInfo.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-[#005F78] hover:text-[#9A5506] hover:underline inline-flex items-center gap-1 break-all mt-0.5 transition-colors"
                    >
                      {basicInfo.githubUrl.replace(/^https?:\/\//, "")}
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  ) : (
                    <p className="font-medium text-[#4F616A] mt-0.5">Chưa liên kết</p>
                  )}
                </div>
              </div>
            </div>
          </SectionCard>

          {/* Card: Kỹ năng */}
          <SectionCard
            title="Kỹ năng"
            size="sm"
            bodyClassName="p-5"
            rightAction={renderEditAction(
              () => setModalState({ type: "skills", mode: "edit", item: skills }),
              "Chỉnh sửa kỹ năng",
            )}
          >
            {skills && skills.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {skills.map((skill, index) => {
                  const name = typeof skill === "string" ? skill : skill.skillName || skill.name;
                  return (
                    <span
                      key={name || index}
                      className="inline-flex items-center px-2.5 py-1 rounded-[4px] text-[12px] font-semibold bg-[#E5F2F6] text-[#005F78] border border-[#B8D7E2]"
                    >
                      {name}
                    </span>
                  );
                })}
              </div>
            ) : (
              <p className="text-[13px] text-[#4F616A]">Chưa có thông tin kỹ năng.</p>
            )}
          </SectionCard>

          {/* Card: Mục tiêu nghề nghiệp */}
          <SectionCard
            title="Mục tiêu nghề nghiệp"
            size="sm"
            bodyClassName="p-5"
            rightAction={renderEditAction(
              () =>
                setModalState({
                  type: "careerPreference",
                  mode: "edit",
                  item: careerPreference,
                }),
              "Chỉnh sửa mục tiêu nghề nghiệp",
            )}
          >
            {careerPreference ? (
              <div className="space-y-3.5 text-[13px]">
                <div>
                  <p className="text-[11px] text-[#4F616A] font-semibold">
                    Lương kỳ vọng
                  </p>
                  <p className="font-semibold text-[#9A5506] tabular-nums mt-0.5">
                    {formatSalary(
                      careerPreference.expectedSalaryMin,
                      careerPreference.expectedSalaryMax,
                    ) || "Thỏa thuận"}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] text-[#4F616A] font-semibold">
                    Địa điểm
                  </p>
                  <p className="font-medium text-[#152329] mt-0.5">
                    {careerPreference.preferredLocation || "Linh hoạt / Chưa đặt"}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] text-[#4F616A] font-semibold">
                    Mục tiêu
                  </p>
                  <p className="text-[#465860] mt-0.5 leading-relaxed">
                    {careerPreference.careerGoal || "Chưa có mô tả mục tiêu cụ thể."}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-[13px] text-[#4F616A]">Chưa có thông tin mục tiêu cá nhân.</p>
            )}
          </SectionCard>
        </div>

        {/* Right Column (8 cols) */}
        <div className="lg:col-span-8 space-y-5">
          {/* Card: Học vấn */}
          <ProfileSectionCard
            title="Học vấn"
            icon={GraduationCap}
            items={educations}
            emptyText="Chưa có thông tin học vấn."
            getId={(edu, idx) => edu.educationId || edu.id || idx}
            onAdd={() => setModalState({ type: "education", mode: "create", item: null })}
            onEdit={(edu) => setModalState({ type: "education", mode: "edit", item: edu })}
            onDelete={(edu) =>
              setModalState({
                type: "delete",
                deleteType: "education",
                item: edu,
                itemTitle: edu.institution,
              })
            }
            renderContent={(edu, { isExpanded, toggleExpand }) => (
              <div>
                <h4 className="font-semibold text-[#152329] text-[15px] leading-[22px]">
                  {edu.institution}
                </h4>
                <p className="text-[#005F78] font-medium mt-0.5 text-[14px]">
                  {edu.major}
                </p>
                <p className="text-[12px] text-[#4F616A] tabular-nums mt-1">
                  {formatDate(edu.startDate)} - {edu.endDate ? formatDate(edu.endDate) : "Hiện tại"}
                </p>
                {edu.description && (
                  <div className="mt-2">
                    <p
                      className={`text-[13px] text-[#465860] leading-relaxed whitespace-pre-line ${
                        isExpanded ? "" : "line-clamp-2"
                      }`}
                    >
                      {edu.description}
                    </p>
                    <button
                      type="button"
                      onClick={toggleExpand}
                      className="text-[13px] font-semibold text-[#005F78] mt-1 cursor-pointer"
                    >
                      {isExpanded ? "Ẩn bớt" : "Xem thêm"}
                    </button>
                  </div>
                )}
              </div>
            )}
          />

          {/* Card: Kinh nghiệm làm việc */}
          <ProfileSectionCard
            title="Kinh nghiệm làm việc"
            icon={Briefcase}
            items={experiences}
            emptyText="Chưa có thông tin kinh nghiệm việc làm."
            getId={(exp, idx) => exp.experienceId || exp.id || idx}
            onAdd={() => setModalState({ type: "experience", mode: "create", item: null })}
            onEdit={(exp) => setModalState({ type: "experience", mode: "edit", item: exp })}
            onDelete={(exp) =>
              setModalState({
                type: "delete",
                deleteType: "experience",
                item: exp,
                itemTitle: exp.companyName,
              })
            }
            renderContent={(exp, { isExpanded, toggleExpand }) => (
              <div>
                <h4 className="font-semibold text-[#152329] text-[15px] leading-[22px]">
                  {exp.companyName}
                </h4>
                <p className="text-[#005F78] font-medium mt-0.5 text-[14px]">
                  {exp.position}
                </p>
                <p className="text-[12px] text-[#4F616A] tabular-nums mt-1">
                  {formatDate(exp.startDate)} - {exp.endDate ? formatDate(exp.endDate) : "Hiện tại"}
                </p>
                {exp.description && (
                  <div className="mt-2">
                    <p
                      className={`text-[13px] text-[#465860] leading-relaxed whitespace-pre-line ${
                        isExpanded ? "" : "line-clamp-2"
                      }`}
                    >
                      {exp.description}
                    </p>
                    <button
                      type="button"
                      onClick={toggleExpand}
                      className="text-[13px] font-semibold text-[#005F78] mt-1 cursor-pointer"
                    >
                      {isExpanded ? "Ẩn bớt" : "Xem thêm"}
                    </button>
                  </div>
                )}
              </div>
            )}
          />

          {/* Card: Dự án */}
          <ProfileSectionCard
            title="Dự án"
            icon={FolderGit2}
            items={projects}
            emptyText="Chưa có thông tin dự án."
            getId={(proj, idx) => proj.projectId || proj.id || idx}
            onAdd={() => setModalState({ type: "project", mode: "create", item: null })}
            onEdit={(proj) => setModalState({ type: "project", mode: "edit", item: proj })}
            onDelete={(proj) =>
              setModalState({
                type: "delete",
                deleteType: "project",
                item: proj,
                itemTitle: proj.projectName,
              })
            }
            renderContent={(proj, { isExpanded, toggleExpand }) => (
              <div>
                <h4 className="font-semibold text-[#152329] text-[15px] leading-[22px]">
                  {proj.projectName}
                </h4>
                <p className="text-[#005F78] font-medium mt-0.5 text-[14px]">
                  {proj.position}
                </p>
                <p className="text-[12px] text-[#4F616A] tabular-nums mt-1">
                  {formatDate(proj.startDate)} - {proj.endDate ? formatDate(proj.endDate) : "Hiện tại"}
                </p>
                {proj.description && (
                  <div className="mt-2">
                    <p
                      className={`text-[13px] text-[#465860] leading-relaxed whitespace-pre-line ${
                        isExpanded ? "" : "line-clamp-2"
                      }`}
                    >
                      {proj.description}
                    </p>
                    <button
                      type="button"
                      onClick={toggleExpand}
                      className="text-[13px] font-semibold text-[#005F78] mt-1 cursor-pointer"
                    >
                      {isExpanded ? "Ẩn bớt" : "Xem thêm"}
                    </button>
                  </div>
                )}
              </div>
            )}
          />

          {/* Card: Chứng chỉ */}
          <ProfileSectionCard
            title="Chứng chỉ"
            icon={BadgeCheck}
            items={certificates}
            emptyText="Chưa có thông tin chứng chỉ."
            getId={(cert, idx) => cert.certificateId || cert.id || idx}
            onAdd={() => setModalState({ type: "certificate", mode: "create", item: null })}
            onEdit={(cert) => setModalState({ type: "certificate", mode: "edit", item: cert })}
            onDelete={(cert) =>
              setModalState({
                type: "delete",
                deleteType: "certificate",
                item: cert,
                itemTitle: cert.certificateName,
              })
            }
            renderContent={(cert) => (
              <div>
                <h4 className="font-semibold text-[#152329] text-[15px] leading-[22px]">
                  {cert.certificateName}
                </h4>
                <p className="text-[#005F78] font-medium mt-0.5 text-[14px]">
                  Nơi cấp: {cert.issuer}
                </p>
                <p className="text-[12px] text-[#4F616A] tabular-nums mt-1">
                  Ngày cấp: {formatDate(cert.issueDate)}
                  {cert.expiryDate ? ` · Hết hạn: ${formatDate(cert.expiryDate)}` : " · Không thời hạn"}
                </p>
              </div>
            )}
          />

          {/* Card: Giải thưởng */}
          <ProfileSectionCard
            title="Giải thưởng"
            icon={AwardIcon}
            items={awards}
            emptyText="Chưa có thông tin giải thưởng."
            getId={(aw, idx) => aw.awardId || aw.id || idx}
            onAdd={() => setModalState({ type: "award", mode: "create", item: null })}
            onEdit={(aw) => setModalState({ type: "award", mode: "edit", item: aw })}
            onDelete={(aw) =>
              setModalState({
                type: "delete",
                deleteType: "award",
                item: aw,
                itemTitle: aw.awardName,
              })
            }
            renderContent={(aw, { isExpanded, toggleExpand }) => (
              <div>
                <h4 className="font-semibold text-[#152329] text-[15px] leading-[22px]">
                  {aw.awardName}
                </h4>
                <p className="text-[#005F78] font-medium mt-0.5 text-[14px]">
                  Đơn vị trao: {aw.issuer || "Chưa cập nhật"}
                </p>
                <p className="text-[12px] text-[#4F616A] tabular-nums mt-1">
                  Ngày nhận: {formatDate(aw.awardDate)}
                </p>
                {aw.description && (
                  <div className="mt-2">
                    <p
                      className={`text-[13px] text-[#465860] leading-relaxed whitespace-pre-line ${
                        isExpanded ? "" : "line-clamp-2"
                      }`}
                    >
                      {aw.description}
                    </p>
                    <button
                      type="button"
                      onClick={toggleExpand}
                      className="text-[13px] font-semibold text-[#005F78] mt-1 cursor-pointer"
                    >
                      {isExpanded ? "Ẩn bớt" : "Xem thêm"}
                    </button>
                  </div>
                )}
              </div>
            )}
          />
        </div>
      </div>

      {/* === MODALS MOUNTING === */}
      {modalState.type === "avatar" && (
        <AvatarModal
          isOpen={true}
          onClose={closeModal}
          currentAvatar={basicInfo?.avatar}
          fullName={basicInfo?.fullName}
          onUpload={actions.handleUploadAvatar}
          onDelete={actions.handleDeleteAvatar}
        />
      )}

      {modalState.type === "basicInfo" && (
        <EditBasicInfoModal
          isOpen={true}
          onClose={closeModal}
          initialData={basicInfo}
          onSave={actions.handleUpdateBasicInfo}
        />
      )}

      {["education", "experience", "project", "certificate", "award"].includes(modalState.type) && (
        <ProfileTimelineModal
          isOpen={true}
          type={modalState.type}
          mode={modalState.mode}
          initialData={modalState.item}
          onClose={closeModal}
          onSave={handleSaveTimelineItem}
        />
      )}

      {modalState.type === "skills" && (
        <SkillsModal
          isOpen={true}
          onClose={closeModal}
          initialSkills={skills}
          onSave={actions.handleUpdateSkills}
        />
      )}

      {modalState.type === "careerPreference" && (
        <CareerPreferenceModal
          isOpen={true}
          onClose={closeModal}
          initialData={careerPreference}
          onSave={actions.handleSaveCareerPreference}
        />
      )}

      {modalState.type === "delete" && (
        <ConfirmDeleteModal
          isOpen={true}
          onClose={closeModal}
          itemTitle={modalState.itemTitle}
          loading={deleteLoading}
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
};
