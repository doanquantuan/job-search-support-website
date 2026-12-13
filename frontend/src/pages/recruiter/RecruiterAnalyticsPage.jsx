import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Download,
  Printer,
  Clock,
  ArrowRight,
  Loader2,
  Info,
} from "lucide-react";
import applicationApi from "@/features/job/services/applicationApi";
import { FilterTabs } from "@/components/common/FilterTabs";
import { StatusBadge } from "@/components/common/StatusBadge";
import { SectionCard } from "@/components/common/SectionCard";
import { toast } from "@/store/useToastStore";

const TIME_RANGES = [
  { id: "7d", label: "7 ngày qua" },
  { id: "30d", label: "30 ngày qua" },
  { id: "quarter", label: "Quý này" },
  { id: "year", label: "Năm nay" },
];

const FUNNEL_COLORS = {
  APPLIED: "bg-[#005F78]",
  VIEWED: "bg-[#007694]",
  REVIEWING: "bg-[#465860]",
  INTERVIEW: "bg-[#9A5506]",
  HIRED: "bg-[#1E7B44]",
};

export const RecruiterAnalyticsPage = () => {
  const [timeRange, setTimeRange] = useState("7d");
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [analyticsData, setAnalyticsData] = useState(null);

  useEffect(() => {
    let isMounted = true;
    const fetchAnalytics = async () => {
      setLoading(true);
      try {
        const res = await applicationApi.getRecruiterAnalytics({ timeRange });
        if (isMounted && res) {
          setAnalyticsData(res);
        }
      } catch (err) {
        console.error("Lỗi khi tải dữ liệu thống kê tuyển dụng:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchAnalytics();
    return () => {
      isMounted = false;
    };
  }, [timeRange]);

  const currentKpis = analyticsData?.kpis || {
    views: 0,
    viewsGrowth: "+0%",
    applications: 0,
    applicationsGrowth: "+0%",
    conversionRate: "0.0%",
    conversionGrowth: "+0.0%",
    hired: 0,
    hiredGrowth: "+0",
  };

  const chartData = analyticsData?.chart || [];
  const maxAppsInChart = Math.max(...chartData.map((d) => d.apps), 1);

  const funnelData = analyticsData?.funnel || [
    { stage: "APPLIED", label: "1. Hồ sơ mới nộp", count: 0, pct: 0 },
    { stage: "VIEWED", label: "2. Đã xem hồ sơ", count: 0, pct: 0 },
    { stage: "REVIEWING", label: "3. Đang đánh giá chuyên môn", count: 0, pct: 0 },
    { stage: "INTERVIEW", label: "4. Mời phỏng vấn", count: 0, pct: 0 },
    { stage: "HIRED", label: "5. Trúng tuyển chính thức", count: 0, pct: 0 },
  ];

  const insightText =
    analyticsData?.insight ||
    "Chưa có đủ dữ liệu để đưa ra phân tích hiệu suất tuyển dụng.";
  const jobPerformances = analyticsData?.jobPerformances || [];

  const handleExportCSV = () => {
    setExporting(true);
    setTimeout(() => {
      const headers =
        "Mã tin,Tiêu đề,Ngành nghề,Lượt xem,Lượt nộp,Tỷ lệ chuyển đổi,Trạng thái,Đánh giá\n";
      const rows = jobPerformances
        .map(
          (j) =>
            `"${j.id}","${j.title}","${j.industry}",${j.views},${j.apps},"${j.convRate}%","${j.status}","${j.rating}"`
        )
        .join("\n");
      const blob = new Blob(["\uFEFF" + headers + rows], {
        type: "text/csv;charset=utf-8;",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute(
        "download",
        `BaoCao_TuyenDung_${timeRange}_${new Date().toISOString().slice(0, 10)}.csv`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setExporting(false);
      toast.success(
        "Xuất báo cáo thành công",
        "File CSV đã được tải xuống máy tính của bạn."
      );
    }, 400);
  };

  const handlePrint = () => {
    window.print();
  };

  const getRatingDot = (rating) => {
    if (rating === "Rất tốt") return "bg-[#1E7B44]";
    if (rating === "Đạt yêu cầu") return "bg-[#005F78]";
    return "bg-[#9A5506]";
  };

  return (
    <div className="space-y-5 pb-12">
      {/* Header Bar (trực tiếp trên nền trang, không bọc khung viền riêng) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] leading-[28px] font-semibold text-[#152329] tracking-tight">
            Báo cáo & Thống kê tuyển dụng
          </h1>
          <p className="text-[13px] text-[#4F616A] mt-1">
            Theo dõi chi tiết lượt xem tin đăng, lượng hồ sơ nộp và tỷ lệ chuyển đổi theo thời gian.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCSV}
            disabled={exporting || jobPerformances.length === 0}
            className="h-9 px-3.5 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] hover:text-[#005F78] disabled:opacity-50 text-[13px] font-semibold text-[#152329] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#005F78]" />
            <span>{exporting ? "Đang xuất..." : "Xuất file CSV"}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="h-9 px-3.5 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] hover:text-[#005F78] text-[13px] font-semibold text-[#465860] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>In báo cáo</span>
          </button>
        </div>
      </div>

      {/* Unified Overview Card: Bộ lọc thời gian + KPI + Xu hướng & Phễu chuyển đổi */}
      <div className="bg-white border border-[#D5E2E7] rounded-[4px] overflow-hidden">
        {/* Time Range Filter Toolbar */}
        <div className="px-5 py-3.5 border-b border-[#E5E9F0] flex items-center justify-between flex-wrap gap-3">
          <FilterTabs
            tabs={TIME_RANGES}
            activeTab={timeRange}
            onTabChange={setTimeRange}
          />

          <div className="text-[12px] text-[#4F616A] flex items-center gap-1.5 font-medium tabular-nums">
            {loading ? (
              <span className="inline-flex items-center gap-1.5 text-[#005F78]">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Đang cập nhật số liệu...</span>
              </span>
            ) : (
              <>
                <Clock className="w-3.5 h-3.5 text-[#4F616A]" />
                <span>
                  Cập nhật lúc:{" "}
                  {new Date().toLocaleTimeString("vi-VN", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}{" "}
                  hôm nay
                </span>
              </>
            )}
          </div>
        </div>

        {/* KPI Metric Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E9F0] border-b border-[#E5E9F0]">
          <div className="p-5">
            <p className="text-[13px] font-medium text-[#4F616A]">Tổng lượt xem tin</p>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="text-[28px] leading-[34px] font-semibold text-[#152329] tabular-nums">
                {currentKpis.views.toLocaleString("vi-VN")}
              </span>
              <span className="text-[12px] font-semibold text-[#1E7B44] tabular-nums">
                {currentKpis.viewsGrowth}
              </span>
            </div>
          </div>

          <div className="p-5">
            <p className="text-[13px] font-medium text-[#4F616A]">Hồ sơ nhận được</p>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="text-[28px] leading-[34px] font-semibold text-[#005F78] tabular-nums">
                {currentKpis.applications}
              </span>
              <span className="text-[12px] font-semibold text-[#1E7B44] tabular-nums">
                {currentKpis.applicationsGrowth}
              </span>
            </div>
          </div>

          <div className="p-5">
            <p className="text-[13px] font-medium text-[#4F616A]">Tỷ lệ chuyển đổi</p>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="text-[28px] leading-[34px] font-semibold text-[#9A5506] tabular-nums">
                {currentKpis.conversionRate}
              </span>
              <span className="text-[12px] text-[#4F616A] tabular-nums">
                {currentKpis.conversionGrowth}
              </span>
            </div>
          </div>

          <div className="p-5">
            <p className="text-[13px] font-medium text-[#4F616A]">Ứng viên trúng tuyển</p>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="text-[28px] leading-[34px] font-semibold text-[#1E7B44] tabular-nums">
                {currentKpis.hired}
              </span>
              <span className="text-[12px] text-[#4F616A] tabular-nums">
                {currentKpis.hiredGrowth}
              </span>
            </div>
          </div>
        </div>

        {/* Charts (gộp trong cùng khối, ngăn cách bằng đường chia dọc) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E5E9F0]">
          {/* Biểu đồ xu hướng */}
          <div className="lg:col-span-7 p-5 sm:p-6 flex flex-col justify-between">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h2 className="text-[16px] leading-[22px] font-semibold text-[#152329]">
                  Xu hướng nhận hồ sơ ứng tuyển
                </h2>
                <p className="text-[12px] text-[#4F616A] mt-0.5">
                  Phân bổ hồ sơ trong {TIME_RANGES.find((t) => t.id === timeRange)?.label.toLowerCase()}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#465860] shrink-0">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-[#005F78]" />
                <span>Số hồ sơ nộp</span>
              </span>
            </div>

            <div className="pt-4 pb-1">
              {chartData.length === 0 ? (
                <div className="h-48 flex items-center justify-center text-[13px] text-[#4F616A]">
                  Chưa có dữ liệu biểu đồ trong khoảng thời gian này.
                </div>
              ) : (
                <div className="h-48 flex items-end justify-between gap-3 px-2 border-b border-[#E5E9F0] pb-2">
                  {chartData.map((item, idx) => {
                    const heightPct = Math.round((item.apps / maxAppsInChart) * 100);
                    return (
                      <div
                        key={item.label}
                        className="flex-1 flex flex-col items-center gap-2 group relative"
                      >
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-12 px-2.5 py-1 rounded-[4px] bg-[#003B4C] text-white text-[12px] font-medium whitespace-nowrap z-20 pointer-events-none text-center tabular-nums">
                          <p className="font-semibold">{item.apps} hồ sơ</p>
                          <p className="text-[#DCECF1]">{item.views} lượt xem</p>
                        </div>

                        <div className="w-full flex items-end justify-center h-36">
                          <motion.div
                            initial={{ height: 0 }}
                            animate={{ height: `${Math.max(heightPct, item.apps > 0 ? 6 : 2)}%` }}
                            transition={{ duration: 0.45, delay: idx * 0.04 }}
                            className={`w-full max-w-[40px] rounded-t-[4px] transition-colors ${
                              item.apps > 0
                                ? "bg-[#005F78] group-hover:bg-[#BF6F0E]"
                                : "bg-[#E5E9F0]"
                            }`}
                          />
                        </div>
                        <div className="text-center">
                          <span className="block text-[12px] font-semibold text-[#152329]">
                            {item.label}
                          </span>
                          <span className="block text-[12px] text-[#4F616A] tabular-nums">
                            {item.apps} CV
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Phễu tỷ lệ chuyển đổi */}
          <div className="lg:col-span-5 p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div>
                <h2 className="text-[16px] leading-[22px] font-semibold text-[#152329]">
                  Phễu tuyển dụng & Tỷ lệ qua vòng
                </h2>
                <p className="text-[12px] text-[#4F616A] mt-0.5">
                  Tỷ lệ duy trì hồ sơ ứng viên qua từng bước
                </p>
              </div>

              <div className="space-y-3">
                {funnelData.map((step) => (
                  <div key={step.label} className="space-y-1">
                    <div className="flex justify-between items-center text-[13px]">
                      <span className="font-medium text-[#465860] truncate pr-2">{step.label}</span>
                      <span className="font-semibold text-[#152329] tabular-nums shrink-0">
                        {step.count}{" "}
                        <span className="text-[12px] font-normal text-[#4F616A]">({step.pct}%)</span>
                      </span>
                    </div>
                    <div className="h-2 w-full bg-[#EFF6F8] rounded-[4px] overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${step.pct}%` }}
                        transition={{ duration: 0.5 }}
                        className={`h-full rounded-[4px] ${
                          FUNNEL_COLORS[step.stage] || "bg-[#005F78]"
                        }`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-[4px] bg-[#EFF6F8] flex items-start gap-2.5 text-[13px] text-[#152329]">
              <Info className="w-4 h-4 text-[#005F78] shrink-0 mt-0.5" />
              <p className="leading-relaxed">{insightText}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Bảng hiệu quả theo từng tin (tách thành khối bảng chi tiết riêng) */}
      <SectionCard
        title="Hiệu quả theo từng tin tuyển dụng"
        subtitle="Chi tiết lượt xem, hồ sơ nhận được và tỷ lệ chuyển đổi theo từng vị trí"
        size="sm"
        rightAction={
          <Link
            to="/recruiter/jobs"
            className="text-[13px] font-semibold text-[#005F78] hover:text-[#9A5506] inline-flex items-center gap-1 transition-colors"
          >
            <span>Quản lý tin đăng</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        }
        bodyClassName="p-0"
      >
        <div className="overflow-x-auto">
          {jobPerformances.length === 0 ? (
            <div className="py-12 text-center text-[13px] text-[#4F616A]">
              Chưa có dữ liệu tin tuyển dụng nào được ghi nhận.
            </div>
          ) : (
            <table className="w-full min-w-[820px] text-left border-collapse">
              <thead>
                <tr className="bg-[#FAFBFD] text-[#4F616A] border-b border-[#E5E9F0] text-[12px] font-semibold">
                  <th className="py-3 px-5 font-semibold">Vị trí tuyển dụng</th>
                  <th className="py-3 px-4 font-semibold">Ngành nghề</th>
                  <th className="py-3 px-4 font-semibold text-center">Lượt xem</th>
                  <th className="py-3 px-4 font-semibold text-center">Hồ sơ nộp</th>
                  <th className="py-3 px-4 font-semibold text-center">Chuyển đổi</th>
                  <th className="py-3 px-4 font-semibold text-center">Trạng thái</th>
                  <th className="py-3 px-5 font-semibold text-center">Đánh giá</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E9F0] text-[13px]">
                {jobPerformances.map((job) => (
                  <tr key={job.id} className="hover:bg-[#FAFBFD] transition-colors">
                    <td className="py-3.5 px-5 font-semibold text-[#152329]">
                      <Link
                        to={`/recruiter/applications?jobId=${job.id}`}
                        className="hover:text-[#005F78] transition-colors"
                      >
                        {job.title}
                      </Link>
                    </td>
                    <td className="py-3.5 px-4 text-[#465860]">{job.industry}</td>
                    <td className="py-3.5 px-4 text-center font-medium text-[#152329] tabular-nums">
                      {job.views.toLocaleString("vi-VN")}
                    </td>
                    <td className="py-3.5 px-4 text-center font-semibold text-[#005F78] tabular-nums">
                      {job.apps} hồ sơ
                    </td>
                    <td className="py-3.5 px-4 text-center font-medium text-[#152329] tabular-nums">
                      {job.convRate}%
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <StatusBadge
                        status={job.status}
                        size="sm"
                        className="border-0 bg-transparent px-0 py-0"
                      />
                    </td>
                    <td className="py-3.5 px-5 text-center whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#152329]">
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${getRatingDot(job.rating)}`} />
                        <span>{job.rating}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </SectionCard>
    </div>
  );
};

export default RecruiterAnalyticsPage;
