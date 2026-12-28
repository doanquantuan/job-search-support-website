import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, MapPin, Clock, Calendar, CheckCircle2 } from 'lucide-react';
import { CompanyLogo } from '@/components/common/CompanyLogo';
import { Salary, Button } from '@/components/ui';

const WORK_MODE_LABEL = {
  ONSITE: 'Tại văn phòng',
  HYBRID: 'Hybrid',
  REMOTE: 'Remote',
};

const formatRelativeDate = (rawDate) => {
  if (!rawDate) return '';
  const d = new Date(rawDate);
  if (isNaN(d.getTime())) return '';
  const diffDays = Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Cập nhật hôm nay';
  if (diffDays === 1) return 'Hôm qua';
  if (diffDays < 30) return `${diffDays} ngày trước`;
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
};

const parseDeadlineDate = (rawDeadline) => {
  if (!rawDeadline || rawDeadline === 'Đang tuyển') return null;
  const dmyMatch = String(rawDeadline).match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (dmyMatch) {
    return new Date(Number(dmyMatch[3]), Number(dmyMatch[2]) - 1, Number(dmyMatch[1]), 23, 59, 59);
  }
  const d = new Date(rawDeadline);
  return isNaN(d.getTime()) ? null : d;
};

const formatDeadlineDate = (d) => {
  if (!d) return null;
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
};

// Thẻ việc làm tái sử dụng đồng bộ cho trang Việc làm (/jobs) và danh sách vị trí tuyển dụng
// trong trang Chi tiết công ty (/companies/:id).
// - variant="full": Thẻ đầy đủ logo 100x100, kỹ năng, nút lưu & ứng tuyển nhanh (dùng ở JobListPage)
// - variant="compact": Dòng việc làm gọn gàng có nút Chi tiết & Ứng tuyển (dùng ở CompanyDetailPage)
export const JobListItemCard = ({
  job,
  variant = 'full',
  highlighted = false,
  isSaved = false,
  isApplied = false,
  onToggleSave,
  onQuickApply,
}) => {
  const navigate = useNavigate();

  const jid = job.id || job.jobId;
  const cname =
    job.companyName || job.company?.companyName || job.company?.name || 'Doanh nghiệp';
  const clogo = job.logo || job.companyLogo || job.company?.logo;
  const cid = job.companyId || job.company?.companyId || job.company?.id;
  const loc = job.province || job.location || 'Việt Nam';
  const wm = WORK_MODE_LABEL[job.workMode] || job.workMode || null;
  const skills = Array.isArray(job.skills) ? job.skills.filter(Boolean).slice(0, 4) : [];
  const deadlineDate = parseDeadlineDate(job.rawDeadline || job.deadline);
  const deadlineLabel = formatDeadlineDate(deadlineDate);
  const daysLeft = deadlineDate
    ? Math.ceil((deadlineDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null;
  const isUrgent = daysLeft !== null && daysLeft >= 0 && daysLeft <= 4;
  const posted = formatRelativeDate(job.publishedAt || job.createdAt);

  if (variant === 'compact') {
    return (
      <div className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3 group">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Link
              to={`/jobs/${jid}`}
              className="font-semibold text-[15px] text-[#152329] group-hover:text-[#005F78] transition-colors line-clamp-1"
              title={job.title}
            >
              {job.title}
            </Link>
            {isUrgent && (
              <span className="px-1.5 py-0.5 rounded-[4px] bg-[#D98218] text-[#152329] text-[11px] leading-none font-semibold shrink-0">
                Gấp
              </span>
            )}
          </div>
          <div className="text-[13px] text-[#465860] flex flex-wrap items-center gap-x-2 gap-y-1">
            <Salary value={job.salary} size="sm" />
            <span className="text-[#4F616A]" aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#4F616A]" />
              {loc}
            </span>
            {wm && (
              <>
                <span className="text-[#4F616A]" aria-hidden="true">·</span>
                <span>{wm}</span>
              </>
            )}
            {deadlineLabel && (
              <>
                <span className="text-[#4F616A]" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Calendar className="w-3.5 h-3.5 text-[#4F616A]" />
                  Hạn {deadlineLabel}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
          <Link
            to={`/jobs/${jid}`}
            className="h-9 px-3.5 rounded-[4px] border border-[#D5E2E7] text-[13px] font-medium text-[#465860] hover:border-[#005F78] hover:text-[#005F78] inline-flex items-center transition-colors"
          >
            Chi tiết
          </Link>
          {isApplied ? (
            <Link
              to="/my-applications"
              className="h-9 px-3.5 rounded-[4px] bg-[#005F78] hover:bg-[#004457] text-white text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors"
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>Đã ứng tuyển</span>
            </Link>
          ) : (
            onQuickApply && (
              <Button
                variant="cta"
                size="sm"
                className="h-9 px-4"
                onClick={() => onQuickApply(job)}
              >
                Ứng tuyển
              </Button>
            )
          )}
        </div>
      </div>
    );
  }

  const isHighlighted = highlighted || isUrgent || job.isHot;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => navigate(`/jobs/${jid}`)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          navigate(`/jobs/${jid}`);
        }
      }}
      className={`group rounded-[4px] border p-5 min-h-[168px] flex flex-col sm:flex-row sm:items-stretch gap-5 transition-colors cursor-pointer ${
        isHighlighted
          ? 'bg-[#F2F8FA] border-[#B5D4DE] hover:border-[#005F78]'
          : 'bg-white border-[#E5E9F0] hover:border-[#005F78] hover:bg-[#FAFBFD]'
      }`}
    >
      <CompanyLogo
        src={clogo}
        name={cname}
        size="xl"
        className="w-24 h-24 sm:w-[108px] sm:h-[108px] rounded-[4px] shrink-0 self-start"
      />

      <div className="min-w-0 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2 flex-wrap min-w-0">
              <h2
                className={`text-[17px] leading-[23px] font-semibold group-hover:text-[#005F78] transition-colors ${
                  isUrgent ? 'text-[#C53030]' : 'text-[#152329]'
                }`}
              >
                {job.title}
              </h2>
              {isUrgent ? (
                <span className="text-[#9A5506] text-[12px] leading-[23px] font-semibold shrink-0">
                  Gấp
                </span>
              ) : (
                posted === 'Cập nhật hôm nay' && (
                  <span className="text-[#005F78] text-[12px] leading-[23px] font-medium shrink-0">
                    Mới
                  </span>
                )
              )}
            </div>

            <span className="text-[15px] leading-[20px] font-semibold text-[#9A5506] tabular-nums whitespace-nowrap shrink-0">
              {job.salary || 'Thỏa thuận'}
            </span>
          </div>

          <div className="text-[14px] leading-[20px] text-[#465860] font-medium mt-1.5 truncate">
            {cid ? (
              <Link
                to={`/companies/${cid}`}
                onClick={(e) => e.stopPropagation()}
                className="hover:text-[#005F78] hover:underline"
              >
                {cname}
              </Link>
            ) : (
              <span>{cname}</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[14px] leading-[18px] text-[#465860] mt-2">
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#4F616A]" />
              {loc}
            </span>
            {wm && (
              <>
                <span className="text-[#4F616A]" aria-hidden="true">·</span>
                <span>{wm}</span>
              </>
            )}
            {job.experience && (
              <>
                <span className="text-[#4F616A]" aria-hidden="true">·</span>
                <span>{job.experience}</span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/60">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            {skills.length > 0 && (
              <span className="text-[#465860] text-[12px] leading-[18px]">{skills.join(' · ')}</span>
            )}
            {deadlineLabel && (
              <span className="inline-flex items-center gap-1 text-[12px] text-[#4F616A] tabular-nums">
                <Calendar className="w-3.5 h-3.5" />
                Hạn {deadlineLabel}
              </span>
            )}
            {posted && (
              <span className="inline-flex items-center gap-1 text-[12px] text-[#4F616A]">
                <Clock className="w-3.5 h-3.5" />
                {posted}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {isApplied ? (
              <Link
                to="/my-applications"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#1E7B44] hover:underline"
                title="Xem trạng thái đơn ứng tuyển của bạn"
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Đã ứng tuyển</span>
              </Link>
            ) : (
              onQuickApply && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onQuickApply(job);
                  }}
                  className="text-[13px] font-semibold text-[#005F78] hover:text-[#9A5506] hover:underline cursor-pointer"
                >
                  Ứng tuyển
                </button>
              )
            )}
            {onToggleSave && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSave(jid);
                }}
                aria-label={isSaved ? 'Bỏ lưu việc làm' : 'Lưu việc làm'}
                className={`p-1.5 rounded-[4px] transition-colors cursor-pointer ${
                  isSaved
                    ? 'text-[#9A5506] bg-transparent hover:bg-[#F4F7F9]'
                    : 'text-[#4F616A] hover:text-[#9A5506] hover:bg-[#F4F7F9]'
                }`}
              >
                <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default JobListItemCard;
