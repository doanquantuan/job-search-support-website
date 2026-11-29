import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, MapPin, Users } from 'lucide-react';
import { CompanyLogo } from '@/components/common/CompanyLogo';

export const CompanyCard = ({ company }) => {
  const {
    id,
    companyId,
    name,
    companyName,
    logo,
    coverImage,
    environmentImages,
    cultureGallery,
    industry = 'Công nghệ thông tin',
    size,
    location,
    province,
    activeJobsCount = 0,
    isFeatured = false,
  } = company;

  const cid = id || companyId;
  const displayName = name || companyName || 'Doanh nghiệp';
  const displayLocation = location || province || 'Việt Nam';
  const jobsCount = Number(activeJobsCount) || 0;
  const rawBanner = coverImage || environmentImages?.[0] || cultureGallery?.[0];
  const hasRealBanner = rawBanner && !String(rawBanner).toLowerCase().includes('unsplash.com');

  return (
    <Link
      to={`/companies/${cid}`}
      className="group bg-white border border-[#D5E2E7] hover:border-[#005F78] hover:shadow-md rounded-[4px] overflow-hidden flex flex-col justify-between h-full transition-all duration-150"
    >
      <div>
        {/* Ảnh bìa công ty (đồng bộ phong cách banner thực tế trên HomePage) */}
        <div
          className="h-[126px] w-full relative overflow-hidden"
          style={{
            backgroundImage: 'linear-gradient(270deg, #006D87 0%, #002F3D 74%)',
          }}
        >
          {hasRealBanner && (
            <img
              src={rawBanner}
              alt={`${displayName} banner`}
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#00222C]/45 via-transparent to-transparent" />
          {isFeatured && (
            <span className="absolute top-3 right-3 text-[11px] font-semibold px-2.5 py-0.5 rounded-[4px] bg-[#D98218] text-white shadow-xs">
              Nổi bật
            </span>
          )}
        </div>

        {/* Nội dung chính: Logo trong suốt không viền + thông tin công ty */}
        <div className="p-5 flex items-start gap-4">
          <CompanyLogo
            src={logo}
            name={displayName}
            size="lg"
            className="w-[72px] h-[72px] rounded-[4px] shrink-0"
          />

          <div className="min-w-0 flex-1">
            <h3
              className="text-[16px] leading-[22px] font-semibold text-[#152329] group-hover:text-[#005F78] line-clamp-2 transition-colors"
              title={displayName}
            >
              {displayName}
            </h3>

            <p className="text-[13px] text-[#465860] mt-1 line-clamp-1">{industry}</p>

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-[#6A7C85] mt-1.5">
              <span className="inline-flex items-center gap-1 truncate">
                <MapPin className="w-3.5 h-3.5 text-[#6A7C85] shrink-0" />
                <span className="truncate">{displayLocation}</span>
              </span>
              {size && (
                <span className="inline-flex items-center gap-1 truncate">
                  <Users className="w-3.5 h-3.5 text-[#6A7C85] shrink-0" />
                  <span className="truncate">{size}</span>
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Chân thẻ: Badge số lượng việc làm + link Xem hồ sơ */}
      <div className="px-5 py-3.5 border-t border-[#E5E9F0] bg-[#FAFBFD] flex items-center justify-between text-[13px]">
        <span
          className={
            jobsCount > 0
              ? 'px-2.5 py-0.5 rounded-[4px] bg-[#E5F2F6] text-[#005F78] font-semibold'
              : 'text-[#6A7C85]'
          }
        >
          {jobsCount > 0 ? `${jobsCount} việc làm đang mở` : 'Đang cập nhật'}
        </span>
        <span className="inline-flex items-center gap-0.5 font-medium text-[#465860] group-hover:text-[#D98218] transition-colors">
          Xem hồ sơ
          <ArrowUpRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </Link>
  );
};

export default CompanyCard;
