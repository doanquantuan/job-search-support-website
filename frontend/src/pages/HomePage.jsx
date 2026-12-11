import React, { useEffect, useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Code2,
  Cloud,
  Database,
  ShieldCheck,
  Bug,
  Layers,
  Palette,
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

const QUICK_FILTER_CHIPS = [
  { label: "React", to: "/jobs?keyword=React" },
  { label: "Java", to: "/jobs?keyword=Java" },
  { label: "Node.js", to: "/jobs?keyword=Node.js" },
  { label: "DevOps", to: "/jobs?keyword=DevOps" },
  { label: "QA / Tester", to: "/jobs?keyword=Tester" },
  { label: "Remote", to: "/jobs?keyword=Remote" },
];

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

const CompactPagination = ({ page, totalPages, onPageChange, label }) => {
  if (totalPages <= 1) return null;
  return (
    <div className="mt-6 flex items-center justify-center gap-2">
      <button
        type="button"
        onClick={() => onPageChange(Math.max(0, page - 1))}
        disabled={page === 0}
        aria-label={`${label} trang trước`}
        className="w-9 h-9 rounded-[4px] border border-[#D5E2E7] bg-white text-[#465860] hover:border-[#005F78] hover:text-[#005F78] disabled:opacity-40 inline-flex items-center justify-center transition-colors cursor-pointer"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>
      <span className="px-3 text-[13px] text-[#4F616A] tabular-nums">
        Trang <strong className="font-semibold text-[#152329]">{page + 1}</strong> / {totalPages}
      </span>
      <button
        type="button"
        onClick={() => onPageChange(Math.min(totalPages - 1, page + 1))}
        disabled={page >= totalPages - 1}
        aria-label={`${label} trang sau`}
        className="w-9 h-9 rounded-[4px] border border-[#D5E2E7] bg-white text-[#465860] hover:border-[#005F78] hover:text-[#005F78] disabled:opacity-40 inline-flex items-center justify-center transition-colors cursor-pointer"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
};

export const HomePage = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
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
  const [isSpotlightPaused, setIsSpotlightPaused] = useState(false);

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

  const sortedCompanies = useMemo(() => {
    return [...companies].sort(
      (a, b) => (Number(b.activeJobsCount) || 0) - (Number(a.activeJobsCount) || 0),
    );
  }, [companies]);

  const topFourCompanies = sortedCompanies.slice(0, 4);
  const spotlightCompanies = sortedCompanies.slice(0, 5);
  const safeSpotlightIdx =
    spotlightCompanies.length > 0
      ? Math.min(spotlightIdx, spotlightCompanies.length - 1)
      : 0;
  const activeSpotlight = spotlightCompanies[safeSpotlightIdx] || null;

  useEffect(() => {
    if (spotlightCompanies.length <= 1 || isSpotlightPaused) return undefined;
    const timer = setInterval(() => {
      setSpotlightIdx((prev) =>
        prev >= spotlightCompanies.length - 1 ? 0 : prev + 1,
      );
    }, 4500);
    return () => clearInterval(timer);
  }, [spotlightCompanies.length, isSpotlightPaused]);

  const bestTotalPages = Math.max(1, Math.ceil(jobs.length / BEST_PER_PAGE));
  const bestDisplayed = useMemo(() => {
    const safePage = Math.min(bestPage, bestTotalPages - 1);
    const start = safePage * BEST_PER_PAGE;
    return jobs.slice(start, start + BEST_PER_PAGE);
  }, [jobs, bestPage, bestTotalPages]);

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
    const safePage = Math.min(latestPage, latestTotalPages - 1);
    const start = safePage * LATEST_PER_PAGE;
    return latestSorted.slice(start, start + LATEST_PER_PAGE);
  }, [latestSorted, latestPage, latestTotalPages]);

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

  const renderJobCard = (job) => {
    const jid = job.id || job.jobId;
    const cname =
      job.companyName || job.company?.companyName || job.company?.name || "Nhà tuyển dụng ẩn danh";
    const clogo = job.logo || job.companyLogo || job.company?.logo;
    const loc = job.province || job.location || "";
    const skills = Array.isArray(job.skills) ? job.skills.filter(Boolean).slice(0, 3) : [];
    const urgent = isUrgentJob(job.deadline);
    const fresh = !urgent && isRecentJob(job.publishedAt || job.createdAt);

    return (
      <Link
        key={jid}
        to={`/jobs/${jid}`}
        className="group min-h-[120px] flex items-start gap-3 p-4 rounded-[4px] border border-[#D5E2E7] hover:border-[#005F78] bg-white transition-colors"
      >
        <CompanyLogo
          src={clogo}
          name={cname}
          size="lg"
          className="w-16 h-16 rounded-[4px] shrink-0"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <h3
              className="text-[16px] leading-[22px] font-medium text-[#152329] group-hover:text-[#005F78] truncate flex-1 text-balance transition-colors"
              title={job.title}
            >
              {job.title}
            </h3>
            {urgent && (
              <span className="px-1.5 py-0.5 rounded-[4px] bg-[#D98218] text-[#152329] text-[11px] leading-none font-semibold shrink-0 mt-0.5">
                Gấp
              </span>
            )}
            {fresh && (
              <span className="px-1.5 py-0.5 rounded-[4px] bg-[#E5F2F6] text-[#005F78] text-[11px] leading-none font-medium shrink-0 mt-0.5">
                Mới
              </span>
            )}
          </div>
          <p className="text-[13px] leading-[18px] text-[#465860] truncate mt-1">{cname}</p>
          <p className="text-[14px] leading-[20px] font-medium text-[#9A5506] mt-1 tabular-nums truncate">
            {job.salary || "Thỏa thuận"}
          </p>
          <div className="flex flex-wrap items-center gap-1.5 mt-2">
            {loc && (
              <span className="text-[12px] leading-[16px] text-[#4F616A] truncate max-w-[140px]">
                {loc}
              </span>
            )}
            {skills.map((sk) => (
              <span
                key={sk}
                className="px-1.5 py-0.5 rounded-[4px] bg-[#F4F7F9] border border-[#D5E2E7] text-[#465860] text-[11px] leading-[14px]"
              >
                {sk}
              </span>
            ))}
          </div>
        </div>
      </Link>
    );
  };

  return (
    <div className="min-h-screen bg-[#F4F7F9] text-[#152329] flex flex-col font-sans">
      <AppHeader />

      <main className="flex-1">
        {/* 1. HERO: TÌM KIẾM VIỆC LÀM IT + CHIP LỌC NHANH + CÔNG TY ĐANG TUYỂN */}
        <section className="bg-[#003B4C] text-white py-8">
          <div className="max-w-[1384px] mx-auto px-4 sm:px-6 space-y-6">
            <div className="space-y-2 max-w-[720px]">
              <h1 className="text-[28px] sm:text-[32px] leading-[1.2] font-semibold tracking-tight text-white text-balance">
                Tìm việc làm công nghệ thông tin
              </h1>
              <p className="text-[14px] leading-[22px] text-[#DCECF1]">
                Lọc theo kỹ năng, mức lương minh bạch và theo dõi tiến trình đơn ứng tuyển trực tiếp.
              </p>
            </div>

            <div className="space-y-3">
              <PillSearchBar
                keyword={searchKeyword}
                onKeywordChange={setSearchKeyword}
                placeholder="Tìm vị trí, kỹ năng, công ty"
                location={selectedLocation}
                onLocationChange={setSelectedLocation}
                locationOptions={LOCATIONS}
                submitLabel="Tìm kiếm"
                onSubmit={handleSearchSubmit}
              />

              <div className="flex flex-wrap items-center gap-2 text-[12px]">
                <span className="text-[#DCECF1]">Tìm nhanh:</span>
                {QUICK_FILTER_CHIPS.map((chip) => (
                  <Link
                    key={chip.label}
                    to={chip.to}
                    className="px-2.5 py-1 rounded-[4px] bg-white/10 hover:bg-white/20 text-white font-medium transition-colors"
                  >
                    {chip.label}
                  </Link>
                ))}
              </div>
            </div>

            {/* Dải theo dõi đơn gần nhất cho ứng viên đã đăng nhập */}
            {user?.role === "JOB_SEEKER" && latestRealApplication && (
              <div className="bg-white text-[#152329] rounded-[4px] border border-[#D5E2E7] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="min-w-0 space-y-1">
                  <p className="text-[12px] text-[#4F616A]">Đơn ứng tuyển gần nhất</p>
                  <p className="text-[14px] font-semibold text-[#152329] truncate">
                    {latestRealApplication.jobPost?.title ||
                      latestRealApplication.job?.title ||
                      latestRealApplication.jobTitle ||
                      "Vị trí đã ứng tuyển"}
                    {latestRealApplication.resolvedCompanyName
                      ? ` · ${latestRealApplication.resolvedCompanyName}`
                      : ""}
                  </p>
                </div>
                <div className="flex items-center gap-4 flex-wrap">
                  <StatusTrack
                    status={
                      latestRealApplication.applicationStatus || latestRealApplication.status
                    }
                    variant="compact"
                  />
                  <Link
                    to="/my-applications"
                    className="text-[13px] font-semibold text-[#005F78] hover:text-[#9A5506] hover:underline shrink-0"
                  >
                    Xem đơn của tôi →
                  </Link>
                </div>
              </div>
            )}

            {/* Hàng công ty hàng đầu đang tuyển */}
            {(loadingCompanies || topFourCompanies.length > 0) && (
              <div className="pt-2">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-[18px] leading-[24px] font-semibold text-white text-balance">
                    Các công ty hàng đầu
                  </h2>
                  <Link
                    to="/companies"
                    className="text-[14px] font-medium text-[#DCECF1] hover:text-white inline-flex items-center gap-1 transition-colors"
                  >
                    <span>Xem tất cả</span>
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>

                {loadingCompanies ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[...Array(4)].map((_, i) => (
                      <div key={i} className="h-[88px] rounded-[4px] bg-white/15" />
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {topFourCompanies.map((company) => {
                      const cid = company.id || company.companyId;
                      const cname =
                        company.name || company.companyName || "Nhà tuyển dụng ẩn danh";
                      const jobsCount = Number(company.activeJobsCount) || 0;
                      return (
                        <Link
                          key={cid}
                          to={`/companies/${cid}`}
                          className="group bg-white rounded-[4px] border border-[#D5E2E7] hover:border-[#D98218] p-4 flex items-center gap-3.5 transition-colors"
                        >
                          <CompanyLogo
                            src={company.logo}
                            name={cname}
                            size="md"
                            className="w-14 h-14 rounded-[4px] shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <h3
                              className="text-[14px] leading-[20px] font-semibold text-[#152329] group-hover:text-[#005F78] line-clamp-2 transition-colors text-balance"
                              title={cname}
                            >
                              {cname}
                            </h3>
                            <p className="text-[12px] leading-[16px] text-[#4F616A] mt-1 tabular-nums">
                              {jobsCount > 0 ? `${jobsCount} việc làm` : "Đang cập nhật"}
                            </p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* 2. NHÀ TUYỂN DỤNG NỔI BẬT (TRƯỢT TỰ ĐỘNG KẾ DƯỚI HERO) */}
        {activeSpotlight && (
          <section
            className="bg-[#F4F7F9] py-8 border-b border-[#D5E2E7]"
            onMouseEnter={() => setIsSpotlightPaused(true)}
            onMouseLeave={() => setIsSpotlightPaused(false)}
            onFocusCapture={() => setIsSpotlightPaused(true)}
            onBlurCapture={() => setIsSpotlightPaused(false)}
          >
            <div className="max-w-[1384px] mx-auto px-4 sm:px-6">
              <div className="flex items-center justify-between gap-4 mb-4">
                <h2 className="text-[20px] leading-[28px] font-semibold text-[#152329] text-balance">
                  Nhà tuyển dụng nổi bật
                </h2>
                {spotlightCompanies.length > 1 && (
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] font-medium text-[#4F616A] tabular-nums mr-1">
                      {safeSpotlightIdx + 1} / {spotlightCompanies.length}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSpotlightIdx((prev) =>
                          prev <= 0 ? spotlightCompanies.length - 1 : prev - 1,
                        )
                      }
                      aria-label="Doanh nghiệp nổi bật trước"
                      className="w-8 h-8 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] hover:text-[#005F78] text-[#152329] inline-flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSpotlightIdx((prev) =>
                          prev >= spotlightCompanies.length - 1 ? 0 : prev + 1,
                        )
                      }
                      aria-label="Doanh nghiệp nổi bật tiếp theo"
                      className="w-8 h-8 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] hover:text-[#005F78] text-[#152329] inline-flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              <div className="border border-[#D5E2E7] rounded-[4px] overflow-hidden bg-white">
                <div
                  className="flex transition-transform duration-500 ease-out"
                  style={{ transform: `translateX(-${safeSpotlightIdx * 100}%)` }}
                >
                  {spotlightCompanies.map((company, idx) => {
                    const bannerImg =
                      company.coverImage ||
                      company.environmentImages?.[0] ||
                      company.cultureGallery?.[0];
                    const companyTitle = company.name || company.companyName;

                    return (
                      <div
                        key={company.id || company.companyId || idx}
                        className="w-full shrink-0 grid grid-cols-1 lg:grid-cols-12"
                      >
                        <div className="lg:col-span-5 bg-[#003B4C] min-h-[200px] relative flex items-end p-6 text-white">
                          {bannerImg && (
                            <img
                              src={bannerImg}
                              alt={`${companyTitle} banner`}
                              className="absolute inset-0 w-full h-full object-cover"
                            />
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
                          <div className="relative z-10 space-y-1">
                            {company.industry && (
                              <p className="text-[12px] text-[#DCECF1]">{company.industry}</p>
                            )}
                            <p className="text-[20px] font-semibold leading-[28px] text-white text-balance">
                              {companyTitle}
                            </p>
                          </div>
                        </div>

                        <div className="lg:col-span-7 p-6 flex flex-col justify-between gap-4">
                          <div className="flex items-start gap-4">
                            <CompanyLogo
                              src={company.logo}
                              name={companyTitle}
                              size="lg"
                              className="w-16 h-16 rounded-[4px] shrink-0"
                            />
                            <div className="min-w-0 flex-1 space-y-2">
                              <div className="flex flex-wrap items-center gap-3">
                                <h3 className="text-[18px] leading-[24px] font-semibold text-[#152329]">
                                  {companyTitle}
                                </h3>
                                <span className="text-[13px] font-semibold text-[#9A5506] tabular-nums">
                                  {company.activeJobsCount || 0} việc làm đang tuyển
                                </span>
                              </div>
                              {company.description && (
                                <p className="text-[14px] leading-[22px] text-[#465860] line-clamp-3">
                                  {company.description}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-between pt-3 border-t border-[#E5E9F0]">
                            <span className="text-[13px] text-[#4F616A]">
                              {company.location || company.province || ""}
                            </span>
                            <Link
                              to={`/companies/${company.id || company.companyId}`}
                              className="inline-flex items-center gap-1 text-[14px] font-semibold text-[#005F78] hover:text-[#9A5506] hover:underline transition-colors"
                            >
                              <span>Xem trang doanh nghiệp</span>
                              <ChevronRight className="w-4 h-4" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {spotlightCompanies.length > 1 && (
                <div className="mt-3 flex items-center gap-4">
                  <input
                    type="range"
                    min={0}
                    max={spotlightCompanies.length - 1}
                    step={1}
                    value={safeSpotlightIdx}
                    onChange={(e) => setSpotlightIdx(Number(e.target.value))}
                    aria-label="Thanh trượt nhà tuyển dụng nổi bật"
                    className="flex-1 h-1.5 bg-[#D5E2E7] rounded-[4px] appearance-none cursor-pointer accent-[#005F78]"
                  />
                  <div className="hidden sm:flex items-center gap-1.5 shrink-0">
                    {spotlightCompanies.map((c, idx) => (
                      <button
                        key={c.id || c.companyId || idx}
                        type="button"
                        onClick={() => setSpotlightIdx(idx)}
                        aria-label={`Doanh nghiệp nổi bật ${idx + 1}`}
                        className={`h-2 rounded-[4px] transition-colors cursor-pointer ${
                          idx === safeSpotlightIdx
                            ? "w-6 bg-[#005F78]"
                            : "w-2 bg-[#CBD8DE] hover:bg-[#4F616A]"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* 3. VIỆC LÀM TỐT NHẤT + NGÀNH NGHỀ TRỌNG ĐIỂM */}
        <section className="bg-white py-12 border-b border-[#D5E2E7]">
          <div className="max-w-[1384px] mx-auto px-4 sm:px-6 space-y-12">
            <SectionCard
              title="Việc làm tốt nhất"
              size="lg"
              bodyClassName="p-6"
              rightAction={
                <Link
                  to="/jobs"
                  className="text-[14px] font-medium text-[#005F78] hover:text-[#9A5506] hover:underline inline-flex items-center gap-0.5 transition-colors"
                >
                  <span>Xem tất cả</span>
                  <ChevronRight className="w-4 h-4" />
                </Link>
              }
            >
              {loadingJobs ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[...Array(9)].map((_, i) => (
                    <div
                      key={i}
                      className="h-[120px] rounded-[4px] bg-[#F4F7F9] border border-[#E5E9F0]"
                    />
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
                  {bestDisplayed.map(renderJobCard)}
                </div>
              )}

              <CompactPagination
                page={bestPage}
                totalPages={bestTotalPages}
                onPageChange={setBestPage}
                label="Việc làm tốt nhất"
              />
            </SectionCard>

            {occupationCards.length > 0 && (
              <div>
                <h2 className="text-[20px] leading-[28px] font-semibold text-[#152329] mb-4 text-balance">
                  Ngành nghề trọng điểm
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  {occupationCards.map(({ id, cleanName, count, Icon }) => (
                    <Link
                      key={id}
                      to={`/jobs?keyword=${encodeURIComponent(cleanName)}`}
                      className="group bg-[#F4F7F9] hover:bg-[#EFF6F8] border border-[#D5E2E7] hover:border-[#005F78] rounded-[4px] p-4 flex items-center gap-3 text-left transition-colors"
                    >
                      <Icon className="w-5 h-5 text-[#005F78] shrink-0" />
                      <div className="min-w-0 flex-1">
                        <h3 className="text-[14px] leading-[20px] font-semibold text-[#152329] group-hover:text-[#005F78] line-clamp-2 text-balance transition-colors">
                          {cleanName}
                        </h3>
                        <span className="block text-[12px] leading-[16px] text-[#4F616A] mt-0.5 tabular-nums">
                          {count > 0 ? `${count} việc làm` : "Xem việc làm"}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 3. VIỆC LÀM LƯƠNG CAO (trên nền trung tính #F4F7F9, bỏ sọc đen) */}
        {!loadingJobs && highSalaryJobs.length > 0 && (
          <section className="bg-[#F4F7F9] py-12 border-b border-[#D5E2E7]">
            <div className="max-w-[1384px] mx-auto px-4 sm:px-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-[20px] sm:text-[24px] leading-[32px] font-semibold text-[#152329] text-balance">
                  Việc làm lương cao
                </h2>
                <Link
                  to="/jobs"
                  className="text-[14px] font-medium text-[#005F78] hover:text-[#9A5506] hover:underline inline-flex items-center gap-0.5 transition-colors"
                >
                  <span>Xem tất cả</span>
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {highSalaryJobs.map(renderJobCard)}
              </div>
            </div>
          </section>
        )}

        {/* 5. VIỆC LÀM MỚI NHẤT */}
        {!loadingJobs && latestDisplayed.length > 0 && (
          <section className="bg-white py-12">
            <div className="max-w-[1384px] mx-auto px-4 sm:px-6">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-[20px] leading-[28px] font-semibold text-[#152329] text-balance">
                    Việc làm mới nhất
                  </h2>
                  <Link
                    to="/jobs"
                    className="text-[14px] font-medium text-[#005F78] hover:text-[#9A5506] hover:underline inline-flex items-center gap-0.5 transition-colors"
                  >
                    <span>Xem tất cả</span>
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {latestDisplayed.map(renderJobCard)}
                </div>

                <CompactPagination
                  page={latestPage}
                  totalPages={latestTotalPages}
                  onPageChange={setLatestPage}
                  label="Việc làm mới nhất"
                />
              </div>
            </div>
          </section>
        )}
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
