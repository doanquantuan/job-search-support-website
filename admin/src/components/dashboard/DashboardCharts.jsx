import { Link } from "react-router-dom";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatNumber } from "@/lib/utils";

const TIME_RANGES = [
  { key: "7d", label: "7 ngày" },
  { key: "30d", label: "30 ngày" },
  { key: "quarter", label: "3 tháng" },
  { key: "year", label: "Năm nay" },
];

const FUNNEL_COLORS = {
  APPLIED: "#005A9C",
  VIEWED: "#2563EB",
  REVIEWING: "#7C3AED",
  INTERVIEW: "#D97706",
  HIRED: "#1E7B44",
};

const FUNNEL_SHORT_LABELS = {
  APPLIED: "Mới nộp",
  VIEWED: "Đã xem",
  REVIEWING: "Đánh giá",
  INTERVIEW: "Phỏng vấn",
  HIRED: "Trúng tuyển",
};

const TOOLTIP_STYLE = {
  backgroundColor: "hsl(var(--card))",
  borderColor: "hsl(var(--border))",
  borderRadius: "8px",
  fontSize: "14px",
  color: "hsl(var(--foreground))",
  boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
};

export function RecruitmentTrendChart({
  data,
  kpis,
  timeRange,
  onTimeRangeChange,
  loading,
}) {
  return (
    <Card className="shadow-sm border-border/80 lg:col-span-7 flex flex-col">
      <CardHeader className="px-6 py-4 border-b border-border/60 space-y-0">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <CardTitle className="text-base font-bold text-foreground">
            Đơn ứng tuyển theo thời gian
          </CardTitle>
          <div className="flex items-center gap-3">
            {TIME_RANGES.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => onTimeRangeChange(item.key)}
                className={`text-[13px] ${
                  timeRange === item.key
                    ? "text-primary font-semibold underline underline-offset-4"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6 flex-1 flex flex-col gap-5">
        <div className="flex flex-wrap items-baseline gap-x-8 gap-y-2 pb-3 border-b border-border/60">
          <div className="flex items-baseline gap-2">
            <span className="text-[13px] text-muted-foreground">Đơn ứng tuyển</span>
            <span className="text-lg font-bold tabular-nums text-[#005A9C] dark:text-blue-400">
              {loading ? "..." : formatNumber(kpis.applications || 0)}
            </span>
          </div>

          <div className="flex items-baseline gap-2">
            <span className="text-[13px] text-muted-foreground">Trúng tuyển</span>
            <span className="text-lg font-bold tabular-nums text-[#1E7B44] dark:text-emerald-400">
              {loading ? "..." : formatNumber(kpis.hired || 0)}
            </span>
          </div>
        </div>

        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border/60" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 13 }} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 13 }} allowDecimals={false} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Area
                type="monotone"
                dataKey="apps"
                name="Đơn ứng tuyển"
                stroke="#005A9C"
                strokeWidth={2.5}
                fill="#005A9C"
                fillOpacity={0.12}
                dot={{ r: 4, fill: "#005A9C", strokeWidth: 0 }}
                activeDot={{ r: 5 }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

export function UserRoleDistributionChart({ userBreakdown }) {
  const chartItems = [
    { name: "Người tìm việc", value: userBreakdown.jobSeekers, color: "#005A9C" },
    { name: "Nhà tuyển dụng", value: userBreakdown.recruiters, color: "#1B365D" },
    { name: "Quản trị viên", value: userBreakdown.admins, color: "#D97706" },
  ];
  const total = chartItems.reduce((sum, item) => sum + item.value, 0);
  const nonZeroItems = chartItems.filter((item) => item.value > 0);

  return (
    <Card className="shadow-sm border-border/80 flex flex-col">
      <CardHeader className="px-6 py-4 border-b border-border/60 flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base font-bold text-foreground">
          Cơ cấu người dùng
        </CardTitle>
        <Link to="/users" className="text-[13px] text-primary hover:underline font-semibold">
          Chi tiết
        </Link>
      </CardHeader>
      <CardContent className="p-6 flex-1 flex flex-col justify-between gap-4">
        <div className="relative h-[210px] w-full">
          {total > 0 ? (
            <>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={nonZeroItems}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={86}
                    paddingAngle={2}
                    strokeWidth={0}
                    isAnimationActive={false}
                  >
                    {nonZeroItems.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold tabular-nums leading-none text-foreground">
                  {formatNumber(total)}
                </span>
                <span className="text-[12px] text-muted-foreground mt-1">tài khoản</span>
              </div>
            </>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
              Chưa có dữ liệu người dùng
            </div>
          )}
        </div>

        <div className="space-y-2 pt-2 border-t border-border/60">
          {chartItems.map((item) => {
            const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
            return (
              <div key={item.name} className="flex items-center justify-between text-[13px]">
                <span className="inline-flex items-center gap-2 text-foreground/85 font-medium">
                  <span
                    className="h-2.5 w-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.name}
                </span>
                <span className="tabular-nums font-semibold text-foreground">
                  {formatNumber(item.value)}{" "}
                  <span className="text-muted-foreground font-normal">({pct}%)</span>
                </span>
              </div>
            );
          })}
          {userBreakdown.blocked > 0 && (
            <div className="flex items-center justify-between text-[13px] pt-1.5 border-t border-border/40">
              <span className="text-destructive font-medium">Tài khoản đang bị khóa</span>
              <span className="tabular-nums font-semibold text-destructive">
                {formatNumber(userBreakdown.blocked)}
              </span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function AtsFunnelChart({ funnel }) {
  const data = (funnel || []).map((item) => ({
    stage: item.stage,
    name: FUNNEL_SHORT_LABELS[item.stage] || item.label,
    count: item.count || 0,
    pct: item.pct || 0,
    fill: FUNNEL_COLORS[item.stage] || "#005A9C",
  }));

  const totalApps = data.reduce((sum, item) => sum + item.count, 0);

  return (
    <Card className="shadow-sm border-border/80 flex flex-col">
      <CardHeader className="px-6 py-4 border-b border-border/60 flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base font-bold text-foreground">
          Phễu ứng tuyển (ATS)
        </CardTitle>
        <Link to="/applications" className="text-[13px] text-primary hover:underline font-semibold">
          Chi tiết
        </Link>
      </CardHeader>
      <CardContent className="p-6 flex-1 flex flex-col justify-between gap-4">
        <div className="h-[210px] w-full">
          {totalApps > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 6, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} className="stroke-border/60" />
                <XAxis type="number" tickLine={false} axisLine={false} tick={{ fontSize: 13 }} allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey="name"
                  tickLine={false}
                  axisLine={false}
                  width={82}
                  tick={{ fontSize: 13 }}
                />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value, _name, props) => [`${formatNumber(value)} hồ sơ (${props.payload.pct}%)`, "Số lượng"]}
                />
                <Bar dataKey="count" radius={[0, 4, 4, 0]} maxBarSize={22} isAnimationActive={false}>
                  {data.map((entry) => (
                    <Cell key={entry.stage} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
              Chưa có hồ sơ ứng tuyển
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 pt-2 border-t border-border/60 text-[13px]">
          {data.map((item) => (
            <div key={item.stage} className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-muted-foreground truncate">
                <span
                  className="h-2 w-2 rounded-sm shrink-0"
                  style={{ backgroundColor: item.fill }}
                />
                {item.name}
              </span>
              <span className="tabular-nums font-semibold text-foreground">
                {formatNumber(item.count)}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function ModerationStatusChart({ moderation }) {
  const data = [
    {
      category: "Doanh nghiệp",
      active: moderation.companies.approved,
      pending: moderation.companies.pending,
      closed: moderation.companies.rejected,
    },
    {
      category: "Tin tuyển dụng",
      active: moderation.jobs.published,
      pending: moderation.jobs.draft,
      closed: moderation.jobs.closed,
    },
    {
      category: "Báo cáo",
      active: moderation.reports.resolved,
      pending: moderation.reports.pending,
      closed: moderation.reports.rejected,
    },
  ];

  return (
    <Card className="shadow-sm border-border/80 flex flex-col">
      <CardHeader className="px-6 py-4 border-b border-border/60 flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base font-bold text-foreground">
          Trạng thái kiểm duyệt
        </CardTitle>
        <Link to="/reports" className="text-[13px] text-primary hover:underline font-semibold">
          Báo cáo
        </Link>
      </CardHeader>
      <CardContent className="p-6 flex-1 flex flex-col justify-between gap-4">
        <div className="h-[210px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-border/60" />
              <XAxis dataKey="category" tickLine={false} axisLine={false} tick={{ fontSize: 13 }} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 13 }} allowDecimals={false} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar
                dataKey="active"
                name="Hoạt động / Đã xử lý"
                stackId="a"
                fill="#1E7B44"
                maxBarSize={42}
                isAnimationActive={false}
              />
              <Bar
                dataKey="pending"
                name="Chờ duyệt / Nháp"
                stackId="a"
                fill="#D97706"
                maxBarSize={42}
                isAnimationActive={false}
              />
              <Bar
                dataKey="closed"
                name="Từ chối / Đã đóng"
                stackId="a"
                fill="#DC2626"
                radius={[4, 4, 0, 0]}
                maxBarSize={42}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60 text-[13px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#1E7B44]" />
            Hoạt động / Đã xử lý
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#D97706]" />
            Chờ duyệt / Nháp
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#DC2626]" />
            Từ chối / Đóng
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

export function TopIndustriesChart({ jobPerformances }) {
  const industryMap = new Map();
  for (const job of jobPerformances || []) {
    const key = job.industry || "Khác";
    const entry = industryMap.get(key) || { industry: key, jobs: 0, apps: 0 };
    entry.jobs += 1;
    entry.apps += job.apps || 0;
    industryMap.set(key, entry);
  }

  const data = Array.from(industryMap.values())
    .sort((a, b) => b.apps - a.apps || b.jobs - a.jobs)
    .slice(0, 6);

  return (
    <Card className="shadow-sm border-border/80 lg:col-span-6 flex flex-col">
      <CardHeader className="px-6 py-4 border-b border-border/60 flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base font-bold text-foreground">
          Nhu cầu tuyển dụng theo ngành nghề
        </CardTitle>
        <Link to="/occupations" className="text-[13px] text-primary hover:underline font-semibold">
          Danh mục
        </Link>
      </CardHeader>
      <CardContent className="p-6 flex-1 flex flex-col justify-between gap-4">
        <div className="h-[250px] w-full">
          {data.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} className="stroke-border/60" />
                <XAxis type="number" tickLine={false} axisLine={false} tick={{ fontSize: 13 }} allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey="industry"
                  tickLine={false}
                  axisLine={false}
                  width={130}
                  tick={{ fontSize: 13 }}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar
                  dataKey="apps"
                  name="Lượt ứng tuyển"
                  fill="#005A9C"
                  radius={[0, 4, 4, 0]}
                  maxBarSize={16}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="jobs"
                  name="Số tin đăng"
                  fill="#1B365D"
                  radius={[0, 4, 4, 0]}
                  maxBarSize={16}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
              Chưa có dữ liệu ngành nghề
            </div>
          )}
        </div>

        <div className="flex items-center justify-center gap-6 pt-2 border-t border-border/60 text-[13px] text-muted-foreground">
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#005A9C]" />
            Lượt ứng tuyển
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#1B365D]" />
            Số tin đăng
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

export function TopJobsPerformanceCard({ jobPerformances }) {
  const topJobs = [...(jobPerformances || [])]
    .sort((a, b) => (b.apps || 0) - (a.apps || 0))
    .slice(0, 5);

  const renderStatusBadge = (status) => {
    if (status === "PUBLISHED") {
      return (
        <span className="inline-flex items-center gap-2 text-xs font-medium text-foreground whitespace-nowrap">
          <span className="h-2 w-2 rounded-full bg-[#1E7B44] dark:bg-emerald-400" />
          Đang bật
        </span>
      );
    }
    if (status === "DRAFT") {
      return (
        <span className="inline-flex items-center gap-2 text-xs font-medium text-foreground whitespace-nowrap">
          <span className="h-2 w-2 rounded-full bg-amber-500" />
          Bản nháp
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground whitespace-nowrap">
        <span className="h-2 w-2 rounded-full bg-slate-400" />
        Đã đóng
      </span>
    );
  };

  return (
    <Card className="shadow-sm border-border/80 lg:col-span-6 flex flex-col">
      <CardHeader className="px-6 py-4 border-b border-border/60 flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base font-bold text-foreground">
          Top tin tuyển dụng thu hút nhất
        </CardTitle>
        <Link to="/jobs" className="text-[13px] text-primary hover:underline font-semibold">
          Xem tất cả
        </Link>
      </CardHeader>
      <CardContent className="p-0 flex-1">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="px-6 text-[13px] font-semibold text-muted-foreground">
                Vị trí tuyển dụng
              </TableHead>
              <TableHead className="px-4 text-[13px] font-semibold text-muted-foreground">
                Trạng thái
              </TableHead>
              <TableHead className="px-6 text-[13px] font-semibold text-muted-foreground text-right">
                Đơn ứng tuyển
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {topJobs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="h-36 text-center text-xs text-muted-foreground">
                  Chưa có dữ liệu tin tuyển dụng
                </TableCell>
              </TableRow>
            ) : (
              topJobs.map((job) => (
                <TableRow key={job.id} className="hover:bg-muted/20">
                  <TableCell className="px-6 py-3">
                    <div className="font-medium text-xs text-foreground max-w-[260px] truncate">
                      {job.title}
                    </div>
                    <div className="text-[13px] text-muted-foreground truncate max-w-[260px]">
                      {job.industry}
                    </div>
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    {renderStatusBadge(job.status)}
                  </TableCell>
                  <TableCell className="px-6 py-3 text-right tabular-nums text-xs font-semibold text-foreground">
                    {formatNumber(job.apps || 0)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
