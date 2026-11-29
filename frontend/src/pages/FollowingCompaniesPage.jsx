import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { RefreshCw, HeartOff } from "lucide-react";

import { useCompanyStore } from "../store/useCompanyStore";
import { AppHeader } from "../components/common/AppHeader";
import { AppFooter } from "../components/common/AppFooter";
import { ProfileSidebar } from "../components/common/ProfileSidebar";
import { Toast } from "../components/common/Toast";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { Button, Panel, EmptyState } from "@/components/ui";

export const FollowingCompaniesPage = () => {
  const navigate = useNavigate();
  const {
    followingList,
    followingLoading,
    fetchFollowingCompaniesPage,
    toggleFollowCompany,
  } = useCompanyStore();

  const [keyword, setKeyword] = useState("");
  const [toast, setToast] = useState(null);

  const loadData = useCallback(() => {
    fetchFollowingCompaniesPage({ limit: 100 });
  }, [fetchFollowingCompaniesPage]);

  useEffect(() => {
    loadData();
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [loadData]);

  const handleUnfollow = async (company) => {
    const compId = company.companyId || company.id;
    const compName = company.companyName || company.name || "Công ty";
    await toggleFollowCompany(compId, compName);
    setToast({
      type: "info",
      message: `Đã hủy theo dõi ${compName}.`,
    });
  };

  const filteredCompanies = (followingList || []).filter((item) => {
    if (!keyword.trim()) return true;
    const term = keyword.toLowerCase();
    return (
      (item.companyName || item.name || "").toLowerCase().includes(term) ||
      (item.industry || "").toLowerCase().includes(term) ||
      (item.province || item.location || "").toLowerCase().includes(term)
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
                  Theo dõi doanh nghiệp
                </p>
                <div className="flex items-baseline gap-3 mt-1">
                  <h1 className="text-[22px] font-bold text-ink">
                    Công ty đang theo dõi
                  </h1>
                  <span className="font-mono text-[13px] text-ink-soft tabular-nums">
                    {filteredCompanies.length} công ty
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="Lọc theo tên công ty, lĩnh vực..."
                  className="h-9 px-3 rounded-[6px] border border-line bg-paper-raised text-[13px] text-ink placeholder:text-ink-faint focus:outline-none focus:border-ink w-56"
                />
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={loadData}
                  disabled={followingLoading}
                  className="h-9"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${followingLoading ? "animate-spin" : ""}`} />
                  <span>Làm mới</span>
                </Button>
              </div>
            </div>

            {followingLoading ? (
              <Panel className="divide-y divide-line overflow-hidden">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-16 px-4 animate-pulse" />
                ))}
              </Panel>
            ) : filteredCompanies.length === 0 ? (
              <EmptyState
                title="Chưa theo dõi công ty nào"
                description="Theo dõi các doanh nghiệp bạn quan tâm để nhận thông báo ngay khi có vị trí mới."
                actionLabel="Xem danh sách công ty"
                onAction={() => navigate("/companies")}
              />
            ) : (
              <Panel className="overflow-hidden divide-y divide-line">
                {filteredCompanies.map((company) => {
                  const cid = company.companyId || company.id;
                  const cname = company.companyName || company.name || "Công ty";
                  return (
                    <div
                      key={cid}
                      onClick={() => navigate(`/companies/${cid}`)}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-4 py-3.5 hover:bg-paper transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center gap-3.5 min-w-0 flex-1">
                        <div className="w-10 h-10 rounded-[6px] border border-line bg-paper overflow-hidden shrink-0">
                          <CompanyLogo
                            src={company.logo}
                            name={cname}
                            size="sm"
                            className="w-10 h-10 rounded-[6px] border-none"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-[15px] font-semibold text-ink group-hover:underline truncate">
                            {cname}
                          </h3>
                          <p className="text-[13px] text-ink-soft truncate mt-0.5">
                            {company.industry || "CNTT"} · {company.province || company.location || "Việt Nam"}
                          </p>
                        </div>
                      </div>

                      <div
                        className="flex items-center gap-3 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span className="font-mono text-[12px] text-ink-soft tabular-nums">
                          {company.activeJobsCount || 0} việc làm
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUnfollow(company)}
                          className="h-8 px-2.5 rounded-[6px] border border-line hover:border-status-rejected text-[12px] font-medium text-ink-soft hover:text-status-rejected inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <HeartOff className="w-3.5 h-3.5" />
                          <span>Bỏ theo dõi</span>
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

      <AppFooter />
    </div>
  );
};

export default FollowingCompaniesPage;
