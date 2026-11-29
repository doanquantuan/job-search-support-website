import React from "react";
import { useNavigate } from "react-router-dom";
import { Bookmark } from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { Salary } from "./Salary";
import { JobBadge } from "./JobBadge";
import { StatusTrack } from "./StatusTrack";
import {
  formatRelativeTime,
  formatLocationCompact,
  getCompanyDisplayName,
  getJobBadge,
} from "@/lib/format";

export const JobRow = React.memo(({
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
  const companyName = getCompanyDisplayName(job);
  const companyLogo = job.logo || job.companyLogo || job.company?.logo;
  const location = formatLocationCompact(job.province || job.location);
  const badge = getJobBadge(job);
  const postedLabel = formatRelativeTime(job.publishedAt || job.createdAt);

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
      className={`group flex items-start gap-3.5 px-4 py-3.5 border-b border-line border-l-[3px] transition-colors duration-150 cursor-pointer ${
        selected
          ? "bg-petrol-50 border-l-petrol-700"
          : "bg-surface border-l-transparent hover:bg-mist"
      } ${className}`}
    >
      <CompanyLogo src={companyLogo} name={companyName} size={40} className="mt-0.5" />

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3
                className="text-[15px] leading-[1.35] font-semibold text-ink group-hover:text-petrol-700 line-clamp-2"
                title={job.title}
              >
                {job.title}
              </h3>
              {badge && <JobBadge badge={badge} />}
            </div>

            <p className="text-[13px] text-ink-soft mt-0.5 truncate">
              <span>{companyName}</span>
              <span className="mx-1.5 text-ink-faint">·</span>
              <span>{location}</span>
            </p>
          </div>

          <div className="hidden sm:flex flex-col items-end gap-1.5 shrink-0 text-right">
            <Salary value={job.salary ?? job} size={compact ? "sm" : "md"} />
            {postedLabel && (
              <span className="text-[12px] text-ink-faint">{postedLabel}</span>
            )}
          </div>
        </div>

        {/* Mobile salary + time + save/status */}
        <div className="mt-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:hidden">
            <Salary value={job.salary ?? job} size="sm" />
            {postedLabel && (
              <span className="text-[12px] text-ink-faint">· {postedLabel}</span>
            )}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {applicationStatus && (
              <StatusTrack status={applicationStatus} variant="compact" />
            )}
            {onToggleSave && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSave(jid);
                }}
                aria-label={isSaved ? "Bỏ lưu tin" : "Lưu tin"}
                className={`p-1.5 -m-1 rounded-control transition-colors cursor-pointer ${
                  isSaved
                    ? "text-petrol-700"
                    : "text-ink-faint hover:text-petrol-700"
                }`}
              >
                <Bookmark
                  className={`w-4 h-4 ${isSaved ? "fill-current" : ""}`}
                  aria-hidden="true"
                />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});

JobRow.displayName = "JobRow";

export default JobRow;
