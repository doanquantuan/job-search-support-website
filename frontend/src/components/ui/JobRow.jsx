import React from "react";
import { useNavigate } from "react-router-dom";
import { Bookmark } from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { Tag } from "./Tag";
import { Salary } from "./Salary";
import { StatusTrack } from "./StatusTrack";

const WORK_MODE_LABEL = {
  ONSITE: "Tại văn phòng",
  HYBRID: "Hybrid",
  REMOTE: "Remote",
};

const LEVEL_LABEL = {
  INTERN: "Intern",
  FRESHER: "Fresher",
  JUNIOR: "Junior",
  MIDDLE: "Middle",
  SENIOR: "Senior",
  LEAD: "Lead",
  MANAGER: "Manager",
};

const EMPLOYMENT_LABEL = {
  FULL_TIME: "Full-time",
  PART_TIME: "Part-time",
  CONTRACT: "Contract",
  INTERNSHIP: "Thực tập",
  FREELANCE: "Freelance",
};

const formatRelativeDate = (rawDate) => {
  if (!rawDate) return "";
  const d = new Date(rawDate);
  if (isNaN(d.getTime())) return "";
  const diffDays = Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return "Hôm nay";
  if (diffDays === 1) return "Hôm qua";
  if (diffDays < 30) return `${diffDays} ngày trước`;
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
};

const getDeadlineDaysLeft = (rawDeadline) => {
  if (!rawDeadline || rawDeadline === "Đang tuyển") return null;
  const dmyMatch = String(rawDeadline).match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  const d = dmyMatch
    ? new Date(Number(dmyMatch[3]), Number(dmyMatch[2]) - 1, Number(dmyMatch[1]), 23, 59, 59)
    : new Date(rawDeadline);
  if (isNaN(d.getTime())) return null;
  return Math.ceil((d.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
};

export const JobRow = ({
  job,
  compact = false,
  selected = false,
  isSaved = false,
  applicationStatus = null,
  onToggleSave,
  onSelect,
  className = "",
}) => {
  const navigate = useNavigate();
  const jid = job.id || job.jobId;
  const companyName =
    job.companyName || job.company?.companyName || job.company?.name || "Doanh nghiệp";
  const companyLogo = job.logo || job.companyLogo || job.company?.logo;
  const location = job.province || job.location || "Việt Nam";
  const workMode = WORK_MODE_LABEL[job.workMode] || null;

  const rawSkills = Array.isArray(job.skills) ? job.skills.filter(Boolean) : [];
  const fallbackTags =
    rawSkills.length === 0
      ? [
          LEVEL_LABEL[job.jobLevel],
          EMPLOYMENT_LABEL[job.employmentType],
          job.experience && !String(job.experience).includes("Không yêu cầu")
            ? job.experience
            : null,
        ].filter(Boolean)
      : [];

  const allTags = rawSkills.length > 0 ? rawSkills : fallbackTags;
  const visibleTags = allTags.slice(0, compact ? 3 : 4);
  const extraTagCount = Math.max(0, allTags.length - visibleTags.length);

  const postedLabel = formatRelativeDate(job.publishedAt || job.createdAt);
  const daysLeft = getDeadlineDaysLeft(job.rawDeadline || job.deadline);
  const isUrgent = daysLeft !== null && daysLeft >= 0 && daysLeft <= 3;

  const handleClick = () => {
    if (onSelect) {
      onSelect(job);
    } else {
      navigate(`/jobs/${jid}`);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleClick();
        }
      }}
      className={`group flex items-start gap-3.5 px-4 py-3.5 border-b border-slate-200 border-l-[3px] transition-colors duration-150 cursor-pointer ${
        selected
          ? "bg-[#EFF6F8] border-l-[#005F78]"
          : "bg-white border-l-transparent hover:bg-slate-50 hover:border-l-[#005F78]/60"
      } ${className}`}
    >
      <CompanyLogo
        src={companyLogo}
        name={companyName}
        size="sm"
        className="w-11 h-11 mt-0.5"
      />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3
            className="text-[14px] sm:text-[15px] leading-[1.35] font-semibold text-slate-900 group-hover:text-[#005F78] line-clamp-1"
            title={job.title}
          >
            {job.title}
          </h3>
          {applicationStatus && (
            <StatusTrack status={applicationStatus} variant="compact" />
          )}
        </div>

        <p className="text-[13px] text-slate-600 mt-0.5 truncate">
          <span>{companyName}</span>
          <span className="mx-1.5 text-[#4F616A]" aria-hidden="true">·</span>
          <span>{location}</span>
          {workMode && (
            <>
              <span className="mx-1.5 text-[#4F616A]" aria-hidden="true">·</span>
              <span>{workMode}</span>
            </>
          )}
        </p>

        {visibleTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 mt-2">
            {visibleTags.map((tag) => (
              <Tag key={tag}>{tag}</Tag>
            ))}
            {extraTagCount > 0 && (
              <span className="text-[12px] text-[#4F616A]">
                +{extraTagCount}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-col items-end justify-between gap-2 shrink-0 text-right">
        <div className="flex items-center gap-1.5">
          <Salary value={job.salary} size={compact ? "sm" : "md"} />
          {onToggleSave && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSave(jid);
              }}
              aria-label={isSaved ? "Bỏ lưu tin" : "Lưu tin"}
              className={`p-1 rounded transition-colors cursor-pointer ${
                isSaved ? "text-[#005F78]" : "text-[#4F616A] hover:text-[#005F78]"
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? "fill-current" : ""}`} />
            </button>
          )}
        </div>

        {isUrgent ? (
          <span className="px-1.5 py-0.5 rounded-[4px] bg-[#FEF5E7] border border-[#F3D19E] text-[#9A5506] text-[12px] font-semibold tabular-nums">
            {daysLeft === 0 ? "Hết hạn hôm nay" : `Gấp · còn ${daysLeft} ngày`}
          </span>
        ) : (
          postedLabel && (
            <span className="text-[12px] text-[#4F616A] tabular-nums">
              {postedLabel}
            </span>
          )
        )}
      </div>
    </div>
  );
};

export default JobRow;
