import React, { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { RefreshCw, Trash2, MapPin } from "lucide-react";

import { useJobStore } from "../store/useJobStore";
import { jobApi } from "../features/job/services/jobApi";
import { companyApi } from "../features/company/services/companyApi";
import { JobSeekerAccountLayout } from "@/components/common/JobSeekerAccountLayout";
import { SectionCard } from "@/components/common/SectionCard";
import { Toast } from "../components/common/Toast";
import { JobDetailModal } from "../features/company/components/JobDetailModal";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { Button, Salary, EmptyState, JobRowSkeleton } from "@/components/ui";

export const SavedJobsPage = () => {
  const navigate = useNavigate();
  const { savedJobIds, toggleSaveJob } = useJobStore();

  const [savedJobs, setSavedJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState("");
  const [toast, setToast] = useState(null);
  const [selectedJobToApply, setSelectedJobToApply] = useState(null);

  const loadSavedJobs = useCallback(async () => {
    setLoading(true);
    try {
      const [res, companiesRes, jobsRes] = await Promise.all([
        jobApi.getSavedJobs({ limit: 50 }),
        companyApi.getCompanies({ limit: 100 }).catch(() => null),
        jobApi.getJobs({ limit: 100 }).catch(() => null),
      ]);

      const compList = Array.isArray(companiesRes)
        ? companiesRes
        : companiesRes?.companies || companiesRes?.data || [];
      const companyById = {};
      compList.forEach((c) => {
        const key = c.id || c.companyId;
        if (key) companyById[key] = c;
      });

      const allJobs = Array.isArray(jobsRes)
        ? jobsRes
        : jobsRes?.jobs || jobsRes?.data || [];
      const jobById = {};
      allJobs.forEach((j) => {
        const key = j.id || j.jobId;
        if (key) jobById[key] = j;
      });

      const enrichItem = (item) => {
        const job = item.jobPost || item;
        const jid = item.jobId || job.jobId || job.id;
        const matchedJob = jobById[jid] || {};
        const cid =
          job.companyId ||
          job.company?.companyId ||
          job.company?.id ||
          matchedJob.companyId ||
          matchedJob.company?.id;
        const matchedComp = cid ? companyById[cid] : null;
        const rawName = job.companyName || job.company?.companyName || job.company?.name;
        const isGeneric =
          !rawName ||
          rawName === "Doanh nghiệp tuyển dụng" ||
          rawName === "Công ty tuyển dụng" ||
          rawName === "Doanh nghiệp";
        const resolvedName =
          (!isGeneric && rawName) ||
          matchedComp?.name ||
          matchedComp?.companyName ||
          matchedJob.companyName ||
          matchedJob.company?.name ||
          "Doanh nghiệp";
        const resolvedLogo =
          job.logo ||
          job.companyLogo ||
          job.company?.logo ||
          matchedComp?.logo ||
          matchedJob.logo ||
          matchedJob.companyLogo ||
          matchedJob.company?.logo ||
          null;
        return {
          ...item,
          jobPost: {
            ...matchedJob,
            ...job,
            companyId: cid || job.companyId,
            companyName: resolvedName,
            logo: resolvedLogo,
            companyLogo: resolvedLogo,
            company: {
              ...(matchedComp || {}),
              ...(job.company || {}),
              id: cid || job.company?.id,
              name: resolvedName,
              logo: resolvedLogo,
            },
          },
        };
      };

      const items = res?.data || res?.items || (Array.isArray(res) ? res : []);

      if (items.length > 0) {
        setSavedJobs(items.map(enrichItem));
        const ids = items
          .map((i) => i.jobId || i.jobPost?.jobId || i.jobPost?.id || i.id)
          .filter(Boolean);
        useJobStore.setState({ savedJobIds: ids });
      } else if (savedJobIds.length > 0) {
        const fetched = await Promise.all(
          savedJobIds.slice(0, 20).map(async (id) => {
            try {
              const job = await jobApi.getJobById(id);
              return job
                ? enrichItem({
                    jobId: id,
                    jobPost: job,
                    savedAt: new Date().toISOString(),
                    isAvailable: true,
                  })
                : null;
            } catch {
              return null;
            }
          }),
        );
        setSavedJobs(fetched.filter(Boolean));
      } else {
        setSavedJobs([]);
      }
    } catch {
      setSavedJobs([]);
    } finally {
      setLoading(false);
    }
  }, [savedJobIds]);

  useEffect(() => {
    loadSavedJobs();
  }, []);

  const handleUnsave = async (jobId, jobTitle) => {
    await toggleSaveJob(jobId);
    setSavedJobs((prev) =>
      prev.filter((item) => (item.jobId || item.jobPost?.id) !== jobId),
    );
    setToast({
      type: "success",
      title: "Đã bỏ lưu",
      message: `Đã xóa "${jobTitle || "tin đã chọn"}" khỏi danh sách lưu.`,
    });
  };

  const filteredList = savedJobs.filter((item) => {
    const job = item.jobPost || item;
    if (!keyword.trim()) return true;
    const term = keyword.toLowerCase();
    return (
      (job.title || "").toLowerCase().includes(term) ||
      (job.companyName || job.company?.name || "").toLowerCase().includes(term)
    );
  });

  return (
    <>
      <Toast toast={toast} onClose={() => setToast(null)} />
      <JobSeekerAccountLayout>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[#152329]">Việc làm đã lưu</h2>
            <p className="mt-1 text-[13px] text-[#4F616A]">{`${filteredList.length} vị trí đã đánh dấu để xem lại và ứng tuyển nhanh`}</p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Lọc theo vị trí, công ty..."
              className="h-9 px-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[13px] text-[#152329] placeholder:text-[#6A7C85] focus:outline-none focus:border-[#005F78] w-44 sm:w-56"
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={loadSavedJobs}
              disabled={loading}
              className="h-9"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Làm mới</span>
            </Button>
          </div>
        </div>
        <SectionCard bodyClassName="p-0">
          {loading ? (
            <JobRowSkeleton count={4} />
          ) : filteredList.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="Chưa có việc làm nào được lưu"
                description="Bấm biểu tượng lưu trên tin tuyển dụng để xem lại và ứng tuyển sau."
                actionLabel="Tìm việc làm"
                onAction={() => navigate("/jobs")}
              />
            </div>
          ) : (
            <div className="divide-y divide-[#E5E9F0]">
              {filteredList.map((item) => {
                const job = item.jobPost || item;
                const jid = item.jobId || job.jobId || job.id;
                const cid = job.companyId || job.company?.companyId || job.company?.id;
                const cname = job.companyName || job.company?.name || "Doanh nghiệp";
                const clogo = job.logo || job.companyLogo || job.company?.logo;
                const loc = job.province || job.location || "Việt Nam";
                const deadlineRaw = job.rawDeadline || job.deadline;
                const isExpired =
                  item.isExpired ||
                  (deadlineRaw &&
                    deadlineRaw !== "Đang tuyển" &&
                    !isNaN(new Date(deadlineRaw).getTime()) &&
                    new Date(deadlineRaw) < new Date());

                return (
                    <div
                      key={jid}
                      onClick={() => navigate(`/jobs/${jid}`)}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-6 py-5 hover:bg-[#F7FAFB] transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center gap-4 min-w-0 flex-1">
                        <CompanyLogo
                          src={clogo}
                          name={cname}
                          size="lg"
                          className="w-[72px] h-[72px] rounded-[4px] shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-[16px] leading-[22px] font-semibold text-[#152329] group-hover:text-[#005F78] truncate">
                              {job.title}
                            </h3>
                            {isExpired && (
                              <span className="text-[12px] font-semibold text-[#C83E2B] bg-red-50 border border-red-200 px-2 py-0.5 rounded-[4px] shrink-0">
                                Đã hết hạn
                              </span>
                            )}
                          </div>
                          <div className="text-[14px] text-[#465860] flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1">
                          {cid ? (
                            <Link
                              to={`/companies/${cid}`}
                              onClick={(e) => e.stopPropagation()}
                              className="font-medium hover:text-[#005F78] hover:underline truncate max-w-[260px]"
                            >
                              {cname}
                            </Link>
                          ) : (
                            <span className="font-medium truncate max-w-[260px]">{cname}</span>
                          )}
                          <span className="text-[#4F616A]" aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-[#4F616A]">
                            <MapPin className="w-3.5 h-3.5" />
                            {loc}
                          </span>
                        </div>
                        <div className="mt-1.5 flex items-center gap-2.5">
                          <Salary value={job.salary} size="sm" />
                        </div>
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-2 shrink-0 self-end sm:self-center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Link
                        to={`/jobs/${jid}`}
                        className="h-9 px-3 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] hover:text-[#005F78] text-[13px] font-medium text-[#465860] inline-flex items-center transition-colors"
                      >
                        Chi tiết
                      </Link>
                      {!isExpired && (
                        <Button
                          variant="cta"
                          size="sm"
                          className="h-9 px-4"
                          onClick={() => setSelectedJobToApply(job)}
                        >
                          Ứng tuyển
                        </Button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleUnsave(jid, job.title)}
                        title="Bỏ lưu"
                        className="h-9 w-9 rounded-[4px] border border-[#D5E2E7] hover:border-red-300 text-[#4F616A] hover:text-[#C83E2B] hover:bg-red-50 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>
      </JobSeekerAccountLayout>

      {selectedJobToApply && (
        <JobDetailModal
          job={selectedJobToApply}
          company={selectedJobToApply.company}
          isOpen={Boolean(selectedJobToApply)}
          onClose={() => setSelectedJobToApply(null)}
          onApplySuccess={(title) => {
            setToast({
              type: "success",
              title: "Ứng tuyển thành công",
              message: `Đã gửi hồ sơ cho vị trí "${title}".`,
            });
          }}
        />
      )}
    </>
  );
};

export default SavedJobsPage;
