import React, { useEffect, useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Search,
  MapPin,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
  Code2,
  Cloud,
  Database,
  ShieldCheck,
  Bug,
  Layers,
  Palette,
  FileText,
  ClipboardCheck,
  Briefcase,
  Building2,
} from "lucide-react";
import { AppHeader } from "@/components/common/AppHeader";
import { AppFooter } from "@/components/common/AppFooter";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { PillSearchBar } from "@/components/common/PillSearchBar";
import { SectionCard } from "@/components/common/SectionCard";
import { ApplyJobModal } from "@/features/job/components/ApplyJobModal";
import { StatusTrack, EmptyState } from "@/components/ui";
import { jobApi } from "@/features/job/services/jobApi";
import { companyApi } from "@/features/company/services/companyApi";
import { applicationApi } from "@/features/job/services/applicationApi";
import { useJobStore } from "@/store/useJobStore";
import { useAuthStore } from "@/store/useAuthStore";
import { toast } from "@/store/useToastStore";
import { LOCATIONS } from "@/constants/jobFilters";
import { matchJobByCategory } from "@/constants/categories";

const getOccupationIcon = (name = "") => {
  const lower = name.toLowerCase();
  if (lower.includes("an toàn") || lower.includes("bảo mật") || lower.includes("security")) {
    return ShieldCheck;
  }
  if (lower.includes("devops") || lower.includes("cloud") || lower.includes("hạ tầng")) {
    return Cloud;
  }
  if (lower.includes("dữ liệu") || lower.includes("ai") || lower.includes("data")) {
    return Database;
  }
  if (lower.includes("kiểm thử") || lower.includes("qa") || lower.includes("test")) {
    return Bug;
  }
  if (lower.includes("quản trị") || lower.includes("pm") || lower.includes("ba")) {
    return Layers;
  }
  if (lower.includes("thiết kế") || lower.includes("ui") || lower.includes("ux")) {
    return Palette;
  }
  return Code2;
};

const parseSalaryMillions = (rawSalary) => {
  if (!rawSalary) return 0;
  const s = String(rawSalary).toLowerCase().trim();
  if (!s || s.includes("thỏa thuận") || s.includes("thoả thuận") || s === "negotiable") {
    return 0;
  }
  const nums = (s.match(/\d+(?:[.,]\d+)?/g) || [])
    .map((n) => parseFloat(n.replace(",", ".")))
    .filter((n) => !isNaN(n) && n > 0);
  if (!nums.length) return 0;
  const isUsd = s.includes("$") || s.includes("usd");
  const converted = nums.map((n) => {
    if (isUsd) return Math.round((n * 25.4) / 1000);
    if (n > 1000000) return Math.round(n / 1000000);
    return Math.round(n);
  });
  return Math.max(...converted);
};

const isRecentJob = (rawDate) => {
  if (!rawDate) return false;
  const d = new Date(rawDate);
  if (isNaN(d.getTime())) return false;
  return (Date.now() - d.getTime()) / (1000 * 60 * 60 * 24) <= 7;
};

const isUrgentJob = (rawDeadline) => {
  if (!rawDeadline) return false;
  const d = new Date(rawDeadline);
  if (isNaN(d.getTime())) return false;
  const diff = Math.ceil((d.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  return diff >= 0 && diff <= 4;
};

const formatShortTimestamp = (raw) => {
  if (!raw) return "";
  const d = new Date(raw);
  if (isNaN(d.getTime())) return "";
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")} ${String(
    d.getHours(),
  ).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

export const HomePage = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const {
    keyword,
    setKeyword,
    location: storeLocation,
    setLocation: setStoreLocation,
    selectedJob,
    setSelectedJob,
  } = useJobStore();

  const [searchKeyword, setSearchKeyword] = useState(keyword || "");
  const [selectedLocation, setSelectedLocation] = useState(storeLocation || "");

  const [jobs, setJobs] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [occupations, setOccupations] = useState([]);
  const [myApplications, setMyApplications] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [jobsError, setJobsError] = useState(false);
  const [loadingCompanies, setLoadingCompanies] = useState(true);

  const [bestPage, setBestPage] = useState(0);
  const [latestPage, setLatestPage] = useState(0);
  const [spotlightIdx, setSpotlightIdx] = useState(0);
  const [heroBannerIdx, setHeroBannerIdx] = useState(0);

  const BEST_PER_PAGE = 9;
  const LATEST_PER_PAGE = 9;

  const loadJobs = async () => {
    try {
      setLoadingJobs(true);
      setJobsError(false);
      const res = await jobApi.getJobs({ limit: 45 });
      const list = Array.isArray(res) ? res : res?.jobs || res?.data || [];
      setJobs(list);
    } catch (err) {
      console.error("Lỗi tải danh sách việc làm:", err);
      setJobsError(true);
    } finally {
      setLoadingJobs(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    loadJobs();

    companyApi
      .getCompanies({ limit: 12 })
      .then((res) => {
        if (!isMounted || !res) return;
        const list = Array.isArray(res) ? res : res.companies || res.data || [];
        setCompanies(list);
      })
      .catch((err) => console.error("Lỗi tải danh sách công ty:", err))
      .finally(() => {
        if (isMounted) setLoadingCompanies(false);
      });

    jobApi
      .getOccupations()
      .then((data) => {
        if (isMounted && Array.isArray(data)) {
          setOccupations(
            data.filter((o) => o?.occupationName && o.occupationName.trim().length > 2),
          );
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    if (user?.role === "JOB_SEEKER") {
      applicationApi
        .getMyApplications({ limit: 10 })
        .then((res) => {
          if (!isMounted || !res) return;
          const items = Array.isArray(res)
            ? res
            : res.applications || res.data || res.items || [];
          setMyApplications(items);
        })
        .catch(() => {});
    } else {
      setMyApplications([]);
    }
    return () => {
      isMounted = false;
    };
  }, [user?.id, user?.role]);

  const latestRealApplication = useMemo(() => {
    if (!myApplications.length) return null;
    const app = myApplications[0];
    let resolvedCompany =
      app.companyName || app.job?.companyName || app.company?.companyName || app.company?.name;
    if (!resolvedCompany) {
      const appJobId = app.jobId || app.job?.jobId || app.job?.id;
      const matchedJob = jobs.find((j) => (j.id || j.jobId) === appJobId);
      if (matchedJob) {
        resolvedCompany =
          matchedJob.companyName || matchedJob.company?.companyName || matchedJob.company?.name;
      }
    }
    if (!resolvedCompany && app.companyId) {
      const matchedCompany = companies.find((c) => (c.id || c.companyId) === app.companyId);
      if (matchedCompany) resolvedCompany = matchedCompany.name || matchedCompany.companyName;
    }
    return { ...app, resolvedCompanyName: resolvedCompany || null };
  }, [myApplications, jobs, companies]);

  const handleSearchSubmit = (e) => {
    if (e) e.preventDefault();
    setKeyword(searchKeyword.trim());
    setStoreLocation(selectedLocation);
    const params = new URLSearchParams();
    if (searchKeyword.trim()) params.set("keyword", searchKeyword.trim());
    if (selectedLocation) params.set("location", selectedLocation);
    navigate(`/jobs?${params.toString()}`);
  };

  const handleGoRecruiter = () => {
    if (user && user.role === "JOB_SEEKER") {
      logout();
    }
    navigate("/recruiter");
  };

  const sortedCompanies = useMemo(() => {
    return [...companies].sort(
      (a, b) => (Number(b.activeJobsCount) || 0) - (Number(a.activeJobsCount) || 0),
    );
  }, [companies]);

  const topFourCompanies = sortedCompanies.slice(0, 4);
  const spotlightCompanies = sortedCompanies.slice(0, 5);
  const activeSpotlight = spotlightCompanies[spotlightIdx] || spotlightCompanies[0] || null;
  const heroBannerCompanies = useMemo(() => {
    const withBanner = sortedCompanies.filter(
      (c) => c.coverImage || c.environmentImages?.[0] || c.cultureGallery?.[0],
    );
    return withBanner.length > 0 ? withBanner : sortedCompanies;
  }, [sortedCompanies]);
  const activeHeroCompany =
    heroBannerCompanies[heroBannerIdx % Math.max(1, heroBannerCompanies.length)] || null;

  useEffect(() => {
    if (heroBannerCompanies.length <= 1) return;
    const timer = setInterval(() => {
      setHeroBannerIdx((prev) => (prev + 1) % heroBannerCompanies.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [heroBannerCompanies.length]);

  const bestTotalPages = Math.max(1, Math.ceil(jobs.length / BEST_PER_PAGE));
  const bestDisplayed = useMemo(() => {
    const start = bestPage * BEST_PER_PAGE;
    return jobs.slice(start, start + BEST_PER_PAGE);
  }, [jobs, bestPage]);

  const highSalaryJobs = useMemo(() => {
    return [...jobs]
      .sort((a, b) => parseSalaryMillions(b.salary) - parseSalaryMillions(a.salary))
      .slice(0, 6);
  }, [jobs]);

  const latestSorted = useMemo(() => {
    return [...jobs].sort((a, b) => {
      const ta = new Date(a.publishedAt || a.createdAt || 0).getTime();
      const tb = new Date(b.publishedAt || b.createdAt || 0).getTime();
      return tb - ta;
    });
  }, [jobs]);
  const latestTotalPages = Math.max(1, Math.ceil(latestSorted.length / LATEST_PER_PAGE));
  const latestDisplayed = useMemo(() => {
    const start = latestPage * LATEST_PER_PAGE;
    return latestSorted.slice(start, start + LATEST_PER_PAGE);
  }, [latestSorted, latestPage]);

  const occupationCards = useMemo(() => {
    return occupations.slice(0, 5).map((occ) => {
      const cleanName = occ.occupationName.replace(/\s*\(.*?\)\s*/g, "").trim();
      const count = jobs.filter((j) => matchJobByCategory(j, occ.occupationName)).length;
      return {
        id: occ.occupationId || occ.id || cleanName,
        cleanName,
        count,
        Icon: getOccupationIcon(occ.occupationName),
      };
    });
  }, [occupations, jobs]);

  return (
    <div className="min-h-screen bg-white text-[#152329] flex flex-col font-sans">
      <AppHeader />

      <main className="flex-1">
        {/* ══════════════════════════════════════════════════════════════════
            1. KHỐI XANH THAN CHÌ ĐẬM (#006D87 -> #002F3D) + KHUNG 1200px
           ══════════════════════════════════════════════════════════════════ */}
        <section
          className="text-white pt-6 pb-10"
          style={{
            backgroundImage: "linear-gradient(270deg, #006D87 0%, #002F3D 74%)",
          }}
        >
          <div className="max-w-[1384px] mx-auto px-4 sm:px-6 space-y-6">
            {/* Thanh tìm kiếm Pill 1200 x 44px dùng chung toàn hệ thống */}
            <PillSearchBar
              keyword={searchKeyword}
              onKeywordChange={setSearchKeyword}
              placeholder="Tìm kiếm việc làm, kỹ năng, công ty..."
              location={selectedLocation}
              onLocationChange={setSelectedLocation}
              locationOptions={LOCATIONS}
              submitLabel="Tìm kiếm"
              onSubmit={handleSearchSubmit}
            />

            {/* Banner Doanh nghiệp nổi bật trên Hero (ảnh bìa + logo + thanh thông tin tối ở dưới) */}
            {loadingCompanies ? (
              <div className="h-[380px] sm:h-[460px] md:h-[540px] rounded-[4px] bg-white/10 animate-pulse" />
            ) : activeHeroCompany ? (
              <div className="rounded-[4px] overflow-hidden shadow-lg border border-white/10 bg-[#002632]">
                {/* Phần ảnh banner công ty */}
                <div className="relative h-[280px] sm:h-[380px] md:h-[460px] w-full bg-[#003B4C] overflow-hidden group">
                  {(activeHeroCompany.coverImage ||
                    activeHeroCompany.environmentImages?.[0] ||
                    activeHeroCompany.cultureGallery?.[0]) && (
                    <img
                      src={
                        activeHeroCompany.coverImage ||
                        activeHeroCompany.environmentImages?.[0] ||
                        activeHeroCompany.cultureGallery?.[0]
                      }
                      alt={`${activeHeroCompany.name || activeHeroCompany.companyName} banner`}
                      className="w-full h-full object-cover transition-transform duration-500"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#002632]/85 via-[#002632]/20 to-transparent" />

                  {/* Logo công ty nổi trực tiếp không viền ở góc trên trái */}
                  <div className="absolute top-4 left-5 sm:top-6 sm:left-7">
                    <CompanyLogo
                      src={activeHeroCompany.logo}
                      name={activeHeroCompany.name || activeHeroCompany.companyName}
                      size="xl"
                      className="w-36 h-16 sm:w-44 sm:h-20 drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]"
                    />
                  </div>

                  {/* Tên công ty nổi bật ở góc dưới trái */}
                  <div className="absolute bottom-4 left-4 right-16 sm:bottom-5 sm:left-6">
                    <h1 className="text-[22px] sm:text-[32px] font-extrabold uppercase tracking-tight text-white drop-shadow-sm line-clamp-1">
                      {activeHeroCompany.name || activeHeroCompany.companyName}
                    </h1>
                    <p className="text-[13px] sm:text-[14px] text-slate-200 mt-0.5 line-clamp-1">
                      {activeHeroCompany.industry || "Công nghệ thông tin"} ·{" "}
                      {activeHeroCompany.location || activeHeroCompany.province || "Việt Nam"}
                      {Number(activeHeroCompany.activeJobsCount) > 0
                        ? ` · ${activeHeroCompany.activeJobsCount} vị trí đang mở`
                        : ""}
                    </p>
                  </div>

                  {/* Nút chuyển banner trước / sau */}
                  {heroBannerCompanies.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setHeroBannerIdx(
                            (prev) =>
                              (prev - 1 + heroBannerCompanies.length) %
                              heroBannerCompanies.length,
                          )
                        }
                        aria-label="Công ty trước"
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setHeroBannerIdx((prev) => (prev + 1) % heroBannerCompanies.length)
                        }
                        aria-label="Công ty tiếp theo"
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>

                      {/* Chấm chỉ báo góc dưới phải */}
                      <div className="absolute bottom-4 right-4 sm:bottom-5 sm:right-6 flex items-center gap-1.5">
                        {heroBannerCompanies.map((c, idx) => (
                          <button
                            key={c.id || idx}
                            type="button"
                            onClick={() => setHeroBannerIdx(idx)}
                            aria-label={`Banner ${idx + 1}`}
                            className={`h-1.5 rounded-full transition-all cursor-pointer ${
                              idx === heroBannerIdx % heroBannerCompanies.length
                                ? "w-5 bg-[#D98218]"
                                : "w-1.5 bg-white/50 hover:bg-white/80"
                            }`}
                          />
                        ))}
                      </div>
                    </>
                  )}
                </div>

                {/* Thanh thông tin công ty nền tối ngay bên dưới banner */}
                <div className="bg-[#002632] px-5 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-white/10">
                  <div className="flex items-center gap-5 min-w-0">
                    <CompanyLogo
                      src={activeHeroCompany.logo}
                      name={activeHeroCompany.name || activeHeroCompany.companyName}
                      size="lg"
                      className="w-24 h-14 sm:w-28 sm:h-16 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-[14px] sm:text-[15px] font-semibold text-white line-clamp-1">
                        {activeHeroCompany.description ||
                          `${activeHeroCompany.name || activeHeroCompany.companyName} — Doanh nghiệp công nghệ đang tuyển dụng trên Jobloria.`}
                      </p>
                      <p className="text-[13px] text-[#9FC5D1] mt-0.5 truncate">
                        {activeHeroCompany.name || activeHeroCompany.companyName}
                      </p>
                    </div>
                  </div>

                  <Link
                    to={`/companies/${activeHeroCompany.id || activeHeroCompany.companyId}`}
                    className="h-10 px-6 rounded-[4px] border border-white/40 hover:bg-white/10 text-[14px] font-medium text-white inline-flex items-center justify-center shrink-0 transition-colors"
                  >
                    Khám Phá Ngay
                  </Link>
                </div>
              </div>
            ) : null}

            {/* Các Công Ty Hàng Đầu — 4 thẻ trắng 289x240px, Logo 128x128px */}
            <div className="pt-3">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-[22px] leading-[26.4px] font-semibold text-white">
                  Các Công Ty Hàng Đầu
                </h2>
                <Link
                  to="/companies"
                  className="text-[14px] font-medium text-[#9FC5D1] hover:text-white inline-flex items-center gap-0.5"
                >
                  Xem tất cả
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>

              {loadingCompanies ? (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-[15px]">
                  {[...Array(4)].map((_, i) => (
                    <div key={i} className="h-[240px] rounded-[4px] bg-white/90 animate-pulse" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-[15px]">
                  {topFourCompanies.map((company) => {
                    const cid = company.id || company.companyId;
                    const cname = company.name || company.companyName || "Doanh nghiệp";
                    const jobsCount = Number(company.activeJobsCount) || 0;
                    return (
                      <Link
                        key={cid}
                        to={`/companies/${cid}`}
                        className="group bg-white rounded-[4px] border border-[#E5E9F0] p-4 min-h-[240px] flex flex-col items-center text-center justify-between shadow-sm hover:shadow-lg transition-all"
                      >
                        <div className="flex flex-col items-center w-full">
                          <CompanyLogo src={company.logo} name={cname} size="2xl" className="w-[120px] h-[120px] sm:w-[128px] sm:h-[128px] rounded-[4px] mb-3" />
                          <h3
                            className="text-[15px] leading-[22.5px] font-semibold text-[#152329] group-hover:text-[#D98218] uppercase line-clamp-2 min-h-[44px] flex items-center justify-center transition-colors"
                            title={cname}
                          >
                            {cname}
                          </h3>
                        </div>

                        <span className="mt-2 px-3 py-0.5 rounded-[4px] bg-[#E5F2F6] border border-[#B8D7E2] text-[#005F78] text-[11px] leading-[16.5px] font-bold uppercase tracking-wide">
                          {jobsCount > 0 ? `${jobsCount} VIỆC LÀM` : "ĐANG CẬP NHẬT"}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════════
            2. PHẦN NỀN TRẮNG: VIỆC LÀM TỐT NHẤT + NGÀNH NGHỀ TRỌNG ĐIỂM (1200px)
           ══════════════════════════════════════════════════════════════════ */}
        <section className="bg-white pt-[50px] pb-[50px]">
          <div className="max-w-[1384px] mx-auto px-4 sm:px-6 space-y-[50px]">
            {/* 2A. VIỆC LÀM TỐT NHẤT (Khung 1200px, header 66px #EFF6F8, thẻ 373x120px, logo 78x78px) */}
            <SectionCard
              title="Việc Làm Tốt Nhất"
              size="lg"
              className="border-[#C9E1E8]"
              bodyClassName="p-6"
              rightAction={
                <Link
                  to="/jobs"
                  className="text-[14px] font-medium text-[#005F78] hover:text-[#D98218] hover:underline inline-flex items-center gap-0.5"
                >
                  Xem tất cả
                  <ChevronRight className="w-4 h-4" />
                </Link>
              }
            >
                {loadingJobs ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[...Array(9)].map((_, i) => (
                      <div key={i} className="h-[120px] rounded-[4px] bg-slate-100 animate-pulse" />
                    ))}
                  </div>
                ) : jobsError ? (
                  <EmptyState
                    title="Không tải được danh sách việc làm"
                    description="Kết nối máy chủ bị gián đoạn. Bạn có thể thử tải lại."
                    actionLabel="Thử lại"
                    onAction={loadJobs}
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {bestDisplayed.map((job) => {
                      const jid = job.id || job.jobId;
                      const cname =
                        job.companyName || job.company?.companyName || job.company?.name || "Doanh nghiệp";
                      const clogo = job.logo || job.companyLogo || job.company?.logo;
                      const loc = job.province || job.location || "Việt Nam";
                      const urgent = isUrgentJob(job.deadline);
                      const fresh = !urgent && isRecentJob(job.publishedAt || job.createdAt);

                      return (
                        <Link
                          key={jid}
                          to={`/jobs/${jid}`}
                          className="group min-h-[120px] flex items-start gap-3 py-4 px-3 rounded-[4px] border border-[#EAEEF3] hover:border-[#005F78] hover:bg-[#F8FAFC] transition-all bg-white"
                        >
                          <CompanyLogo src={clogo} name={cname} size="lg" className="w-[78px] h-[78px] rounded-[4px] shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start gap-1.5">
                              <h3
                                className="text-[17px] leading-[21px] font-medium text-[#152329] group-hover:text-[#005F78] truncate flex-1"
                                title={job.title}
                              >
                                {job.title}
                              </h3>
                              {urgent && (
                                <span className="px-1.5 py-0.5 rounded-[4px] bg-[#D98218] text-white text-[11px] leading-none font-semibold shrink-0 mt-0.5">
                                  Gấp
                                </span>
                              )}
                              {fresh && (
                                <span className="px-1.5 py-0.5 rounded-[4px] bg-[#E5F2F6] text-[#005F78] text-[11px] leading-none font-medium shrink-0 mt-0.5">
                                  Mới
                                </span>
                              )}
                            </div>
                            <p className="text-[14px] leading-[18px] text-[#465860] truncate mt-1.5">
                              {cname}
                            </p>
                            <p className="text-[14px] leading-[18px] font-medium text-[#D98218] mt-1.5 tabular-nums truncate">
                              {job.salary || "Thỏa thuận"}
                            </p>
                            <p className="text-[14px] leading-[18px] text-[#6A7C85] truncate mt-1">
                              {loc}
                            </p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}

                {bestTotalPages > 1 && (
                  <div className="mt-6 flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setBestPage((p) => Math.max(0, p - 1))}
                      disabled={bestPage === 0}
                      aria-label="Trang trước"
                      className="text-slate-400 hover:text-[#005F78] disabled:opacity-30 cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <div className="flex items-center gap-2">
                      {Array.from({ length: bestTotalPages }).map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setBestPage(idx)}
                          aria-label={`Trang ${idx + 1}`}
                          className={`h-2 rounded-full transition-all cursor-pointer ${
                            idx === bestPage
                              ? "w-6 bg-[#D98218]"
                              : "w-2 bg-slate-300 hover:bg-slate-400"
                          }`}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setBestPage((p) => Math.min(bestTotalPages - 1, p + 1))}
                      disabled={bestPage >= bestTotalPages - 1}
                      aria-label="Trang sau"
                      className="text-slate-400 hover:text-[#005F78] disabled:opacity-30 cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                )}
            </SectionCard>

            {/* 2B. NGÀNH NGHỀ TRỌNG ĐIỂM (5 cột, thẻ 218x225px, icon 90x90px, nền xám-lam #F2F7F9) */}
            {occupationCards.length > 0 && (
              <div>
                <h2 className="text-[22px] leading-[26.4px] font-semibold text-[#152329] mb-5">
                  Ngành Nghề Trọng Điểm
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                  {occupationCards.map(({ id, cleanName, count, Icon }) => (
                    <Link
                      key={id}
                      to={`/jobs?keyword=${encodeURIComponent(cleanName)}`}
                      className="group min-h-[225px] bg-[#F2F7F9] hover:bg-[#E3EFF3] rounded-[4px] p-5 flex flex-col items-center justify-center text-center transition-colors"
                    >
                      <div className="w-[90px] h-[90px] rounded-[4px] bg-white shadow-2xs text-[#005F78] group-hover:text-[#D98218] flex items-center justify-center mb-4 transition-colors">
                        <Icon className="w-11 h-11" />
                      </div>
                      <h3 className="text-[16px] leading-[24px] font-semibold text-[#152329] group-hover:text-[#005F78] uppercase line-clamp-2 min-h-[48px] flex items-center justify-center">
                        {cleanName}
                      </h3>
                      <span className="text-[14px] leading-[21px] text-[#6A7C85] mt-1.5">
                        {count > 0 ? `${count} việc làm` : "Xem việc làm"}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════════
            3. KHỐI NỀN TỐI OBSIDIAN #07151B: VIỆC LÀM LƯƠNG CAO (Thẻ 387x310px, Heading 48px)
           ══════════════════════════════════════════════════════════════════ */}
        {!loadingJobs && highSalaryJobs.length > 0 && (
          <section className="bg-[#07151B] text-white py-16 relative overflow-hidden">
            <div
              className="pointer-events-none absolute -right-48 -top-24 w-[640px] h-[640px] rounded-full opacity-25"
              style={{
                background:
                  "radial-gradient(circle, rgba(217,130,24,0.28) 0%, rgba(0,109,135,0.35) 48%, transparent 74%)",
              }}
            />

            <div className="max-w-[1384px] mx-auto px-4 sm:px-6 relative z-10">
              <h2 className="text-[32px] sm:text-[42px] lg:text-[48px] leading-[1.28] font-semibold text-white mb-12">
                Việc làm lương cao phù hợp với bạn
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {highSalaryJobs.map((job) => {
                  const jid = job.id || job.jobId;
                  const cname =
                    job.companyName || job.company?.companyName || job.company?.name || "Doanh nghiệp";
                  const clogo = job.logo || job.companyLogo || job.company?.logo;
                  const loc = job.province || job.location || "Việt Nam";
                  return (
                    <Link
                      key={jid}
                      to={`/jobs/${jid}`}
                      className="group min-h-[300px] bg-white/[0.06] border border-[#1D3B47] hover:border-[#D98218] rounded-[4px] p-6 flex flex-col justify-between gap-6 transition-all"
                    >
                      <div className="space-y-5">
                        <div className="flex items-center gap-4">
                          <CompanyLogo
                            src={clogo}
                            name={cname}
                            size="lg"
                            className="w-[72px] h-[72px] rounded-[4px] p-1.5 bg-white shrink-0"
                          />
                          <p className="text-[18px] leading-[24px] font-semibold text-white line-clamp-2">
                            {cname}
                          </p>
                        </div>

                        <div>
                          <h3 className="text-[20px] leading-[26px] font-semibold text-white group-hover:text-[#F5B869] line-clamp-2 transition-colors">
                            {job.title}
                          </h3>
                          <p className="text-[16px] leading-[20px] text-slate-300 mt-2.5">
                            {loc}
                          </p>
                        </div>
                      </div>

                      <div className="pt-4 border-t border-white/10 flex items-center justify-between text-[16px]">
                        <span className="font-semibold text-white tabular-nums">
                          {job.salary || "Thỏa thuận"}
                        </span>
                        <span className="text-[14px] text-slate-400 group-hover:text-white transition-colors">
                          Xem chi tiết →
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>

              <div className="mt-10 text-center">
                <Link
                  to="/jobs"
                  className="inline-flex items-center justify-center h-11 px-10 rounded-[4px] border border-white/30 hover:bg-white/10 text-[15px] font-medium text-white transition-colors"
                >
                  Xem tất cả
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* ══════════════════════════════════════════════════════════════════
            4. PHẦN DƯỚI NỀN TRẮNG (1200px): SPOTLIGHT + VIỆC MỚI + CV BANNER + 2 Ô TIỆN ÍCH
           ══════════════════════════════════════════════════════════════════ */}
        <section className="bg-white pt-[50px] pb-16">
          <div className="max-w-[1384px] mx-auto px-4 sm:px-6 space-y-[50px]">
            {/* 4A. NHÀ TUYỂN DỤNG NỔI BẬT */}
            {activeSpotlight && (
              <div>
                <h2 className="text-[22px] leading-[26.4px] font-semibold text-[#152329] mb-5">
                  Nhà Tuyển Dụng Nổi Bật
                </h2>

                <div>
                  <div
                    className="h-[240px] sm:h-[312px] w-full rounded-[4px] relative overflow-hidden flex items-start justify-between p-8 sm:p-12 text-white"
                    style={{
                      backgroundImage: "linear-gradient(270deg, #006D87 0%, #002F3D 82%)",
                    }}
                  >
                    {(activeSpotlight.coverImage ||
                      activeSpotlight.environmentImages?.[0] ||
                      activeSpotlight.cultureGallery?.[0]) && (
                      <img
                        src={
                          activeSpotlight.coverImage ||
                          activeSpotlight.environmentImages?.[0] ||
                          activeSpotlight.cultureGallery?.[0]
                        }
                        alt={`${activeSpotlight.name || activeSpotlight.companyName} banner`}
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-r from-[#00222C]/75 via-[#00222C]/35 to-transparent" />
                    <div className="relative z-10 max-w-lg space-y-2">
                      <p className="text-[13px] uppercase tracking-wider text-slate-200 font-semibold">
                        Doanh nghiệp công nghệ nổi bật
                      </p>
                      <p className="text-[26px] sm:text-[34px] font-bold tracking-tight leading-tight drop-shadow-xs">
                        {activeSpotlight.name || activeSpotlight.companyName}
                      </p>
                    </div>
                  </div>

                  <div className="max-w-[1010px] mx-auto -mt-[80px] sm:-mt-[105px] bg-[#EEF2F6] p-4 sm:p-5 rounded-[4px] relative z-10">
                    <div className="bg-white rounded-[4px] p-6 min-h-[176px] flex flex-col sm:flex-row items-start sm:items-center gap-6">
                      <CompanyLogo src={activeSpotlight.logo} name={activeSpotlight.name || activeSpotlight.companyName} size="xl" className="w-[104px] h-[104px] rounded-[4px] shrink-0" />
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-3">
                          <h3 className="text-[20px] font-bold text-[#152329]">
                            {activeSpotlight.name || activeSpotlight.companyName}
                          </h3>
                          <span className="text-[14px] font-semibold text-[#D98218]">
                            {activeSpotlight.activeJobsCount || 0} việc làm đang tuyển
                          </span>
                        </div>
                        <p className="text-[14px] leading-[22px] text-[#465860] line-clamp-3">
                          {activeSpotlight.description ||
                            `${activeSpotlight.name || activeSpotlight.companyName} hoạt động trong lĩnh vực ${activeSpotlight.industry || "Công nghệ thông tin"} tại ${activeSpotlight.location || "Việt Nam"}.`}
                        </p>
                        <Link
                          to={`/companies/${activeSpotlight.id || activeSpotlight.companyId}`}
                          className="inline-flex items-center gap-1 text-[14px] font-semibold text-[#005F78] hover:text-[#D98218] hover:underline pt-1"
                        >
                          Xem trang doanh nghiệp
                          <ChevronRight className="w-4 h-4" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>

                {spotlightCompanies.length > 1 && (
                  <div className="mt-5 flex items-center justify-center gap-2">
                    {spotlightCompanies.map((c, idx) => (
                      <button
                        key={c.id || idx}
                        type="button"
                        onClick={() => setSpotlightIdx(idx)}
                        aria-label={`Doanh nghiệp nổi bật ${idx + 1}`}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          idx === spotlightIdx
                            ? "w-6 bg-[#D98218]"
                            : "w-2 bg-slate-300 hover:bg-slate-400"
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 4B. VIỆC LÀM MỚI NHẤT (Khung xám-lam nhẹ #EBF3F6 viền #BDD8E1) */}
            {!loadingJobs && latestDisplayed.length > 0 && (
              <div className="bg-[#EBF3F6] border border-[#BDD8E1] rounded-[4px] p-6">
                <div className="flex items-center justify-between mb-5">
                  <h2 className="text-[22px] leading-[26.4px] font-semibold text-[#152329]">
                    Việc Làm Mới Nhất Dành Cho Bạn
                  </h2>
                  <Link
                    to="/jobs"
                    className="text-[14px] font-medium text-[#005F78] hover:text-[#D98218] hover:underline inline-flex items-center gap-0.5"
                  >
                    Xem tất cả
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {latestDisplayed.map((job) => {
                    const jid = job.id || job.jobId;
                    const cname =
                      job.companyName || job.company?.companyName || job.company?.name || "Doanh nghiệp";
                    const clogo = job.logo || job.companyLogo || job.company?.logo;
                    const loc = job.province || job.location || "Việt Nam";
                    return (
                      <Link
                        key={jid}
                        to={`/jobs/${jid}`}
                        className="group min-h-[120px] bg-white rounded-[4px] py-4 px-3 border border-[#E5E9F0] hover:border-[#005F78] hover:shadow-xs flex items-start gap-3 transition-all"
                      >
                        <CompanyLogo src={clogo} name={cname} size="lg" className="w-[78px] h-[78px] rounded-[4px] shrink-0" />
                        <div className="min-w-0 flex-1">
                          <h3 className="text-[17px] leading-[21px] font-medium text-[#152329] group-hover:text-[#005F78] truncate">
                            {job.title}
                          </h3>
                          <p className="text-[14px] leading-[18px] text-[#465860] truncate mt-1.5">
                            {cname}
                          </p>
                          <p className="text-[14px] leading-[18px] font-medium text-[#D98218] mt-1.5 tabular-nums truncate">
                            {job.salary || "Thỏa thuận"}
                          </p>
                          <p className="text-[14px] leading-[18px] text-[#6A7C85] truncate mt-1">
                            {loc}
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>

                {latestTotalPages > 1 && (
                  <div className="mt-6 flex items-center justify-center gap-2">
                    {Array.from({ length: latestTotalPages }).map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setLatestPage(idx)}
                        aria-label={`Trang việc mới ${idx + 1}`}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          idx === latestPage
                            ? "w-6 bg-[#D98218]"
                            : "w-2 bg-slate-400/50 hover:bg-slate-400"
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </main>

      {selectedJob && (
        <ApplyJobModal
          job={selectedJob}
          company={selectedJob.company}
          isOpen={Boolean(selectedJob)}
          onClose={() => setSelectedJob(null)}
          onApplySuccess={(jobTitle) => {
            toast.success(
              "Đã nộp đơn",
              `Bạn có thể theo dõi tiến độ vị trí "${jobTitle}" tại Đơn của tôi.`,
            );
          }}
        />
      )}

      <AppFooter />
    </div>
  );
};

export default HomePage;
