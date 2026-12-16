import { Link } from "react-router-dom";
import { CompanyLogo } from "@/components/common/CompanyLogo";

export const JobSummaryGrid = ({ jobs, columnsClassName = "grid-cols-1 md:grid-cols-2 lg:grid-cols-3" }) => (
  <div className={`grid gap-4 ${columnsClassName}`}>
    {jobs.map((job) => {
      const id = job.id || job.jobId;
      const company = job.companyName || job.company?.companyName || job.company?.name || "Doanh nghiệp";
      const logo = job.logo || job.companyLogo || job.company?.logo;
      return (
        <Link
          key={id}
          to={`/jobs/${id}`}
          className="group min-h-[120px] bg-white rounded-[4px] py-4 px-3 border border-[#E5E9F0] hover:border-[#005F78] hover:shadow-xs flex items-start gap-3 transition-all"
        >
          <CompanyLogo src={logo} name={company} size="lg" className="w-[78px] h-[78px] rounded-[4px] shrink-0" />
          <div className="min-w-0 flex-1">
            <h3 className="text-[17px] leading-[21px] font-medium text-[#152329] group-hover:text-[#005F78] truncate" title={job.title}>
              {job.title}
            </h3>
            <p className="text-[14px] leading-[18px] text-[#465860] truncate mt-1.5">{company}</p>
            <p className="text-[14px] leading-[18px] font-medium text-[#9A5506] mt-1.5 tabular-nums truncate">
              {job.salary || "Thỏa thuận"}
            </p>
            <p className="text-[14px] leading-[18px] text-[#4F616A] truncate mt-1">
              {job.province || job.location || "Việt Nam"}
            </p>
          </div>
        </Link>
      );
    })}
  </div>
);
