import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { RefreshCw, HeartOff } from "lucide-react";

import { useCompanyStore } from "../store/useCompanyStore";
import { JobSeekerAccountLayout } from "@/components/common/JobSeekerAccountLayout";
import { SectionCard } from "@/components/common/SectionCard";
import { Toast } from "../components/common/Toast";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { Button, EmptyState } from "@/components/ui";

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
    <>
      <Toast toast={toast} onClose={() => setToast(null)} />
      <JobSeekerAccountLayout>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[#152329]">Công ty đang theo dõi</h2>
            <p className="mt-1 text-[13px] text-[#4F616A]">{`${filteredCompanies.length} doanh nghiệp bạn quan tâm`}</p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Lọc theo tên công ty, lĩnh vực..."
              className="h-9 px-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[13px] text-[#152329] placeholder:text-[#6A7C85] focus:outline-none focus:border-[#005F78] w-44 sm:w-56"
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={loadData}
              disabled={followingLoading}
              className="h-9"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${followingLoading ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Làm mới</span>
            </Button>
          </div>
        </div>
        <SectionCard bodyClassName="p-0">
          {followingLoading ? (
            <div className="divide-y divide-[#E5E9F0]">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 px-5 bg-[#FAFBFD]" />
              ))}
            </div>
          ) : filteredCompanies.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="Chưa theo dõi công ty nào"
                description="Theo dõi các doanh nghiệp bạn quan tâm để nhận thông báo ngay khi có vị trí mới."
                actionLabel="Xem danh sách công ty"
                onAction={() => navigate("/companies")}
              />
            </div>
          ) : (
            <div className="divide-y divide-[#E5E9F0]">
              {filteredCompanies.map((company) => {
                const cid = company.companyId || company.id;
                const cname = company.companyName || company.name || "Công ty";
                const jobsCount = Number(company.activeJobsCount) || 0;
                return (
                  <div
                    key={cid}
                    onClick={() => navigate(`/companies/${cid}`)}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-6 py-5 hover:bg-[#F7FAFB] transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-4 min-w-0 flex-1">
                      <CompanyLogo src={company.logo} name={cname} size="lg" className="w-[72px] h-[72px] rounded-[4px] shrink-0" />
                      <div className="min-w-0 flex-1">
                        <h3 className="text-[16px] leading-[22px] font-semibold text-[#152329] group-hover:text-[#005F78] truncate">
                          {cname}
                        </h3>
                        <p className="text-[14px] text-[#465860] truncate mt-1">
                          {company.industry || "CNTT"} · {company.province || company.location || "Việt Nam"}
                        </p>
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-3 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span
                        className={`text-[12px] font-semibold tabular-nums ${
                          jobsCount > 0
                            ? "text-[#005F78]"
                            : "text-[#4F616A]"
                        }`}
                      >
                        {jobsCount > 0 ? `${jobsCount} việc làm` : "Đang cập nhật"}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleUnfollow(company)}
                        className="h-8 px-3 rounded-[4px] border border-[#D5E2E7] hover:border-red-300 text-[12px] font-medium text-[#465860] hover:text-[#C83E2B] hover:bg-red-50 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <HeartOff className="w-3.5 h-3.5" />
                        <span>Bỏ theo dõi</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>
      </JobSeekerAccountLayout>
    </>
  );
};

export default FollowingCompaniesPage;
