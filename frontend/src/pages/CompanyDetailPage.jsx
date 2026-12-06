import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AppHeader } from '@/components/common/AppHeader';
import { AppFooter } from '@/components/common/AppFooter';
import { CompanyLogo } from '@/components/common/CompanyLogo';
import { SectionCard } from '@/components/common/SectionCard';
import { PageBreadcrumb } from '@/components/common/PageBreadcrumb';
import { Toast } from '@/components/common/Toast';
import { Button, EmptyState } from '@/components/ui';
import { useCompanyStore } from '@/store/useCompanyStore';
import { useAuthStore } from '@/store/useAuthStore';
import { companyApi } from '@/features/company/services/companyApi';
import { JobDetailModal } from '@/features/company/components/JobDetailModal';
import { ImageLightboxModal } from '@/features/company/components/ImageLightboxModal';
import { CompanyMiniList } from '@/features/company/components/CompanyMiniList';
import { JobListItemCard } from '@/features/job/components/JobListItemCard';
import {
  MapPin,
  Globe,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  Heart,
  Check,
  Image as ImageIcon,
} from 'lucide-react';

export const CompanyDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuthStore();
  const {
    currentCompany: company,
    similarCompanies,
    detailLoading: loading,
    fetchCompanyDetail,
    fetchFollowedCompanies,
    toggleFollowCompany,
    followedCompanyIds,
    isFollowing: checkIsFollowing,
  } = useCompanyStore();

  const isFollowing = id
    ? checkIsFollowing(id) ||
      (followedCompanyIds || []).some((fid) => String(fid).toLowerCase() === String(id).toLowerCase())
    : false;
  const [activeTab, setActiveTab] = useState('all');
  const [showAllJobs, setShowAllJobs] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [lightboxIndex, setLightboxIndex] = useState(null);

  useEffect(() => {
    fetchCompanyDetail(id);
    if (id) {
      companyApi.recordCompanyView(id).then((res) => {
        if (typeof res?.viewCount === 'number') {
          useCompanyStore.setState((state) => ({
            currentCompany: state.currentCompany
              ? { ...state.currentCompany, viewCount: res.viewCount }
              : state.currentCompany,
          }));
        }
      });
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (id && isAuthenticated && user?.role === 'JOB_SEEKER') {
      companyApi
        .getFollowStatus(id)
        .then((res) => {
          if (res?.isFollowing) {
            useCompanyStore.setState((state) => ({
              followedCompanyIds: [...new Set([...state.followedCompanyIds, id])],
            }));
          }
        })
        .catch(() => {});
      fetchFollowedCompanies();
    }
  }, [id, fetchCompanyDetail, isAuthenticated, user?.role, fetchFollowedCompanies]);

  const showToast = (title, message, type = 'success') => {
    setToast({ title, message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleToggleFollow = async () => {
    await toggleFollowCompany(id, company?.name);
  };

  const handleViewJob = (job) => {
    setSelectedJob(job);
    setIsModalOpen(true);
  };

  const handleApplySuccess = (jobTitle) => {
    showToast(
      'Ứng tuyển thành công',
      `Hồ sơ cho vị trí "${jobTitle}" đã được gửi tới nhà tuyển dụng.`,
    );
  };

  const handleTabClick = (tabId) => {
    setActiveTab(tabId);
    const tabsEl = document.getElementById('company-tabs');
    if (tabsEl) {
      const rect = tabsEl.getBoundingClientRect();
      if (rect.top < 0) {
        tabsEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4F7F9] text-[#152329] flex flex-col font-sans">
        <AppHeader />
        <main className="flex-1 max-w-[1384px] w-full mx-auto px-4 sm:px-6 py-7 space-y-6">
          <div className="h-5 w-48 bg-slate-200 rounded animate-pulse" />
          <div className="h-64 w-full bg-white border border-[#D5E2E7] rounded-[4px] animate-pulse" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 space-y-4">
              <div className="h-44 w-full bg-white border border-[#D5E2E7] rounded-[4px] animate-pulse" />
              <div className="h-56 w-full bg-white border border-[#D5E2E7] rounded-[4px] animate-pulse" />
            </div>
            <div className="lg:col-span-4 space-y-4">
              <div className="h-44 w-full bg-white border border-[#D5E2E7] rounded-[4px] animate-pulse" />
            </div>
          </div>
        </main>
        <AppFooter />
      </div>
    );
  }

  if (!company) {
    return (
      <div className="min-h-screen bg-[#F4F7F9] text-[#152329] flex flex-col font-sans">
        <AppHeader />
        <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-14">
          <EmptyState
            title="Không tìm thấy thông tin công ty"
            description="Doanh nghiệp này không tồn tại hoặc đã ngừng hoạt động."
            actionLabel="Quay lại danh sách công ty"
            onAction={() => navigate('/companies')}
          />
        </main>
        <AppFooter />
      </div>
    );
  }

  const {
    name = 'Công ty',
    logo,
    coverImage,
    industry = 'Công nghệ thông tin',
    location = 'Việt Nam',
    address = 'Việt Nam',
    size = 'Đang cập nhật',
    description = '',
    website = '',
    founded = company.foundedYear ? String(company.foundedYear) : company.founded || 'Chưa cập nhật',
    tags = [],
    jobs = [],
    cultureGallery = [],
  } = company;

  const displayedJobs = showAllJobs ? jobs : jobs.slice(0, 5);

  const activityFields =
    tags.length > 0
      ? tags
      : [
          'Phát triển ứng dụng & Giải pháp số',
          'Chuyển đổi số doanh nghiệp',
          'Điện toán đám mây (Cloud Computing)',
          'Trí tuệ nhân tạo (AI & Data)',
        ];

  const isRealCover =
    (coverImage || cultureGallery[0]) &&
    !String(coverImage || cultureGallery[0]).toLowerCase().includes('unsplash.com');

  return (
    <div className="min-h-screen bg-[#F4F7F9] text-[#152329] flex flex-col font-sans">
      <AppHeader />
      <Toast toast={toast} onClose={() => setToast(null)} />

      <JobDetailModal
        job={selectedJob}
        company={company}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onApplySuccess={handleApplySuccess}
      />

      <ImageLightboxModal
        images={cultureGallery}
        currentIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
        altPrefix={`Không gian làm việc tại ${name}`}
      />

      {/* Khung rộng đồng bộ 1384px với Header & trang Việc làm */}
      <main className="flex-1 max-w-[1384px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        <PageBreadcrumb
          items={[
            { label: 'Trang chủ', to: '/' },
            { label: 'Công ty', to: '/companies' },
            { label: name },
          ]}
        />

        {/* Top Banner Card đồng bộ phong cách Hero HomePage */}
        <div className="bg-white border border-[#D5E2E7] rounded-[4px] overflow-hidden">
          <div
            className="h-44 sm:h-60 w-full relative overflow-hidden"
            style={{
              backgroundImage: 'linear-gradient(270deg, #006D87 0%, #002F3D 74%)',
            }}
          >
            {isRealCover && (
              <img
                src={coverImage || cultureGallery[0]}
                alt={`${name} cover`}
                className="w-full h-full object-cover"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#00222C]/45 via-transparent to-transparent" />
          </div>

          <div className="p-5 sm:p-6 sm:pb-4 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start sm:items-center gap-4">
                <CompanyLogo
                  src={logo}
                  name={name}
                  size="xl"
                  className="w-20 h-20 sm:w-24 sm:h-24 rounded-[4px] shrink-0"
                />

                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h1 className="text-[20px] sm:text-[24px] font-bold text-[#152329] tracking-tight">
                      {name}
                    </h1>
                    <CheckCircle2
                      className="w-4 h-4 text-[#237A3E] shrink-0"
                      title="Doanh nghiệp đã xác thực"
                    />
                  </div>
                  <p className="text-[13px] text-[#465860] flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span>{industry}</span>
                    <span className="text-slate-300">·</span>
                    <span>{location}</span>
                    <span className="text-slate-300">·</span>
                    <span>{size}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 self-start sm:self-center shrink-0 w-full sm:w-auto">
                {website && (
                  <a
                    href={website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-10 px-4 text-[13px] font-semibold border border-[#D5E2E7] text-[#465860] hover:border-[#005F78] hover:text-[#005F78] rounded-[4px] inline-flex items-center justify-center flex-1 sm:flex-initial gap-1.5 transition-colors"
                  >
                    <Globe className="w-4 h-4 text-[#6A7C85]" />
                    <span>Website</span>
                  </a>
                )}

                <Button
                  variant={isFollowing ? 'secondary' : 'cta'}
                  onClick={handleToggleFollow}
                  className={`flex-1 sm:flex-initial ${
                    isFollowing ? 'border-[#005F78] bg-white text-[#152329] hover:bg-[#F7FAFB]' : ''
                  }`}
                >
                  {isFollowing ? (
                    <>
                      <Check className="w-4 h-4 text-[#005F78]" />
                      <span>Đang theo dõi</span>
                    </>
                  ) : (
                    <>
                      <Heart className="w-4 h-4" />
                      <span>Theo dõi</span>
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* Tabs sắc góc 4px */}
            <div
              id="company-tabs"
              className="pt-3 border-t border-[#E5E9F0] flex items-center gap-2 overflow-x-auto"
            >
              {[
                { id: 'all', label: 'Giới thiệu' },
                { id: 'jobs', label: `Việc làm (${jobs.length})` },
                { id: 'culture', label: `Hình ảnh (${cultureGallery.length})` },
              ].map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleTabClick(tab.id)}
                    className={`px-4 py-1.5 rounded-[4px] text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-[#005F78] text-white'
                        : 'text-[#465860] hover:bg-[#EFF6F8] hover:text-[#005F78]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Main 2-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 space-y-5">
            {activeTab === 'all' && (
              <>
                <SectionCard title="Giới thiệu công ty" size="md" bodyClassName="p-5 sm:p-6">
                  <p className="text-[14px] text-[#374151] leading-[1.7] whitespace-pre-line">
                    {description ||
                      `${name} hoạt động trong lĩnh vực ${industry}. Doanh nghiệp chú trọng xây dựng môi trường làm việc chuyên nghiệp và cơ hội phát triển bền vững cho đội ngũ kỹ sư.`}
                  </p>
                </SectionCard>

                <SectionCard title="Lĩnh vực hoạt động" size="md" bodyClassName="p-5 sm:p-6">
                  <div className="flex flex-wrap gap-2">
                    {activityFields.map((field, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1.5 rounded-[4px] bg-[#EFF6F8] border border-[#D5E2E7] text-[#005F78] text-[13px] font-medium"
                      >
                        {field}
                      </span>
                    ))}
                  </div>
                </SectionCard>

                {jobs.length > 0 && (
                  <SectionCard
                    title="Vị trí đang tuyển dụng"
                    subtitle={`${jobs.length} vị trí đang mở hồ sơ`}
                    size="md"
                    bodyClassName="px-5 py-3 divide-y divide-[#E5E9F0]"
                    rightAction={
                      <button
                        type="button"
                        onClick={() => handleTabClick('jobs')}
                        className="text-[13px] font-semibold text-[#005F78] hover:text-[#D98218] hover:underline cursor-pointer"
                      >
                        Xem tất cả ({jobs.length}) →
                      </button>
                    }
                  >
                    {jobs.slice(0, 4).map((job) => (
                      <JobListItemCard
                        key={job.id}
                        job={job}
                        variant="compact"
                        onQuickApply={handleViewJob}
                      />
                    ))}
                  </SectionCard>
                )}
              </>
            )}

            {activeTab === 'jobs' && (
              <SectionCard
                title="Việc làm đang tuyển"
                size="md"
                bodyClassName="p-5"
                rightAction={
                  <span className="px-2.5 py-0.5 rounded-[4px] bg-white border border-[#D5E2E7] text-[#005F78] text-[12px] font-semibold">
                    {jobs.length} vị trí đang mở
                  </span>
                }
              >
                {jobs.length === 0 ? (
                  <div className="py-8 px-4 text-center rounded-[4px] bg-[#F7FAFB] border border-[#E5E9F0] text-[#465860] text-[13px]">
                    <Briefcase className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    <p className="font-semibold text-[#152329]">
                      Hiện chưa có vị trí nào đang tuyển
                    </p>
                    <p className="text-[12px] text-[#6A7C85] mt-0.5">
                      Theo dõi công ty để nhận thông báo ngay khi có tin tuyển dụng mới.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#E5E9F0]">
                    {displayedJobs.map((job) => (
                      <JobListItemCard
                        key={job.id}
                        job={job}
                        variant="compact"
                        onQuickApply={handleViewJob}
                      />
                    ))}
                  </div>
                )}

                {jobs.length > 5 && (
                  <div className="pt-4">
                    <Button
                      variant="secondary"
                      className="w-full"
                      onClick={() => setShowAllJobs(!showAllJobs)}
                    >
                      {showAllJobs
                        ? 'Thu gọn danh sách việc làm'
                        : `Xem tất cả ${jobs.length} việc làm`}
                    </Button>
                  </div>
                )}
              </SectionCard>
            )}

            {activeTab === 'culture' && (
              <SectionCard
                title="Hình ảnh & Không gian làm việc"
                size="md"
                bodyClassName="p-5"
                rightAction={
                  <span className="text-[12px] text-[#6A7C85] font-medium">
                    {cultureGallery.length} hình ảnh
                  </span>
                }
              >
                {cultureGallery.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {cultureGallery.map((imgUrl, idx) => (
                      <button
                        key={`${imgUrl}-${idx}`}
                        type="button"
                        onClick={() => setLightboxIndex(idx)}
                        className="aspect-4/3 rounded-[4px] overflow-hidden bg-slate-100 border border-[#D5E2E7] group relative cursor-pointer"
                        title="Nhấn để phóng to"
                      >
                        <img
                          src={imgUrl}
                          alt={`${name} environment ${idx + 1}`}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="py-8 px-4 rounded-[4px] bg-[#F7FAFB] border border-dashed border-[#D5E2E7] text-center space-y-1.5">
                    <ImageIcon className="w-7 h-7 text-slate-300 mx-auto" />
                    <p className="text-[13px] font-medium text-[#6A7C85]">
                      Doanh nghiệp chưa cập nhật hình ảnh không gian làm việc.
                    </p>
                  </div>
                )}
              </SectionCard>
            )}
          </div>

          {/* Right Sidebar */}
          <aside className="lg:col-span-4 space-y-5">
            <SectionCard title="Thông tin chung" size="sm" bodyClassName="p-5">
              <dl className="space-y-3 text-[13px]">
                <div>
                  <dt className="text-[11px] text-[#6A7C85] uppercase font-semibold">Quy mô</dt>
                  <dd className="font-semibold text-[#152329] mt-0.5">{size}</dd>
                </div>

                <div>
                  <dt className="text-[11px] text-[#6A7C85] uppercase font-semibold">Ngành nghề</dt>
                  <dd className="font-semibold text-[#152329] mt-0.5">{industry}</dd>
                </div>

                <div>
                  <dt className="text-[11px] text-[#6A7C85] uppercase font-semibold">Thành lập</dt>
                  <dd className="font-semibold text-[#152329] mt-0.5">{founded}</dd>
                </div>

                {website && (
                  <div>
                    <dt className="text-[11px] text-[#6A7C85] uppercase font-semibold">Website</dt>
                    <dd className="mt-0.5">
                      <a
                        href={website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#005F78] hover:text-[#D98218] hover:underline inline-flex items-center gap-1 break-all"
                      >
                        <span>{website.replace(/^https?:\/\//, '')}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    </dd>
                  </div>
                )}
              </dl>
            </SectionCard>

            <SectionCard title="Địa chỉ văn phòng" size="sm" bodyClassName="p-5 space-y-3">
              <div className="flex items-start gap-2 text-[13px] text-[#465860] leading-relaxed">
                <MapPin className="w-4 h-4 text-[#005F78] shrink-0 mt-0.5" />
                <p>{address}</p>
              </div>

              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${address}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-9 rounded-[4px] border border-[#D5E2E7] text-[13px] font-semibold text-[#465860] hover:border-[#005F78] hover:text-[#005F78] inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>Xem trên Google Maps</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </SectionCard>

            <CompanyMiniList
              title="Công ty tương tự"
              companies={similarCompanies}
              viewAllTo="/companies"
              showIndustry
            />
          </aside>
        </div>
      </main>

      <AppFooter />
    </div>
  );
};

export default CompanyDetailPage;
