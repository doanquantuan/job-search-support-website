import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { CompanyLogo } from '@/components/common/CompanyLogo';
import { SectionCard } from '@/components/common/SectionCard';

/**
 * Widget danh sách công ty thu gọn dùng ở cột phải trang Việc làm (/jobs)
 * và trang Chi tiết công ty (/companies/:id).
 */
export const CompanyMiniList = ({
  title = 'Công ty đang tuyển',
  companies = [],
  viewAllTo = '/companies',
  showIndustry = false,
}) => {
  if (!companies || companies.length === 0) return null;

  return (
    <SectionCard
      title={title}
      size="sm"
      bodyClassName="p-3.5 space-y-2.5"
      rightAction={
        viewAllTo ? (
          <Link
            to={viewAllTo}
            className="text-[12px] font-medium text-[#005F78] hover:text-[#9A5506] transition-colors"
          >
            Tất cả
          </Link>
        ) : null
      }
    >
      {companies.map((c) => {
        const cid = c.id || c.companyId;
        const cname = c.name || c.companyName || 'Doanh nghiệp';
        const jobsCount = Number(c.activeJobsCount) || 0;

        return (
          <Link
            key={cid}
            to={`/companies/${cid}`}
            className="group flex items-center gap-3 p-2.5 rounded-[4px] bg-[#FAFBFD] border border-[#E5E9F0] hover:border-[#005F78] hover:bg-[#EFF6F8]/50 transition-colors"
          >
            <CompanyLogo
              src={c.logo}
              name={cname}
              size="md"
              className="w-12 h-12 rounded-[4px] shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-semibold text-[#152329] group-hover:text-[#005F78] truncate">
                {cname}
              </p>
              <p className="text-[12px] text-[#4F616A] truncate mt-0.5">
                {showIndustry && c.industry ? (
                  <>
                    <span>{c.industry}</span>
                    <span className="mx-1 text-[#4F616A]" aria-hidden="true">·</span>
                  </>
                ) : null}
                <span className="text-[#9A5506] font-semibold">
                  {jobsCount > 0 ? `${jobsCount} việc làm` : 'Đang cập nhật'}
                </span>
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-[#4F616A] group-hover:text-[#005F78] shrink-0 transition-colors" />
          </Link>
        );
      })}
    </SectionCard>
  );
};

export default CompanyMiniList;
