import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Bookmark } from 'lucide-react';
import { useJobStore } from '@/store/useJobStore';
import { CompanyLogo } from '@/components/common/CompanyLogo';
import { Salary, Tag } from '@/components/ui';

export const JobCard = ({ job }) => {
  const navigate = useNavigate();
  const { savedJobIds, toggleSaveJob, setSelectedJob } = useJobStore();

  const {
    id,
    jobId,
    title = 'Chức danh công việc',
    company = {},
    companyName: directCompanyName,
    logo: directLogo,
    companyLogo: directCompanyLogo,
    province,
    location: directLocation,
    salary = 'Thỏa thuận',
    experience,
    deadline: formattedDeadline,
    rawDeadline,
    skills = [],
    companyId,
  } = job;

  const realId = id || jobId;
  const isSaved = savedJobIds.includes(realId);

  const companyName = directCompanyName || company.companyName || company.name || 'Doanh nghiệp';
  const companyLogo = directLogo || directCompanyLogo || company.logo;
  const location = province || directLocation || 'Việt Nam';
  const visibleSkills = Array.isArray(skills) ? skills.slice(0, 3) : [];

  let deadlineText = null;
  let isUrgent = false;
  const deadlineSource = rawDeadline || formattedDeadline;
  if (deadlineSource && deadlineSource !== 'Đang tuyển') {
    let parsedDate = null;
    const dmyMatch = String(deadlineSource).match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (dmyMatch) {
      parsedDate = new Date(Number(dmyMatch[3]), Number(dmyMatch[2]) - 1, Number(dmyMatch[1]), 23, 59, 59);
    } else {
      const candidate = new Date(deadlineSource);
      if (!isNaN(candidate.getTime())) parsedDate = candidate;
    }

    if (parsedDate) {
      const fullDate = `${String(parsedDate.getDate()).padStart(2, '0')}/${String(parsedDate.getMonth() + 1).padStart(2, '0')}/${parsedDate.getFullYear()}`;
      const daysLeft = Math.ceil((parsedDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
      isUrgent = daysLeft >= 0 && daysLeft <= 3;
      deadlineText = isUrgent
        ? daysLeft === 0
          ? `Hết hạn hôm nay (${fullDate})`
          : `Gấp · còn ${daysLeft} ngày (${fullDate})`
        : fullDate;
    }
  }

  const handleCardClick = () => {
    navigate(`/jobs/${realId}`);
  };

  const handleBookmarkClick = (e) => {
    e.stopPropagation();
    toggleSaveJob(realId);
  };

  const handleQuickApply = (e) => {
    e.stopPropagation();
    setSelectedJob(job);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleCardClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleCardClick();
        }
      }}
      className="group bg-white border border-[#E5E9F0] hover:border-[#005F78] rounded-[4px] p-4 flex flex-col justify-between gap-3 transition-colors duration-150 cursor-pointer"
    >
      <div className="flex items-start gap-3">
        <CompanyLogo src={companyLogo} name={companyName} size="md" className="w-12 h-12 rounded-[4px] shrink-0" />

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3
              className="text-[15px] leading-[1.35] font-semibold text-[#152329] group-hover:text-[#005F78] line-clamp-2 flex-1"
              title={title}
            >
              <Link to={`/jobs/${realId}`} onClick={(e) => e.stopPropagation()}>
                {title}
              </Link>
            </h3>

            <button
              type="button"
              onClick={handleBookmarkClick}
              aria-label={isSaved ? 'Bỏ lưu việc làm' : 'Lưu việc làm'}
              className={`p-1 rounded shrink-0 transition-colors cursor-pointer ${
                isSaved ? 'text-[#9A5506]' : 'text-[#4F616A] hover:text-[#9A5506]'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
            </button>
          </div>

          <div className="text-[13px] text-[#465860] mt-0.5 truncate">
            {companyId ? (
              <Link
                to={`/companies/${companyId}`}
                onClick={(e) => e.stopPropagation()}
                className="hover:text-[#005F78] hover:underline"
              >
                {companyName}
              </Link>
            ) : (
              <span>{companyName}</span>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <Salary value={salary} size="sm" />
        <span className="text-[#4F616A]" aria-hidden="true">|</span>
        <span className="text-[#465860] truncate max-w-[140px]">{location}</span>
        {visibleSkills.map((sk) => (
          <Tag key={sk}>{sk}</Tag>
        ))}
        {visibleSkills.length === 0 && experience && (
          <span className="text-[12px] text-[#4F616A] truncate">{experience}</span>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-100">
        <span
          className={`text-[12px] tabular-nums ${
            isUrgent
              ? 'px-1.5 py-0.5 rounded bg-[#FEF5E7] text-[#9A5506] font-semibold'
              : 'text-[#4F616A]'
          }`}
        >
          {deadlineText ? (isUrgent ? deadlineText : `Hạn ${deadlineText}`) : 'Đang tuyển'}
        </span>

        <button
          type="button"
          onClick={handleQuickApply}
          className="text-[13px] font-semibold text-[#005F78] hover:text-[#9A5506] hover:underline cursor-pointer"
        >
          Ứng tuyển →
        </button>
      </div>
    </div>
  );
};

export default JobCard;
