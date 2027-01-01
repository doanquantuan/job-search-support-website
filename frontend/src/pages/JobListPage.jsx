import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AppHeader } from '@/components/common/AppHeader';
import { AppFooter } from '@/components/common/AppFooter';
import { SelectDropdown } from '@/components/common/SelectDropdown';
import { JobSearchBar } from '@/features/job/components/JobSearchBar';
import { JobFilterBar } from '@/features/job/components/JobFilterBar';
import { JobPagination } from '@/features/job/components/JobPagination';
import { JobListItemCard } from '@/features/job/components/JobListItemCard';
import { CompanyMiniList } from '@/features/company/components/CompanyMiniList';
import { JobDetailModal } from '@/features/company/components/JobDetailModal';
import { EmptyState } from '@/components/ui';
import { useJobStore } from '@/store/useJobStore';
import { useAuthStore } from '@/store/useAuthStore';
import { companyApi } from '@/features/company/services/companyApi';
import { applicationApi } from '@/features/job/services/applicationApi';
import { JOB_SORT_OPTIONS as SORT_OPTIONS } from '@/constants/jobFilters';

export const JobListPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const searchParamsKey = searchParams.toString();
  const lastSyncedSearchRef = useRef(null);

  const {
    jobs,
    totalCount,
    loading,
    location,
    sortBy,
    setSortBy,
    applySearchParams,
    resetFilters,
    savedJobIds,
    toggleSaveJob,
    selectedJob,
    setSelectedJob,
  } = useJobStore();

  const { isAuthenticated, user } = useAuthStore();
  const [topCompanies, setTopCompanies] = useState([]);
  const [appliedJobIds, setAppliedJobIds] = useState(() => new Set());
  const [toastMessage, setToastMessage] = useState('');

  useEffect(() => {
    companyApi
      .getCompanies({ limit: 6 })
      .then((res) => {
        const list = Array.isArray(res) ? res : res?.companies || res?.data || [];
        setTopCompanies(
          [...list]
            .sort((a, b) => (Number(b.activeJobsCount) || 0) - (Number(a.activeJobsCount) || 0))
            .slice(0, 5),
        );
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (lastSyncedSearchRef.current === searchParamsKey) return;
    lastSyncedSearchRef.current = searchParamsKey;

    const urlKeyword = searchParams.get('keyword') || '';
    const urlLocation = searchParams.get('location') || '';
    const urlIndustry = searchParams.get('occupationId') || searchParams.get('industry') || 'all';

    applySearchParams({
      keyword: urlKeyword,
      location: urlLocation,
      industry: urlIndustry,
    });
  }, [searchParamsKey, searchParams, applySearchParams]);

  const handleResetFilters = () => {
    if (searchParamsKey) {
      lastSyncedSearchRef.current = '';
      setSearchParams({}, { replace: true });
    }
    resetFilters();
  };

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'JOB_SEEKER') {
      setAppliedJobIds(new Set());
      return;
    }

    let isMounted = true;
    applicationApi
      .getMyApplications({ page: 1, limit: 200 })
      .then((res) => {
        if (!isMounted) return;
        const list = Array.isArray(res)
          ? res
          : res?.data || res?.items || res?.applications || [];
        const ids = new Set();
        list.forEach((app) => {
          const st = (app.applicationStatus || app.status || '').toUpperCase();
          if (st === 'WITHDRAWN') return;
          const id = app.jobId || app.job?.jobId || app.job?.id;
          if (id) ids.add(String(id));
        });
        setAppliedJobIds(ids);
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [isAuthenticated, user?.role]);

  const handleApplySuccess = (jobTitle) => {
    const appliedId = selectedJob?.id || selectedJob?.jobId;
    if (appliedId) {
      setAppliedJobIds((prev) => {
        const next = new Set(prev);
        next.add(String(appliedId));
        return next;
      });
    }
    setToastMessage(`Đã nộp đơn vị trí: ${jobTitle}. Theo dõi tại Việc làm đã ứng tuyển.`);
    setTimeout(() => {
      setToastMessage('');
    }, 4000);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7F9] text-[#152329] font-sans">
      <AppHeader />

      <JobSearchBar />

      {/* Khung rộng đồng bộ 1384px với Header */}
      <main className="flex-1 max-w-[1384px] w-full mx-auto px-4 sm:px-6 py-7">
        <JobFilterBar onResetFilters={handleResetFilters} />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Cột trái 9/12: Danh sách việc làm */}
          <div className="lg:col-span-9 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-[#D5E2E7] pb-2">
              <div className="text-[15px] text-[#465860]">
                {loading ? (
                  <span className="inline-block w-44 h-4 bg-[#EFF6F8] rounded-[4px]" />
                ) : (
                  <>
                    Tìm thấy{' '}
                    <strong className="text-[#152329] font-semibold tabular-nums">
                      {totalCount.toLocaleString('vi-VN')}
                    </strong>{' '}
                    việc làm CNTT{location ? ` tại ${location}` : ''}
                  </>
                )}
              </div>

              <div className="ml-auto">
                <SelectDropdown
                  value={sortBy}
                  onChange={setSortBy}
                  options={SORT_OPTIONS}
                  prefixLabel="Sắp xếp:"
                  variant="pill-inline"
                  align="right"
                  menuWidthClass="w-48"
                  ariaLabel="Sắp xếp việc làm"
                />
              </div>
            </div>

            {loading ? (
              <div className="space-y-2.5">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="bg-white border border-[#D5E2E7] rounded-[4px] p-4 h-[164px]"
                  />
                ))}
              </div>
            ) : jobs.length === 0 ? (
              <EmptyState
                title="Chưa có việc làm phù hợp với bộ lọc này"
                description="Thử bỏ bớt điều kiện lọc hiện tại hoặc tìm kiếm bằng từ khóa khác."
                actionLabel="Xóa tất cả bộ lọc"
                onAction={handleResetFilters}
              />
            ) : (
              <div className="space-y-2.5">
                {jobs.map((job, idx) => {
                  const jid = job.id || job.jobId;
                  return (
                    <JobListItemCard
                      key={jid}
                      job={job}
                      variant="full"
                      highlighted={idx < 3}
                      isSaved={savedJobIds.includes(jid)}
                      isApplied={appliedJobIds.has(String(jid))}
                      onToggleSave={toggleSaveJob}
                      onQuickApply={setSelectedJob}
                    />
                  );
                })}
              </div>
            )}

            {!loading && jobs.length > 0 && <JobPagination />}
          </div>

          {/* Cột phải 3/12: Công ty đang tuyển (component dùng chung) + Theo dõi hồ sơ */}
          <aside className="lg:col-span-3 space-y-4 lg:sticky lg:top-20">
            <CompanyMiniList
              title="Công ty đang tuyển"
              companies={topCompanies}
              viewAllTo="/companies"
            />

            <div className="bg-[#003B4C] text-white rounded-[4px] p-5 space-y-3">
              <h2 className="text-[15px] font-semibold">Theo dõi hồ sơ ứng tuyển</h2>
              <p className="text-[13px] text-[#DCECF1] leading-relaxed">
                Xem trạng thái nhà tuyển dụng đã mở CV, đang xét duyệt hay mời phỏng vấn ngay tại Việc làm đã ứng tuyển.
              </p>
              <Link
                to="/my-applications"
                className="w-full h-9 rounded-[4px] bg-[#D98218] hover:bg-[#BF6F0E] text-[#152329] text-[13px] font-semibold inline-flex items-center justify-center transition-colors"
              >
                Xem việc làm đã ứng tuyển
              </Link>
            </div>
          </aside>
        </div>
      </main>

      {selectedJob && (
        <JobDetailModal
          job={selectedJob}
          company={selectedJob.company}
          isOpen={Boolean(selectedJob)}
          onClose={() => setSelectedJob(null)}
          onApplySuccess={handleApplySuccess}
        />
      )}

      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#003B4C] text-white px-4 py-3 rounded-[4px] shadow-float text-[13px] font-medium">
          {toastMessage}
        </div>
      )}

      <AppFooter />
    </div>
  );
};

export default JobListPage;
