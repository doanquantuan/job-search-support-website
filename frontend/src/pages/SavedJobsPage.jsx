import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { RefreshCw, Trash2 } from "lucide-react";

import { useJobStore } from "../store/useJobStore";
import { jobApi } from "../features/job/services/jobApi";
import { AppHeader } from "../components/common/AppHeader";
import { AppFooter } from "../components/common/AppFooter";
import { ProfileSidebar } from "../components/common/ProfileSidebar";
import { Toast } from "../components/common/Toast";
import { JobDetailModal } from "../features/company/components/JobDetailModal";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { Button, Salary, Panel, EmptyState, JobRowSkeleton } from "@/components/ui";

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
      const res = await jobApi.getSavedJobs({ limit: 50 });
      const items = res?.data || res?.items || (Array.isArray(res) ? res : []);

      if (items.length > 0) {
        setSavedJobs(items);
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
                ? { jobId: id, jobPost: job, savedAt: new Date().toISOString(), isAvailable: true }
                : null;
            } catch {
              return null;
            }
          })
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
      prev.filter((item) => (item.jobId || item.jobPost?.id) !== jobId)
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
    <div className="min-h-screen bg-paper text-ink flex flex-col font-sans">
      <Toast toast={toast} onClose={() => setToast(null)} />
      <AppHeader />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        <div className="flex flex-col lg:flex-row items-start gap-6">
          <ProfileSidebar />

          <div className="flex-1 min-w-0 w-full space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-line">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-ink-faint">
                  Việc làm đã lưu
                </p>
                <div className="flex items-baseline gap-3 mt-1">
                  <h1 className="text-[22px] font-bold text-ink">
                    Danh sách lưu
                  </h1>
                  <span className="font-mono text-[13px] text-ink-soft tabular-nums">
                    {filteredList.length} tin
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="Lọc theo tên vị trí, công ty..."
                  className="h-9 px-3 rounded-[6px] border border-line bg-paper-raised text-[13px] text-ink placeholder:text-ink-faint focus:outline-none focus:border-ink w-56"
                />
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={loadSavedJobs}
                  disabled={loading}
                  className="h-9"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                  <span>Làm mới</span>
                </Button>
              </div>
            </div>

            {loading ? (
              <Panel className="overflow-hidden">
                <JobRowSkeleton count={4} />
              </Panel>
            ) : filteredList.length === 0 ? (
              <EmptyState
                title="Chưa có việc làm nào được lưu"
                description="Bấm biểu tượng lưu trên tin tuyển dụng để xem lại và ứng tuyển sau."
                actionLabel="Tìm việc làm"
                onAction={() => navigate("/jobs")}
              />
            ) : (
              <Panel className="overflow-hidden divide-y divide-line">
                {filteredList.map((item) => {
                  const job = item.jobPost || item;
                  const jid = item.jobId || job.jobId || job.id;
                  const cname = job.companyName || job.company?.name || "Doanh nghiệp";
                  const clogo = job.logo || job.companyLogo || job.company?.logo;
                  const loc = job.province || job.location || "Việt Nam";
                  const isExpired =
                    item.isExpired || (job.deadline && new Date(job.deadline) < new Date());

                  return (
                    <div
                      key={jid}
                      onClick={() => navigate(`/jobs/${jid}`)}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-4 py-3.5 hover:bg-paper transition-colors cursor-pointer group"
                    >
                      <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        <div className="w-10 h-10 rounded-[6px] border border-line bg-paper overflow-hidden shrink-0">
                          <CompanyLogo
                            src={clogo}
                            name={cname}
                            size="sm"
                            className="w-10 h-10 rounded-[6px] border-none"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-[15px] font-semibold text-ink group-hover:underline truncate">
                            {job.title}
                          </h3>
                          <p className="text-[13px] text-ink-soft truncate mt-0.5">
                            {cname} · {loc}
                          </p>
                          <div className="mt-1.5 flex items-center gap-2.5">
                            <Salary value={job.salary} size="sm" />
                            {isExpired && (
                              <span className="font-mono text-[11px] text-status-rejected">
                                Đã hết hạn
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div
                        className="flex items-center gap-2 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {!isExpired && (
                          <Button
                            variant="marker"
                            size="sm"
                            onClick={() => setSelectedJobToApply(job)}
                          >
                            Ứng tuyển
                          </Button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleUnsave(jid, job.title)}
                          title="Bỏ lưu"
                          className="h-8 w-8 rounded-[6px] border border-line hover:border-status-rejected text-ink-faint hover:text-status-rejected flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </Panel>
            )}
          </div>
        </div>
      </main>

      {selectedJobToApply && (
        <JobDetailModal
          job={selectedJobToApply}
          company={selectedJobToApply.company}
          isOpen={Boolean(selectedJobToApply)}
          onClose={() => setSelectedJobToApply(null)}
          onApplySuccess={(title) => {
            setToast({
              type: "success",
              title: "Đã nộp đơn",
              message: `Hồ sơ cho vị trí "${title}" đã được gửi.`,
            });
          }}
        />
      )}

      <AppFooter />
    </div>
  );
};

export default SavedJobsPage;
