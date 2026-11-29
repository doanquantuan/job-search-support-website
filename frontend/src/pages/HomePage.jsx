import React, { useEffect, useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AppHeader } from "@/components/common/AppHeader";
import { AppFooter } from "@/components/common/AppFooter";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { ApplyJobModal } from "@/features/job/components/ApplyJobModal";
import {
  Button,
  EmptyState,
  JobCard,
  JobCardSkeleton,
  JobRow,
  JobRowSkeleton,
  Panel,
  Salary,
  SearchBar,
  StatusTrack,
  Tabs,
  Tag,
} from "@/components/ui";
import { jobApi } from "@/features/job/services/jobApi";
import { companyApi } from "@/features/company/services/companyApi";
import { applicationApi } from "@/features/job/services/applicationApi";
import { useJobStore } from "@/store/useJobStore";
import { useAuthStore } from "@/store/useAuthStore";
import { toast } from "@/store/useToastStore";
import {
  formatLocationCompact,
  formatShortTimestamp,
  getCompanyDisplayName,
  parseSalaryRangeMillions,
} from "@/lib/format";

const HOME_TABS = [
  { value: "latest", label: "Mới nhất" },
  { value: "high_salary", label: "Lương cao" },
  { value: "fresher", label: "Thực tập / Fresher" },
  { value: "remote", label: "Từ xa" },
];

const TECH_CHIPS = [
  "React",
  "Node.js",
  "Java",
  "Python",
  "TypeScript",
  "DevOps",
  "AI",
  "Mobile",
  "QA",
];

const ROLE_BUCKETS = [
  {
    key: "backend",
    label: "Backend",
    query: "Backend",
    patterns: ["backend", "back-end", "java", "golang", "node", "spring", ".net", "php", "python"],
  },
  {
    key: "frontend",
    label: "Frontend / Fullstack",
    query: "Frontend",
    patterns: ["frontend", "front-end", "react", "vue", "angular", "fullstack", "full-stack", "typescript"],
  },
  {
    key: "devops",
    label: "DevOps / Cloud",
    query: "DevOps",
    patterns: ["devops", "sre", "cloud", "aws", "kubernetes", "docker", "infra"],
  },
  {
    key: "ai",
    label: "AI / Machine Learning",
    query: "AI",
    patterns: ["ai", "machine learning", "deep learning", "nlp", "llm", "computer vision"],
  },
  {
    key: "data",
    label: "Data / Analytics",
    query: "Data",
    patterns: ["data", "etl", "spark", "warehouse", "analyst"],
  },
  {
    key: "mobile",
    label: "Mobile",
    query: "Mobile",
    patterns: ["mobile", "ios", "android", "flutter", "react native", "swift", "kotlin"],
  },
  {
    key: "qa",
    label: "QA / Bảo mật",
    query: "QA",
    patterns: ["qa", "qc", "tester", "automation", "security", "an toàn"],
  },
];

const BROWSE_TECH = [
  "React",
  "Node.js",
  "Java",
  "Python",
  "DevOps",
  "AI / ML",
  "Mobile",
  "QA / Tester",
];

const BROWSE_CITIES = [
  { label: "TP. Hồ Chí Minh", value: "Hồ Chí Minh", match: "hồ chí minh" },
  { label: "Hà Nội", value: "Hà Nội", match: "hà nội" },
  { label: "Đà Nẵng", value: "Đà Nẵng", match: "đà nẵng" },
  { label: "Cần Thơ", value: "Cần Thơ", match: "cần thơ" },
  { label: "Hải Phòng", value: "Hải Phòng", match: "hải phòng" },
  { label: "Từ xa (Remote)", keyword: "Remote", match: "remote" },
];

const BROWSE_LEVELS = [
  { label: "Thực tập / Fresher", keyword: "Fresher", match: ["intern", "fresher", "thực tập"] },
  { label: "Junior", keyword: "Junior", match: ["junior"] },
  { label: "Middle", keyword: "Middle", match: ["middle", "mid"] },
  { label: "Senior", keyword: "Senior", match: ["senior"] },
  { label: "Tech Lead / Manager", keyword: "Lead", match: ["lead", "manager", "architect"] },
];

export const HomePage = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const {
    keyword,
    setKeyword,
    location: storeLocation,
    setLocation: setStoreLocation,
    savedJobIds,
    toggleSaveJob,
    selectedJob,
    setSelectedJob,
  } = useJobStore();

  const [searchKeyword, setSearchKeyword] = useState(keyword || "");
  const [selectedLocation, setSelectedLocation] = useState(storeLocation || "");

  const [jobs, setJobs] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [myApplications, setMyApplications] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [jobsError, setJobsError] = useState(false);
  const [loadingCompanies, setLoadingCompanies] = useState(true);
  const [activeTab, setActiveTab] = useState("latest");

  const loadJobs = async () => {
    try {
      setLoadingJobs(true);
      setJobsError(false);
      const res = await jobApi.getJobs({ limit: 50 });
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
      .getCompanies({ limit: 16 })
      .then((res) => {
        if (!isMounted || !res) return;
        const list = Array.isArray(res) ? res : res.companies || res.data || [];
        setCompanies(list);
      })
      .catch((err) => console.error("Lỗi tải danh sách công ty:", err))
      .finally(() => {
        if (isMounted) setLoadingCompanies(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    if (user?.role === "JOB_SEEKER") {
      applicationApi
        .getMyApplications({ limit: 20 })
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

  const appliedStatusByJobId = useMemo(() => {
    const map = {};
    myApplications.forEach((app) => {
      if (app.status === "WITHDRAWN" || app.applicationStatus === "WITHDRAWN") return;
      const jid = app.jobId || app.job?.jobId || app.job?.id;
      if (jid && !map[jid]) {
        map[jid] = app.status || app.applicationStatus || "APPLIED";
      }
    });
    return map;
  }, [myApplications]);

  // Chuẩn hóa tối đa 3 đơn gần nhất có đủ tên công ty thật
  const recentApplications = useMemo(() => {
    return myApplications.slice(0, 3).map((app) => {
      const appJobId = app.jobId || app.job?.jobId || app.job?.id;
      let resolvedCompany =
        app.companyName || app.job?.companyName || app.company?.companyName || app.company?.name;
      if (!resolvedCompany && appJobId) {
        const matchedJob = jobs.find((j) => (j.id || j.jobId) === appJobId);
        if (matchedJob) {
          resolvedCompany = getCompanyDisplayName(matchedJob);
        }
      }
      if (!resolvedCompany && app.companyId) {
        const matchedCompany = companies.find(
          (c) => (c.id || c.companyId) === app.companyId,
        );
        if (matchedCompany) {
          resolvedCompany = getCompanyDisplayName(matchedCompany);
        }
      }
      return {
        ...app,
        resolvedCompanyName: getCompanyDisplayName(resolvedCompany),
        resolvedJobTitle: app.jobTitle || app.job?.title || "Vị trí đã ứng tuyển",
        resolvedUpdatedAt:
          app.updatedAt || app.appliedAt || app.createdAt || null,
      };
    });
  }, [myApplications, jobs, companies]);

  // Tính lương theo vị trí CHỈ KHI có ít nhất 3 tin khớp (Mục 7.1)
  const salaryByRole = useMemo(() => {
    if (!jobs.length) return [];
    const rows = [];
    ROLE_BUCKETS.forEach((bucket) => {
      const matched = jobs.filter((job) => {
        const hay = `${job.title || ""} ${(job.skills || []).join(" ")} ${
          job.specializationName || ""
        }`.toLowerCase();
        return bucket.patterns.some((p) => hay.includes(p));
      });
      if (matched.length < 3) return;
      const parsed = matched
        .map((j) => parseSalaryRangeMillions(j.salary ?? j))
        .filter(Boolean);
      if (parsed.length < 2) return;

      const sortedMins = parsed.map((p) => p.min).sort((a, b) => a - b);
      const sortedMaxs = parsed.map((p) => p.max).sort((a, b) => a - b);
      const medMin = sortedMins[Math.floor(sortedMins.length / 2)];
      const medMax = sortedMaxs[Math.floor(sortedMaxs.length / 2)];

      rows.push({
        key: bucket.key,
        label: bucket.label,
        query: bucket.query,
        count: matched.length,
        salaryObj: { min: medMin * 1_000_000, max: medMax * 1_000_000, currency: "VND" },
      });
    });
    return rows.sort((a, b) => b.count - a.count).slice(0, 5);
  }, [jobs]);

  const useSalaryPanel = salaryByRole.length >= 3;

  // Nếu không đủ dữ liệu để tính lương trung vị -> panel hero hiện 5 việc mới nhất (và loại trừ khỏi lưới dưới để KHÔNG lặp tin)
  const heroLatestJobs = useMemo(() => {
    if (useSalaryPanel) return [];
    return [...jobs]
      .sort(
        (a, b) =>
          new Date(b.publishedAt || b.createdAt || 0).getTime() -
          new Date(a.publishedAt || a.createdAt || 0).getTime(),
      )
      .slice(0, 5);
  }, [jobs, useSalaryPanel]);

  const heroJobIds = useMemo(
    () => new Set(heroLatestJobs.map((j) => j.id || j.jobId)),
    [heroLatestJobs],
  );

  // Chip công nghệ kèm số tin thật
  const techChipsWithCount = useMemo(() => {
    return TECH_CHIPS.map((tech) => {
      const q = tech.toLowerCase();
      const count = jobs.filter((job) => {
        const hay = `${job.title || ""} ${(job.skills || []).join(" ")}`.toLowerCase();
        return hay.includes(q);
      }).length;
      return { tech, count };
    });
  }, [jobs]);

  // Chỉ hiển thị công ty có ít nhất 1 việc đang mở ở hàng "Đang tuyển"
  const hiringCompanies = useMemo(() => {
    return companies
      .filter((c) => Number(c.activeJobsCount) > 0)
      .sort((a, b) => Number(b.activeJobsCount) - Number(a.activeJobsCount))
      .slice(0, 8);
  }, [companies]);

  // Danh sách việc làm cho phần Tab (loại bỏ mọi tin đã xuất hiện ở panel Hero)
  const tabJobs = useMemo(() => {
    const pool = jobs.filter((j) => !heroJobIds.has(j.id || j.jobId));
    if (activeTab === "high_salary") {
      return pool
        .filter((j) => {
          const r = parseSalaryRangeMillions(j.salary ?? j);
          return r ? r.max >= 25 : false;
        })
        .slice(0, 12);
    }
    if (activeTab === "fresher") {
      return pool
        .filter((j) => {
          const lv = String(j.jobLevel || j.level || "").toUpperCase();
          const title = String(j.title || "").toLowerCase();
          return (
            lv === "INTERN" ||
            lv === "FRESHER" ||
            title.includes("intern") ||
            title.includes("fresher") ||
            title.includes("thực tập")
          );
        })
        .slice(0, 12);
    }
    if (activeTab === "remote") {
      return pool
        .filter((j) => {
          const wm = String(j.workMode || j.workplaceType || "").toUpperCase();
          const loc = String(j.province || j.location || "").toLowerCase();
          return wm.includes("REMOTE") || loc.includes("remote") || loc.includes("từ xa");
        })
        .slice(0, 12);
    }
    return pool.slice(0, 12);
  }, [jobs, heroJobIds, activeTab]);

  // Đếm số lượng cho 3 cột "Duyệt theo"
  const browseTechCounts = useMemo(() => {
    return BROWSE_TECH.map((label) => {
      const q = label.split("/")[0].trim().toLowerCase();
      const count = jobs.filter((j) =>
        `${j.title || ""} ${(j.skills || []).join(" ")}`.toLowerCase().includes(q),
      ).length;
      return { label, query: label.split("/")[0].trim(), count };
    });
  }, [jobs]);

  const browseCityCounts = useMemo(() => {
    return BROWSE_CITIES.map((city) => {
      const count = jobs.filter((j) =>
        `${j.province || ""} ${j.location || ""} ${j.workMode || ""}`
          .toLowerCase()
          .includes(city.match),
      ).length;
      return { ...city, count };
    });
  }, [jobs]);

  const browseLevelCounts = useMemo(() => {
    return BROWSE_LEVELS.map((lv) => {
      const count = jobs.filter((j) => {
        const hay = `${j.jobLevel || ""} ${j.level || ""} ${j.title || ""}`.toLowerCase();
        return lv.match.some((m) => hay.includes(m));
      }).length;
      return { ...lv, count };
    });
  }, [jobs]);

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

  return (
    <div className="min-h-screen bg-mist text-ink flex flex-col font-sans">
      <AppHeader />

      <main className="flex-1">
        {/* ── 1. HERO (2 cột lệch 7/5, nền mist) ── */}
        <section className="max-w-page mx-auto px-4 md:px-6 xl:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Trái (7 cột) */}
            <div className="lg:col-span-7 space-y-6">
              <h1 className="text-[36px] sm:text-[44px] lg:text-[48px] leading-[1.12] font-bold tracking-tight text-ink">
                Việc làm IT ở Việt Nam. Nộp xong là theo dõi được.
              </h1>

              <SearchBar
                keyword={searchKeyword}
                onKeywordChange={setSearchKeyword}
                location={selectedLocation}
                onLocationChange={setSelectedLocation}
                onSubmit={handleSearchSubmit}
                submitLabel="Tìm việc"
                submitVariant="accent"
              />

              {/* Hàng chip công nghệ phổ biến cuộn ngang có mờ dần mép phải */}
              <div className="relative">
                <div className="flex items-center gap-2 overflow-x-auto pb-1 pr-10 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                  {techChipsWithCount.map(({ tech, count }) => (
                    <Tag
                      key={tech}
                      onClick={() => navigate(`/jobs?keyword=${encodeURIComponent(tech)}`)}
                      className="whitespace-nowrap shrink-0"
                    >
                      <span>{tech}</span>
                      {count > 0 && (
                        <span className="text-ink-faint tabular-nums">· {count}</span>
                      )}
                    </Tag>
                  ))}
                </div>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute right-0 top-0 bottom-1 w-10"
                  style={{
                    background: "linear-gradient(to left, #F4F6F5 20%, transparent)",
                  }}
                />
              </div>
            </div>

            {/* Phải (5 cột): Lương theo vị trí (nếu đủ dữ liệu >=3 tin/vị trí) HOẶC 5 việc mới nhất (không trùng lưới dưới) */}
            <div className="lg:col-span-5">
              <Panel className="overflow-hidden">
                {useSalaryPanel ? (
                  <>
                    <div className="px-5 py-3.5 border-b border-line flex items-baseline justify-between gap-2">
                      <h2 className="text-[15px] font-semibold text-ink">
                        Lương theo vị trí
                      </h2>
                      <span className="text-[12px] text-ink-faint">
                        Dựa trên {jobs.length} tin đang đăng
                      </span>
                    </div>
                    <div className="divide-y divide-line">
                      {salaryByRole.map((row) => (
                        <Link
                          key={row.key}
                          to={`/jobs?keyword=${encodeURIComponent(row.query)}`}
                          className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-mist transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="text-[14px] font-semibold text-ink truncate">
                              {row.label}
                            </p>
                            <p className="text-[12px] text-ink-faint tabular-nums">
                              {row.count} tin
                            </p>
                          </div>
                          <Salary value={row.salaryObj} size="sm" className="shrink-0" />
                        </Link>
                      ))}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="px-5 py-3.5 border-b border-line flex items-baseline justify-between gap-2">
                      <h2 className="text-[15px] font-semibold text-ink">
                        Việc mới nhất
                      </h2>
                      <Link
                        to="/jobs"
                        className="text-[13px] font-medium text-petrol-700 hover:underline"
                      >
                        Xem tất cả
                      </Link>
                    </div>
                    {loadingJobs ? (
                      <JobRowSkeleton count={5} />
                    ) : heroLatestJobs.length === 0 ? (
                      <div className="p-5 text-[14px] text-ink-soft">
                        Chưa có tin tuyển dụng nào đang mở.
                      </div>
                    ) : (
                      <div>
                        {heroLatestJobs.map((job) => {
                          const jid = job.id || job.jobId;
                          return (
                            <JobRow
                              key={jid}
                              job={job}
                              compact
                              isSaved={savedJobIds.includes(jid)}
                              applicationStatus={appliedStatusByJobId[jid] || null}
                              onToggleSave={toggleSaveJob}
                            />
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
              </Panel>
            </div>
          </div>
        </section>

        {/* ── 2. "ĐANG TUYỂN": Hàng logo công ty có số việc thật (nền surface, viền trên/dưới) ── */}
        {(loadingCompanies || hiringCompanies.length > 0) && (
          <section className="bg-surface border-y border-line">
            <div className="max-w-page mx-auto px-4 md:px-6 xl:px-8 py-8">
              <div className="flex items-baseline justify-between gap-4 mb-5">
                <h2 className="text-[20px] leading-[1.3] font-semibold text-ink">
                  Đang tuyển
                </h2>
                <Link
                  to="/companies"
                  className="text-[13px] font-medium text-petrol-700 hover:underline"
                >
                  Xem tất cả công ty
                </Link>
              </div>

              {loadingCompanies ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-28 rounded-surface border border-line bg-mist animate-pulse"
                    />
                  ))}
                </div>
              ) : (
                <div className="flex lg:grid lg:grid-cols-6 gap-4 overflow-x-auto pb-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                  {hiringCompanies.slice(0, 6).map((company) => {
                    const cid = company.id || company.companyId;
                    const cname = getCompanyDisplayName(company);
                    return (
                      <Link
                        key={cid}
                        to={`/companies/${cid}`}
                        className="group min-w-[160px] lg:min-w-0 bg-surface border border-line hover:border-petrol-600 rounded-surface p-4 flex flex-col items-start gap-2.5 transition-colors duration-150"
                      >
                        <CompanyLogo src={company.logo} name={cname} size={56} />
                        <div className="min-w-0 w-full">
                          <p
                            className="text-[14px] font-semibold text-ink group-hover:text-petrol-700 truncate"
                            title={cname}
                          >
                            {cname}
                          </p>
                          <p className="text-[13px] text-petrol-700 font-medium mt-0.5 tabular-nums">
                            {company.activeJobsCount} việc mới
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}

        {/* ── 3. ĐƠN ỨNG TUYỂN CỦA BẠN (chỉ hiện khi đã đăng nhập & có đơn) ── */}
        {recentApplications.length > 0 && (
          <section className="max-w-page mx-auto px-4 md:px-6 xl:px-8 pt-10 lg:pt-14">
            <Panel className="overflow-hidden">
              <div className="px-5 py-3.5 border-b border-line flex items-baseline justify-between gap-4">
                <h2 className="text-[17px] font-semibold text-ink">
                  Đơn ứng tuyển của bạn
                </h2>
                <Link
                  to="/my-applications"
                  className="text-[13px] font-medium text-petrol-700 hover:underline"
                >
                  Xem tất cả đơn
                </Link>
              </div>
              <div className="divide-y divide-line">
                {recentApplications.map((app) => (
                  <Link
                    key={app.id || app.applicationId}
                    to="/my-applications"
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-mist transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold text-ink truncate">
                        {app.resolvedJobTitle}
                      </p>
                      <p className="text-[13px] text-ink-soft truncate mt-0.5">
                        {app.resolvedCompanyName}
                      </p>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <StatusTrack
                        status={app.status || app.applicationStatus}
                        variant="compact"
                      />
                      {app.resolvedUpdatedAt && (
                        <span className="font-mono text-[12px] text-ink-faint tabular-nums">
                          {formatShortTimestamp(app.resolvedUpdatedAt)}
                        </span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </Panel>
          </section>
        )}

        {/* ── 4. DANH SÁCH VIỆC LÀM VỚI TABS (lưới 3 cột, không lặp tin với Hero) ── */}
        <section className="max-w-page mx-auto px-4 md:px-6 xl:px-8 py-12 lg:py-16 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <h2 className="text-[22px] leading-[1.3] font-semibold text-ink">
              Việc làm IT
            </h2>
            <Link to={activeTab === "latest" ? "/jobs" : `/jobs?tab=${activeTab}`}>
              <Button variant="secondary" size="sm">
                Xem tất cả
              </Button>
            </Link>
          </div>

          <Tabs
            value={activeTab}
            onChange={setActiveTab}
            items={HOME_TABS}
          />

          {loadingJobs ? (
            <JobCardSkeleton count={6} />
          ) : jobsError ? (
            <EmptyState
              title="Không tải được danh sách việc làm. Thử lại"
              description="Kết nối máy chủ bị gián đoạn. Kiểm tra mạng và tải lại."
              actionLabel="Thử lại"
              onAction={loadJobs}
            />
          ) : tabJobs.length === 0 ? (
            <EmptyState
              title="Chưa có việc nào khớp bộ lọc này."
              description="Thử chuyển sang mục Mới nhất hoặc tìm theo từ khóa khác."
              actionLabel="Xem việc mới nhất"
              onAction={() => setActiveTab("latest")}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {tabJobs.map((job) => {
                const jid = job.id || job.jobId;
                return (
                  <JobCard
                    key={jid}
                    job={job}
                    isSaved={savedJobIds.includes(jid)}
                    applicationStatus={appliedStatusByJobId[jid] || null}
                    onToggleSave={toggleSaveJob}
                  />
                );
              })}
            </div>
          )}
        </section>

        {/* ── 5. DUYỆT THEO (3 cột gọn kèm số lượng) ── */}
        <section className="bg-surface border-y border-line">
          <div className="max-w-page mx-auto px-4 md:px-6 xl:px-8 py-12 lg:py-14">
            <h2 className="text-[20px] leading-[1.3] font-semibold text-ink mb-6">
              Duyệt theo
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
              <div>
                <h3 className="text-[14px] font-semibold text-ink mb-3">Công nghệ</h3>
                <ul className="space-y-2">
                  {browseTechCounts.map((item) => (
                    <li key={item.label}>
                      <Link
                        to={`/jobs?keyword=${encodeURIComponent(item.query)}`}
                        className="flex items-center justify-between text-[14px] text-ink-soft hover:text-petrol-700 py-0.5 transition-colors"
                      >
                        <span>{item.label}</span>
                        <span className="text-[13px] text-ink-faint tabular-nums">
                          {item.count}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-[14px] font-semibold text-ink mb-3">Thành phố</h3>
                <ul className="space-y-2">
                  {browseCityCounts.map((city) => (
                    <li key={city.label}>
                      <Link
                        to={
                          city.value
                            ? `/jobs?location=${encodeURIComponent(city.value)}`
                            : `/jobs?keyword=${encodeURIComponent(city.keyword)}`
                        }
                        className="flex items-center justify-between text-[14px] text-ink-soft hover:text-petrol-700 py-0.5 transition-colors"
                      >
                        <span>{city.label}</span>
                        <span className="text-[13px] text-ink-faint tabular-nums">
                          {city.count}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-[14px] font-semibold text-ink mb-3">Cấp bậc</h3>
                <ul className="space-y-2">
                  {browseLevelCounts.map((lv) => (
                    <li key={lv.label}>
                      <Link
                        to={`/jobs?keyword=${encodeURIComponent(lv.keyword)}`}
                        className="flex items-center justify-between text-[14px] text-ink-soft hover:text-petrol-700 py-0.5 transition-colors"
                      >
                        <span>{lv.label}</span>
                        <span className="text-[13px] text-ink-faint tabular-nums">
                          {lv.count}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* ── 6. CÔNG TY NỔI BẬT (6 công ty dạng hàng ngang 2 cột, căn trái, không avatar to) ── */}
        {hiringCompanies.length > 0 && (
          <section className="max-w-page mx-auto px-4 md:px-6 xl:px-8 py-12 lg:py-16">
            <div className="flex items-baseline justify-between gap-4 mb-6">
              <h2 className="text-[20px] leading-[1.3] font-semibold text-ink">
                Công ty nổi bật
              </h2>
              <Link
                to="/companies"
                className="text-[13px] font-medium text-petrol-700 hover:underline"
              >
                Xem tất cả
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {hiringCompanies.slice(0, 6).map((company) => {
                const cid = company.id || company.companyId;
                const cname = getCompanyDisplayName(company);
                const city = formatLocationCompact(company.location || company.province);
                return (
                  <Link
                    key={cid}
                    to={`/companies/${cid}`}
                    className="group bg-surface border border-line hover:border-petrol-600 rounded-surface p-4 flex items-center justify-between gap-4 transition-colors duration-150"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <CompanyLogo src={company.logo} name={cname} size={48} />
                      <div className="min-w-0">
                        <h3
                          className="text-[15px] font-semibold text-ink group-hover:text-petrol-700 truncate"
                          title={cname}
                        >
                          {cname}
                        </h3>
                        <p className="text-[13px] text-ink-soft truncate mt-0.5">
                          {company.industry || "Công nghệ thông tin"} · {city}
                        </p>
                      </div>
                    </div>
                    <span className="text-[13px] font-semibold text-petrol-700 shrink-0 tabular-nums">
                      {company.activeJobsCount} việc đang mở
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* ── 7. DẢI CTA NHÀ TUYỂN DỤNG (nền petrol-800, cao <= 160px) ── */}
        <section className="bg-petrol-800 text-white">
          <div className="max-w-page mx-auto px-4 md:px-6 xl:px-8 py-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <h2 className="text-[20px] sm:text-[22px] font-semibold text-white">
                Tuyển kỹ sư cho đội ngũ của bạn
              </h2>
              <p className="text-[14px] text-white/80 max-w-prose">
                Đăng tin tuyển dụng, nhận hồ sơ tập trung và cập nhật trạng thái phỏng vấn cho ứng viên tại một nơi.
              </p>
            </div>
            <Button
              variant="accent"
              size="lg"
              onClick={handleGoRecruiter}
              className="shrink-0"
            >
              Đăng tin tuyển dụng
            </Button>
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
              `Đã nộp đơn vị trí "${jobTitle}". Theo dõi tiến độ tại Đơn của tôi.`,
            );
          }}
        />
      )}

      <AppFooter />
    </div>
  );
};

export default HomePage;
