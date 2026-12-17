import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useAuthStore } from "@/store/useAuthStore";
import { getRecommendationCv, recommendationService } from "@/services/recommendationService";

const Recommendations = ({ userId }) => {
  const [jobs, setJobs] = useState([]);

  useEffect(() => {
    const controller = new AbortController();
    recommendationService.matchJobs({
      source: "homepage",
      cvId: getRecommendationCv(userId),
      signal: controller.signal,
    }).then((results) => {
      if (!controller.signal.aborted) setJobs(results);
    }).catch(() => {
      // Other homepage sections remain available if matching fails.
    });
    return () => controller.abort();
  }, [userId]);

  if (jobs.length === 0) return null;

  return (
    <section className="bg-[#07151B] text-white py-16 relative overflow-hidden" aria-labelledby="home-recommended-jobs">
      <div
        className="pointer-events-none absolute -right-48 -top-24 w-[640px] h-[640px] rounded-full opacity-25"
        style={{
          background:
            "radial-gradient(circle, rgba(217,130,24,0.28) 0%, rgba(0,109,135,0.35) 48%, transparent 74%)",
        }}
      />

      <div className="max-w-[1384px] mx-auto px-4 sm:px-6 relative z-10">
        <h2 id="home-recommended-jobs" className="text-[32px] sm:text-[42px] lg:text-[48px] leading-[1.28] font-semibold text-white mb-12">
          Việc làm phù hợp với bạn
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {jobs.map((job) => {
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
            to="/jobs/match?from=homepage"
            className="inline-flex items-center justify-center h-11 px-10 rounded-[4px] border border-white/30 hover:bg-white/10 text-[15px] font-medium text-white transition-colors"
          >
            Xem tất cả
          </Link>
        </div>
      </div>
    </section>
  );
};

export const HomeJobRecommendations = () => {
  const user = useAuthStore((state) => state.user);
  const userId = user?.userId || user?.id;
  return user?.role === "JOB_SEEKER" && userId
    ? <Recommendations key={userId} userId={userId} />
    : null;
};
