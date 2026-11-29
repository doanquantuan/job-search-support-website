import React from "react";
import { Link } from "react-router-dom";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { ResponseSignal } from "@/components/ui";
import { formatLocationCompact, getCompanyDisplayName } from "@/lib/format";

export const CompanyCard = ({ company }) => {
  const cid = company.id || company.companyId;
  const displayName = getCompanyDisplayName(company);
  const displayLocation = formatLocationCompact(company.location || company.province);
  const industry = company.industry || "Công nghệ thông tin";
  const jobsCount = Number(company.activeJobsCount) || 0;

  return (
    <Link
      to={`/companies/${cid}`}
      className="group bg-surface border border-line hover:border-petrol-600 rounded-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors duration-150"
    >
      <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
        <CompanyLogo src={company.logo} name={displayName} size={48} />

        <div className="min-w-0 flex-1">
          <h3
            className="text-[16px] font-semibold text-ink group-hover:text-petrol-700 truncate"
            title={displayName}
          >
            {displayName}
          </h3>
          <p className="text-[13px] text-ink-soft mt-0.5 truncate">
            {industry} · {displayLocation}
            {company.size ? ` · ${company.size}` : ""}
          </p>
          <ResponseSignal
            replyDays={company.avgReplyDays}
            viewRate={company.applicationViewRate}
            className="mt-1"
          />
        </div>
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-4 pt-3 sm:pt-0 border-t sm:border-t-0 border-line shrink-0">
        <span
          className={`text-[13px] tabular-nums ${
            jobsCount > 0 ? "font-semibold text-petrol-700" : "text-ink-faint"
          }`}
        >
          {jobsCount > 0 ? `${jobsCount} việc đang mở` : "Chưa có tin mở"}
        </span>
        <span className="h-9 px-3.5 rounded-control border border-line-strong bg-surface group-hover:border-petrol-600 text-[13px] font-medium text-ink inline-flex items-center transition-colors">
          Xem
        </span>
      </div>
    </Link>
  );
};

export default CompanyCard;
