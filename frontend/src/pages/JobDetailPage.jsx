import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { AppHeader } from '@/components/common/AppHeader';
import { AppFooter } from '@/components/common/AppFooter';
import { CompanyLogo } from '@/components/common/CompanyLogo';
import { SectionCard } from '@/components/common/SectionCard';
import { PageBreadcrumb } from '@/components/common/PageBreadcrumb';
import { JobCard } from '@/features/job/components/JobCard';
import { JobDetailModal } from '@/features/company/components/JobDetailModal';
import { ReportJobModal } from '@/features/job/components/ReportJobModal';
import { Button, EmptyState, Salary, Tag } from '@/components/ui';
import { useJobStore } from '@/store/useJobStore';
import { useAuthStore } from '@/store/useAuthStore';
import { jobApi } from '@/features/job/services/jobApi';
import { applicationApi } from '@/features/job/services/applicationApi';
import { useJobReportStore } from '@/store/useJobReportStore';
import {
  Building2,
  MapPin,
  Calendar,
  Briefcase,
  GraduationCap,
  Users,
  Clock,
  Bookmark,
  Share2,
  ArrowLeft,
  CheckCircle2,
  Send,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  ShieldAlert,
  Loader2,
} from 'lucide-react';

export const JobDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const {
    currentJob: job,
    similarJobs,
    detailLoading: loading,
    detailError: error,
    fetchJobDetail,
    fetchSavedJobs,
    savedJobIds,
    toggleSaveJob,
  } = useJobStore();

  const { user, isAuthenticated } = useAuthStore();
  const openReportModal = useJobReportStore((state) => state.openReportModal);
  const isJobReported = useJobReportStore((state) => state.isJobReported);
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [hasApplied, setHasApplied] = useState(false);
  const [checkingApplied, setCheckingApplied] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (id) {
      fetchJobDetail(id);
      jobApi.recordJobView(id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (isAuthenticated && user?.role !== 'RECRUITER') {
      fetchSavedJobs();
    }
  }, [id, fetchJobDetail, isAuthenticated, user?.role, fetchSavedJobs]);

  useEffect(() => {
    let isMounted = true;
    const targetJobId = job?.id || id;

    if (targetJobId && isAuthenticated && user?.role !== 'RECRUITER') {
      setCheckingApplied(true);

      const checkPromise = applicationApi.checkJobApplied(targetJobId);
      const myAppsPromise = applicationApi.getMyApplications({ limit: 100 }).catch(() => null);

      Promise.all([checkPromise, myAppsPromise])
        .then(([checkRes, myAppsRes]) => {
          if (!isMounted) return;
          const directCheck = Boolean(checkRes?.hasApplied);

          const appList = Array.isArray(myAppsRes)
            ? myAppsRes
            : Array.isArray(myAppsRes?.data)
              ? myAppsRes.data
              : Array.isArray(myAppsRes?.items)
                ? myAppsRes.items
                : [];

          const foundInList = appList.some((app) => {
            if (app.applicationStatus === 'WITHDRAWN') return false;
            const appJobId = String(app.jobId || app.job?.id || app.jobPost?.jobId || '').toLowerCase();
            const currentId = String(targetJobId).toLowerCase();
            const paramId = String(id || '').toLowerCase();
            return Boolean(appJobId && (appJobId === currentId || appJobId === paramId));
          });

          setHasApplied(directCheck || foundInList);
        })
        .catch(() => {
          if (isMounted) setHasApplied(false);
        })
        .finally(() => {
          if (isMounted) setCheckingApplied(false);
        });
    } else {
      setHasApplied(false);
    }
    return () => {
      isMounted = false;
    };
  }, [id, job?.id, isAuthenticated, user?.role]);

  const targetJobId = job?.id || job?.jobId || id;
  const isSaved = targetJobId
    ? savedJobIds.some((sid) => String(sid).toLowerCase() === String(targetJobId).toLowerCase())
    : false;
  const isReported = job ? isJobReported(job.id) : false;

  useEffect(() => {
    if (targetJobId && isAuthenticated && user?.role !== 'RECRUITER') {
      jobApi
        .checkIsJobSaved(targetJobId)
        .then((res) => {
          if (res?.isSaved) {
            useJobStore.setState((state) => ({
              savedJobIds: [...new Set([...state.savedJobIds, targetJobId])],
            }));
          }
        })
        .catch(() => {});
    }
  }, [targetJobId, isAuthenticated, user?.role]);

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleApplySuccess = (jobTitle) => {
    setHasApplied(true);
    setToastMessage(`Đã nộp đơn ứng tuyển vị trí: ${jobTitle}. Theo dõi tại Đơn của tôi.`);
    setTimeout(() => setToastMessage(''), 4500);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F4F7F9] text-[#152329]">
        <AppHeader />
        <main className="flex-1 max-w-[1384px] w-full mx-auto px-4 sm:px-6 py-7">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-8 bg-white border border-[#D5E2E7] rounded-[4px] p-6 h-[520px] animate-pulse" />
            <div className="lg:col-span-4 bg-white border border-[#D5E2E7] rounded-[4px] p-6 h-[380px] animate-pulse" />
          </div>
        </main>
        <AppFooter />
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F4F7F9] text-[#152329]">
        <AppHeader />
        <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-14">
          <EmptyState
            title="Không tìm thấy tin tuyển dụng"
            description="Tin tuyển dụng này có thể đã hết hạn hoặc tạm dừng nhận hồ sơ."
            actionLabel="Xem việc làm khác"
            onAction={() => navigate('/jobs')}
          />
        </main>
        <AppFooter />
      </div>
    );
  }

  const company = job.company || {};
  const isDraft = job?.status === 'DRAFT';
  const isClosed = ['CLOSED', 'EXPIRED', 'AUTO_HIDDEN', 'BANNED'].includes(job?.status);

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7F9] text-[#152329] font-sans">
      <AppHeader />

      {/* Khung rộng đồng bộ 1384px với Header, tỉ lệ 2:1 (8/12 trái, 4/12 phải) */}
      <main className="flex-1 max-w-[1384px] w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        <PageBreadcrumb
          items={[
            { label: 'Trang chủ', to: '/' },
            { label: 'Việc làm', to: '/jobs' },
            { label: job.title },
          ]}
        />

        {isDraft && (
          <div className="mb-4 p-4 rounded-[4px] border border-amber-200 bg-amber-50 text-amber-900 flex items-start gap-3 text-[13px]">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong>Bản nháp:</strong> Tin tuyển dụng này chưa phát hành công khai.
            </div>
          </div>
        )}

        {isClosed && (
          <div className="mb-4 p-4 rounded-[4px] border border-red-200 bg-red-50 text-red-800 flex items-start gap-3 text-[13px]">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <strong>Đã đóng tuyển dụng:</strong> Tin tuyển dụng này đã hết hạn hoặc tạm dừng nhận hồ sơ.
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* CỘT TRÁI (8/12 = ~766px): Card trắng p-6 rounded-[4px] */}
          <div className="lg:col-span-8 space-y-4">
            {/* Header & CTA Card */}
            <div className="bg-white rounded-[4px] border border-[#E5E9F0] p-6 space-y-5">
              <div className="space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  {job.industry && (
                    <span className="px-2.5 py-0.5 rounded-[4px] bg-[#E5F2F6] text-[#005F78] text-[12px] font-medium">
                      {job.industry}
                    </span>
                  )}
                  {job.isHot && (
                    <span className="px-2 py-0.5 rounded-[4px] bg-[#FEF5E7] text-[#D98218] text-[12px] font-semibold">
                      Tuyển gấp
                    </span>
                  )}
                </div>

                <h1 className="text-[20px] sm:text-[22px] leading-[28px] font-semibold text-[#152329]">
                  {job.title}
                </h1>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-[14px] text-[#465860]">
                  <Salary value={job.salary} size="lg" />
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#6A7C85]" />
                    {job.province || job.location}
                  </span>
                  {job.deadline && (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-[#6A7C85]" />
                      Hạn nộp: <strong className="text-[#152329] tabular-nums">{job.deadline}</strong>
                    </span>
                  )}
                </div>
              </div>

              {/* Thanh nút Nộp đơn lớn (445px / flex-1) màu Đỏ Gạch #D98218 */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {checkingApplied ? (
                  <Button variant="primary" size="md" disabled className="flex-1 min-w-[220px]">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Đang kiểm tra...</span>
                  </Button>
                ) : hasApplied ? (
                  <Link
                    to="/my-applications"
                    className="flex-1 min-w-[220px] h-10 px-6 rounded-[4px] bg-[#005F78] hover:bg-[#004457] text-white font-semibold text-[14px] transition-colors inline-flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4 text-white" />
                    <span>Đã ứng tuyển · Xem tiến độ</span>
                  </Link>
                ) : isDraft || isClosed ? (
                  <Button variant="secondary" size="md" disabled className="flex-1 min-w-[220px]">
                    <Clock className="w-4 h-4" />
                    <span>{isDraft ? 'Bản nháp' : 'Đã đóng tuyển dụng'}</span>
                  </Button>
                ) : (
                  <Button
                    variant="cta"
                    size="md"
                    onClick={() => setIsApplyModalOpen(true)}
                    className="flex-1 min-w-[220px] h-10"
                  >
                    <Send className="w-4 h-4" />
                    <span>Ứng tuyển ngay</span>
                  </Button>
                )}

                <button
                  type="button"
                  onClick={() => toggleSaveJob(targetJobId)}
                  className={`h-10 px-4 rounded-[4px] border bg-white text-[14px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    isSaved
                      ? 'border-[#D98218] text-[#152329] hover:bg-[#F7FAFB]'
                      : 'border-[#CBD5E1] text-[#152329] hover:border-[#005F78]'
                  }`}
                >
                  <Bookmark
                    className={`w-4 h-4 ${
                      isSaved ? 'fill-[#D98218] text-[#D98218]' : 'text-[#465860]'
                    }`}
                  />
                  <span>{isSaved ? 'Đã lưu' : 'Lưu tin'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleShare}
                  className="h-10 px-3.5 rounded-[4px] border border-[#CBD5E1] bg-white text-[#465860] hover:border-[#005F78] hover:text-[#152329] text-[14px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  <span className="hidden sm:inline">{copied ? 'Đã chép' : 'Chia sẻ'}</span>
                </button>
              </div>
            </div>

            {/* Nội dung chi tiết công việc bọc trong SectionCard đồng bộ HomePage */}
            <SectionCard title="Chi tiết tin tuyển dụng" size="md" bodyClassName="p-6 space-y-6">
              {/* Thông tin việc làm */}
              <div>
                <h2 className="text-[18px] leading-[22px] font-semibold text-[#152329] mb-4">
                  Thông tin việc làm
                </h2>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-[4px] bg-[#F7FAFB] border border-[#E5E9F0] text-[14px]">
                  <div className="flex items-start gap-3">
                    <Briefcase className="w-4 h-4 text-[#005F78] shrink-0 mt-1" />
                    <div>
                      <dt className="text-[12px] text-[#6A7C85]">Cấp bậc</dt>
                      <dd className="font-medium text-[#152329]">{job.level || 'Chưa cập nhật'}</dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Clock className="w-4 h-4 text-[#005F78] shrink-0 mt-1" />
                    <div>
                      <dt className="text-[12px] text-[#6A7C85]">Kinh nghiệm</dt>
                      <dd className="font-medium text-[#152329]">{job.experience || 'Không yêu cầu'}</dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Users className="w-4 h-4 text-[#005F78] shrink-0 mt-1" />
                    <div>
                      <dt className="text-[12px] text-[#6A7C85]">Số lượng tuyển</dt>
                      <dd className="font-medium text-[#152329]">{job.vacancies || 1} người</dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <GraduationCap className="w-4 h-4 text-[#005F78] shrink-0 mt-1" />
                    <div>
                      <dt className="text-[12px] text-[#6A7C85]">Học vấn</dt>
                      <dd className="font-medium text-[#152329]">{job.educationLevel || 'Không yêu cầu'}</dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Building2 className="w-4 h-4 text-[#005F78] shrink-0 mt-1" />
                    <div>
                      <dt className="text-[12px] text-[#6A7C85]">Hình thức làm việc</dt>
                      <dd className="font-medium text-[#152329]">
                        {job.workplaceType}
                        {job.employmentType ? ` (${job.employmentType})` : ''}
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Calendar className="w-4 h-4 text-[#005F78] shrink-0 mt-1" />
                    <div>
                      <dt className="text-[12px] text-[#6A7C85]">Giờ làm việc</dt>
                      <dd className="font-medium text-[#152329]">
                        {job.workingHours || 'Thứ 2 – Thứ 6 (Giờ hành chính)'}
                      </dd>
                    </div>
                  </div>
                </dl>
              </div>

              {job.skills && job.skills.length > 0 && (
                <div>
                  <h2 className="text-[18px] leading-[22px] font-semibold text-[#152329] mb-3">
                    Kỹ năng yêu cầu
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {job.skills.map((skill, sIdx) => (
                      <Tag key={sIdx} className="px-3 py-1 text-[13px]">
                        {skill}
                      </Tag>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h2 className="text-[18px] leading-[22px] font-semibold text-[#152329] mb-3">
                  Mô tả công việc
                </h2>
                <div className="text-[14px] leading-[24px] text-[#374151] whitespace-pre-line">
                  {job.description}
                </div>
              </div>

              <div>
                <h2 className="text-[18px] leading-[22px] font-semibold text-[#152329] mb-3">
                  Yêu cầu công việc
                </h2>
                {typeof job.requirements === 'string' && job.requirements.includes('\n') ? (
                  <ul className="space-y-2 text-[14px] leading-[24px] text-[#374151]">
                    {job.requirements
                      .split('\n')
                      .filter(Boolean)
                      .map((line, lIdx) => (
                        <li key={lIdx} className="flex items-start gap-2.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#005F78] mt-2.5 shrink-0" />
                          <span>{line.replace(/^[-•*]\s*/, '')}</span>
                        </li>
                      ))}
                  </ul>
                ) : (
                  <div className="text-[14px] leading-[24px] text-[#374151] whitespace-pre-line">
                    {job.requirements}
                  </div>
                )}
              </div>

              <div>
                <h2 className="text-[18px] leading-[22px] font-semibold text-[#152329] mb-3">
                  Các phúc lợi dành cho bạn
                </h2>
                {typeof job.benefits === 'string' && job.benefits.includes('\n') ? (
                  <ul className="space-y-2 text-[14px] leading-[24px] text-[#374151]">
                    {job.benefits
                      .split('\n')
                      .filter(Boolean)
                      .map((line, lIdx) => (
                        <li key={lIdx} className="flex items-start gap-2.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#D98218] mt-2.5 shrink-0" />
                          <span>{line.replace(/^[-•*]\s*/, '')}</span>
                        </li>
                      ))}
                  </ul>
                ) : (
                  <div className="text-[14px] leading-[24px] text-[#374151] whitespace-pre-line">
                    {job.benefits}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-[#E5E9F0]">
                <h2 className="text-[18px] leading-[22px] font-semibold text-[#152329] mb-2">
                  Địa điểm làm việc
                </h2>
                <p className="text-[14px] text-[#465860] flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-[#005F78] shrink-0 mt-0.5" />
                  <span>{job.address || job.province}</span>
                </p>
              </div>
            </SectionCard>
          </div>

          {/* CỘT PHẢI (4/12): Card Công ty có ảnh bìa + logo không viền + An toàn + Việc tương tự */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white rounded-[4px] border border-[#D5E2E7] overflow-hidden">
              <div
                className="h-[112px] w-full relative overflow-hidden"
                style={{
                  backgroundImage: 'linear-gradient(270deg, #006D87 0%, #002F3D 80%)',
                }}
              >
                {(company.coverImage || company.environmentImages?.[0]) && (
                  <img
                    src={company.coverImage || company.environmentImages?.[0]}
                    alt={`${company.name || 'Doanh nghiệp'} banner`}
                    className="w-full h-full object-cover"
                  />
                )}
                <div className="absolute inset-0 bg-[#00222C]/20" />
              </div>
              <div className="p-5 space-y-4">
                <div className="flex items-center gap-3.5">
                  <CompanyLogo
                    src={company.logo}
                    name={company.name || 'Doanh nghiệp'}
                    size="lg"
                    className="w-16 h-16 rounded-[4px] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-[15px] text-[#152329] line-clamp-2">
                      {company.name}
                    </h3>
                    <p className="text-[12px] text-[#6A7C85] truncate mt-0.5">
                      {company.industry || 'Công nghệ thông tin'}
                    </p>
                  </div>
                </div>

                {company.description && (
                  <p className="text-[13px] text-[#465860] line-clamp-3 leading-relaxed">
                    {company.description}
                  </p>
                )}

                {company.address && (
                  <div className="text-[13px] text-[#465860] flex items-start gap-2 pt-2 border-t border-slate-100">
                    <MapPin className="w-4 h-4 text-[#6A7C85] shrink-0 mt-0.5" />
                    <span className="line-clamp-2">{company.address}</span>
                  </div>
                )}

                {job.companyId && (
                  <Link
                    to={`/companies/${job.companyId}`}
                    className="w-full h-10 rounded-[4px] border border-[#005F78] bg-white text-[#005F78] hover:bg-[#005F78] hover:text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <span>Xem trang công ty</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </div>

            <div className="bg-white border border-[#E5E9F0] rounded-[4px] p-5 space-y-2.5">
              <div className="flex items-center gap-2 font-semibold text-[14px] text-[#152329]">
                <ShieldCheck className="w-4 h-4 text-[#005F78]" />
                <span>Lưu ý an toàn khi ứng tuyển</span>
              </div>
              <p className="text-[13px] text-[#465860] leading-relaxed">
                Nhà tuyển dụng không được thu bất kỳ khoản phí nào khi bạn nộp hồ sơ hoặc tham gia phỏng vấn.
              </p>
              {isReported ? (
                <div className="text-[12px] text-[#6A7C85] font-medium inline-flex items-center gap-1 pt-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#237A3E]" />
                  <span>Bạn đã gửi báo cáo cho tin này</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    openReportModal({ id: job.id, title: job.title, companyName: company.name })
                  }
                  className="text-[13px] text-[#D98218] font-semibold hover:underline inline-flex items-center gap-1 pt-1 cursor-pointer"
                >
                  <ShieldAlert className="w-4 h-4" />
                  <span>Báo cáo tin tuyển dụng vi phạm</span>
                </button>
              )}
            </div>

            {similarJobs && similarJobs.length > 0 && (
              <SectionCard
                title="Việc làm tương tự"
                size="sm"
                bodyClassName="p-3.5 space-y-3"
              >
                {similarJobs.map((simJob) => (
                  <JobCard key={simJob.id} job={simJob} />
                ))}
              </SectionCard>
            )}
          </div>
        </div>
      </main>

      {isApplyModalOpen && !isDraft && !isClosed && (
        <JobDetailModal
          job={job}
          company={company}
          isOpen={isApplyModalOpen}
          onClose={() => setIsApplyModalOpen(false)}
          onApplySuccess={handleApplySuccess}
        />
      )}

      <ReportJobModal />

      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#003B4C] text-white px-5 py-3 rounded-[4px] shadow-float text-[13px] font-medium">
          {toastMessage}
        </div>
      )}

      <AppFooter />
    </div>
  );
};

export default JobDetailPage;
