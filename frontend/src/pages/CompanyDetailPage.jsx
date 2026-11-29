import React, { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ExternalLink, Heart, Share2 } from "lucide-react";
import { AppHeader } from "@/components/common/AppHeader";
import { AppFooter } from "@/components/common/AppFooter";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { JobDetailModal } from "@/features/company/components/JobDetailModal";
import { ImageLightboxModal } from "@/features/company/components/ImageLightboxModal";
import {
  Button,
  EmptyState,
  JobCard,
  Panel,
  ResponseSignal,
  Tag,
} from "@/components/ui";
import { useCompanyStore } from "@/store/useCompanyStore";
import { useAuthStore } from "@/store/useAuthStore";
import { useJobStore } from "@/store/useJobStore";
import { toast } from "@/store/useToastStore";
import { companyApi } from "@/features/company/services/companyApi";
import { formatLocationCompact, getCompanyDisplayName } from "@/lib/format";

export const CompanyDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuthStore();
  const { savedJobIds, toggleSaveJob } = useJobStore();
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
      (followedCompanyIds || []).some(
        (fid) => String(fid).toLowerCase() === String(id).toLowerCase(),
      )
    : false;

  const [selectedJob, setSelectedJob] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(null);

  useEffect(() => {
    fetchCompanyDetail(id);
    if (id) {
      companyApi.recordCompanyView(id).catch(() => {});
    }
    window.scrollTo({ top: 0, behavior: "instant" });
    if (id && isAuthenticated && user?.role === "JOB_SEEKER") {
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

  const handleToggleFollow = async () => {
    await toggleFollowCompany(id, company?.name);
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      toast.info("Đã sao chép liên kết", "Liên kết trang công ty đã lưu vào bộ nhớ tạm.");
    }
  };

  const handleApplySuccess = (jobTitle) => {
    toast.success(
      "Đã nộp đơn",
      `Đã nộp đơn vị trí "${jobTitle}". Theo dõi tiến độ tại Đơn của tôi.`,
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-mist text-ink flex flex-col font-sans">
        <AppHeader />
        <main className="flex-1 max-w-page w-full mx-auto px-4 md:px-6 xl:px-8 py-8 space-y-6">
          <div className="h-4 w-36 bg-line rounded-tag animate-pulse" />
          <Panel className="p-6 h-44 animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <Panel key={i} className="h-44 animate-pulse" />
            ))}
          </div>
        </main>
        <AppFooter />
      </div>
    );
  }

  if (!company) {
    return (
      <div className="min-h-screen bg-mist text-ink flex flex-col font-sans">
        <AppHeader />
        <main className="flex-1 max-w-page w-full mx-auto px-4 md:px-6 xl:px-8 py-14">
          <EmptyState
            title="Không tìm thấy thông tin công ty."
            description="Doanh nghiệp này không tồn tại hoặc đã tạm ẩn."
            actionLabel="Quay lại danh sách công ty"
            onAction={() => navigate("/companies")}
          />
        </main>
        <AppFooter />
      </div>
    );
  }

  const displayName = getCompanyDisplayName(company);
  const industry = company.industry || "Công nghệ thông tin";
  const city = formatLocationCompact(company.location || company.province);
  const size = company.size || null;
  const website = company.website || "";
  const description = company.description || "";
  const jobs = Array.isArray(company.jobs) ? company.jobs : [];
  const tags = Array.isArray(company.tags) ? company.tags.filter(Boolean) : [];
  const cultureGallery = Array.isArray(company.cultureGallery)
    ? company.cultureGallery
    : [];

  return (
    <div className="min-h-screen bg-mist text-ink flex flex-col font-sans">
      <AppHeader />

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
        altPrefix={`Không gian làm việc tại ${displayName}`}
      />

      <main className="flex-1 max-w-page w-full mx-auto px-4 md:px-6 xl:px-8 py-7 space-y-8">
        {/* Breadcrumb */}
        <nav aria-label="Đường dẫn" className="flex items-center gap-2 text-[13px] text-ink-soft">
          <Link
            to="/companies"
            className="inline-flex items-center gap-1 font-medium hover:text-petrol-700"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Công ty</span>
          </Link>
          <span className="text-ink-faint">/</span>
          <span className="text-ink font-medium truncate">{displayName}</span>
        </nav>

        {/* Đầu trang công ty (không hiển thị lượt xem) */}
        <Panel className="p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
            <div className="flex items-start gap-4">
              <CompanyLogo src={company.logo} name={displayName} size={64} />
              <div className="space-y-1.5 min-w-0">
                <h1 className="text-[26px] sm:text-[30px] leading-[1.25] font-bold text-ink">
                  {displayName}
                </h1>
                <p className="text-[14px] text-ink-soft">
                  {industry} · {city}
                  {size ? ` · ${size}` : ""}
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-0.5 text-[13px]">
                  {website && (
                    <a
                      href={website.startsWith("http") ? website : `https://${website}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-petrol-700 font-medium hover:underline"
                    >
                      <span>{website.replace(/^https?:\/\//, "")}</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  )}
                  <ResponseSignal
                    replyDays={company.avgReplyDays}
                    viewRate={company.applicationViewRate}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <Button
                variant={isFollowing ? "secondary" : "primary"}
                size="sm"
                onClick={handleToggleFollow}
              >
                <Heart
                  className={`w-4 h-4 ${isFollowing ? "fill-current text-danger" : ""}`}
                  aria-hidden="true"
                />
                <span>{isFollowing ? "Đang theo dõi" : "Theo dõi"}</span>
              </Button>
              <Button variant="secondary" size="sm" onClick={handleShare}>
                <Share2 className="w-4 h-4" aria-hidden="true" />
                <span>Chia sẻ</span>
              </Button>
            </div>
          </div>

          {description && (
            <div className="pt-4 border-t border-line space-y-3">
              <h2 className="text-[16px] font-semibold text-ink">Giới thiệu</h2>
              <p className="text-[15px] leading-[1.6] text-ink-soft max-w-prose whitespace-pre-line">
                {description}
              </p>
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {tags.map((tag) => (
                    <Tag key={tag}>{tag}</Tag>
                  ))}
                </div>
              )}
            </div>
          )}

          {company.address && (
            <div className="pt-4 border-t border-line text-[14px]">
              <span className="text-ink-faint">Địa chỉ: </span>
              <span className="text-ink">{company.address}</span>
            </div>
          )}
        </Panel>

        {/* Danh sách việc đang mở dạng JobCard */}
        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-[20px] font-semibold text-ink">
              Việc làm đang mở ({jobs.length})
            </h2>
          </div>

          {jobs.length === 0 ? (
            <EmptyState
              title="Hiện chưa có vị trí đang mở."
              description="Theo dõi công ty để nhận thông báo khi có tin tuyển dụng mới."
              actionLabel={isFollowing ? "Xem việc làm khác" : "Theo dõi công ty"}
              onAction={() => (isFollowing ? navigate("/jobs") : handleToggleFollow())}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {jobs.map((job) => {
                const jid = job.id || job.jobId;
                const enriched = {
                  ...job,
                  companyName: displayName,
                  companyLogo: company.logo,
                };
                return (
                  <JobCard
                    key={jid}
                    job={enriched}
                    isSaved={savedJobIds.includes(jid)}
                    onToggleSave={toggleSaveJob}
                  />
                );
              })}
            </div>
          )}
        </section>

        {/* Công ty cùng lĩnh vực */}
        {Array.isArray(similarCompanies) && similarCompanies.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-[20px] font-semibold text-ink">Công ty tương tự</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {similarCompanies.slice(0, 4).map((sc) => {
                const scId = sc.id || sc.companyId;
                const scName = getCompanyDisplayName(sc);
                return (
                  <Link
                    key={scId}
                    to={`/companies/${scId}`}
                    className="group bg-surface border border-line hover:border-petrol-600 rounded-surface p-4 flex items-center justify-between gap-4 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <CompanyLogo src={sc.logo} name={scName} size={48} />
                      <div className="min-w-0">
                        <p className="text-[15px] font-semibold text-ink group-hover:text-petrol-700 truncate">
                          {scName}
                        </p>
                        <p className="text-[13px] text-ink-soft truncate">
                          {sc.industry || "CNTT"} · {formatLocationCompact(sc.location)}
                        </p>
                      </div>
                    </div>
                    {Number(sc.activeJobsCount) > 0 && (
                      <span className="text-[13px] font-semibold text-petrol-700 shrink-0 tabular-nums">
                        {sc.activeJobsCount} việc
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </main>

      <AppFooter />
    </div>
  );
};

export default CompanyDetailPage;
