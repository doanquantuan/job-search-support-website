import React from "react";
import { useNavigate } from "react-router-dom";
import { Bookmark } from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { Salary } from "./Salary";
import { Tag } from "./Tag";
import { JobBadge } from "./JobBadge";
import { StatusTrack } from "./StatusTrack";
import {
  formatRelativeTime,
  formatLocationCompact,
  getCompanyDisplayName,
  getJobBadge,
} from "@/lib/format";

export const JobCard = ({
  job,
  isSaved = false,
  applicationStatus = null,
  onToggleSave,
  onSelect,
  className = "",
}) => {
  const navigate = useNavigate();
  const jid = job.id || job.jobId;
  const companyName = getCompanyDisplayName(job);
  const companyLogo = job.logo || job.companyLogo || job.company?.logo;
  const location = formatLocationCompact(job.province || job.location);
  const badge = getJobBadge(job);
  const postedLabel = formatRelativeTime(job.publishedAt || job.createdAt);

  const rawSkills = Array.isArray(job.skills) ? job.skills.filter(Boolean) : [];
  const visibleTags = rawSkills.slice(0, 3);
  const extraCount = Math.max(0, rawSkills.length - visibleTags.length);

  const handleOpen = () => {
    if (onSelect) {
      onSelect(job);
    } else {
      navigate(`/jobs/${jid}`);
    }
  };

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={handleOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleOpen();
        }
      }}
      className={`group bg-surface border border-line hover:border-petrol-600 rounded-surface p-4 flex flex-col justify-between gap-3.5 transition-colors duration-150 cursor-pointer ${className}`}
    >
      {/* Top: Logo 48 + Title (2 dòng) + Badge + Company */}
      <div className="flex items-start gap-3">
        <CompanyLogo src={companyLogo} name={companyName} size={48} />

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3
              className="text-[16px] leading-[1.35] font-semibold text-ink group-hover:text-petrol-700 line-clamp-2"
              title={job.title}
            >
              {job.title}
            </h3>
            {badge && <JobBadge badge={badge} />}
          </div>
          <p className="text-[13px] text-ink-soft truncate mt-1">
            {companyName}
          </p>
        </div>
      </div>

      {/* Middle: Salary + Location + Tech Tags */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <Salary value={job.salary ?? job} size="md" />
          <span className="text-[13px] text-ink-soft truncate max-w-[160px]">
            {location}
          </span>
        </div>

        {visibleTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {visibleTags.map((tag) => (
              <Tag key={tag}>{tag}</Tag>
            ))}
            {extraCount > 0 && (
              <span className="text-[12px] text-ink-faint font-medium px-1">
                +{extraCount}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Footer: StatusTrack (nếu đã nộp) hoặc Thời gian + Nút Lưu */}
      <div className="pt-3 border-t border-line flex items-center justify-between gap-2">
        {applicationStatus ? (
          <StatusTrack status={applicationStatus} variant="compact" />
        ) : (
          <>
            <span className="text-[13px] text-ink-faint">
              {postedLabel || "Đang tuyển"}
            </span>
            {onToggleSave && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSave(jid);
                }}
                aria-label={isSaved ? "Bỏ lưu việc làm" : "Lưu việc làm"}
                className={`min-h-[40px] sm:min-h-[32px] px-2 -my-1.5 -mr-1.5 rounded-control inline-flex items-center gap-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
                  isSaved
                    ? "text-petrol-700"
                    : "text-ink-soft hover:text-petrol-700"
                }`}
              >
                <Bookmark
                  className={`w-4 h-4 ${isSaved ? "fill-current" : ""}`}
                  aria-hidden="true"
                />
                <span>{isSaved ? "Đã lưu" : "Lưu"}</span>
              </button>
            )}
          </>
        )}
      </div>
    </article>
  );
};

export default JobCard;
