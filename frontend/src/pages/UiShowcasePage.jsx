import React, { useState } from "react";
import {
  Button,
  SearchBar,
  Tag,
  Salary,
  JobBadge,
  JobCard,
  JobRow,
  StatusTrack,
  ResponseSignal,
  Tabs,
  Pagination,
  Panel,
  EmptyState,
  JobCardSkeleton,
  JobRowSkeleton,
} from "@/components/ui";
import { CompanyLogo } from "@/components/common/CompanyLogo";

const SAMPLE_JOB = {
  id: "demo-1",
  title: "Senior Backend Engineer (Node.js / Distributed Systems)",
  companyName: "VNG Corporation",
  salary: "30 - 45 triệu",
  province: "TP. Hồ Chí Minh, Hà Nội",
  skills: ["Node.js", "TypeScript", "PostgreSQL", "Kafka", "Redis"],
  publishedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
};

const ALL_STATUSES = ["APPLIED", "VIEWED", "REVIEWING", "INTERVIEW", "HIRED", "REJECTED"];

export const UiShowcasePage = () => {
  const [kw, setKw] = useState("");
  const [loc, setLoc] = useState("");
  const [tab, setTab] = useState("latest");
  const [page, setPage] = useState(1);

  return (
    <div className="min-h-screen bg-mist text-ink py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-page mx-auto space-y-10">
        <header className="space-y-2">
          <h1 className="text-[30px] font-bold">Jobloria UI Kit — Petrol &amp; Saffron</h1>
          <p className="text-[15px] text-ink-soft">
            Kiểm tra tiếng Việt có dấu: Việt Nam — Kỹ sư phần mềm, Thành phố Hồ Chí Minh, Đà Nẵng, Hà Nội.
          </p>
        </header>

        <Panel className="p-6 space-y-4">
          <h2 className="text-[20px] font-semibold">Buttons</h2>
          <div className="flex flex-wrap gap-3">
            <Button variant="primary">Đăng ký</Button>
            <Button variant="accent">Ứng tuyển</Button>
            <Button variant="secondary">Lưu tin</Button>
            <Button variant="ghost">Hủy</Button>
            <Button variant="danger">Rút đơn</Button>
            <Button variant="primary" loading>Đang gửi</Button>
            <Button variant="primary" disabled>Vô hiệu</Button>
          </div>
        </Panel>

        <Panel className="p-6 space-y-4">
          <h2 className="text-[20px] font-semibold">SearchBar, Tags, Salary, Badges &amp; Logos</h2>
          <SearchBar
            keyword={kw}
            onKeywordChange={setKw}
            location={loc}
            onLocationChange={setLoc}
            onSubmit={() => {}}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Tag>React</Tag>
            <Tag active>TypeScript</Tag>
            <Tag onRemove={() => {}}>TP. Hồ Chí Minh</Tag>
            <JobBadge badge={{ type: "hot", label: "Hot" }} />
            <JobBadge badge={{ type: "urgent", label: "Gấp" }} />
            <JobBadge badge={{ type: "new", label: "Mới" }} />
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <Salary value="25 - 40 triệu" size="lg" />
            <Salary value="$1500 - $2500" />
            <Salary value="Thỏa thuận" />
            <ResponseSignal replyDays={2} viewRate={78} />
          </div>
          <div className="flex items-center gap-4">
            <CompanyLogo name="FPT Software" size={40} />
            <CompanyLogo name="VNG Corporation" size={48} />
            <CompanyLogo name="MoMo" size={64} />
            <CompanyLogo name="VinAI Research" size={64} />
          </div>
        </Panel>

        <Panel className="p-6 space-y-5">
          <h2 className="text-[20px] font-semibold">StatusTrack (6 trạng thái, 2 biến thể)</h2>
          <div className="flex flex-wrap gap-2">
            {ALL_STATUSES.map((st) => (
              <StatusTrack key={st} status={st} variant="compact" />
            ))}
          </div>
          <StatusTrack
            status="INTERVIEW"
            variant="full"
            history={[
              { status: "APPLIED", timestamp: "24/11 09:12" },
              { status: "VIEWED", timestamp: "24/11 14:05", note: "HR đã mở CV" },
              { status: "REVIEWING", timestamp: "25/11 10:30" },
              { status: "INTERVIEW", timestamp: "27/11 15:00", note: "Vòng kỹ thuật" },
            ]}
          />
        </Panel>

        <div className="space-y-4">
          <h2 className="text-[20px] font-semibold">Tabs, JobCard, JobRow &amp; Pagination</h2>
          <Tabs
            value={tab}
            onChange={setTab}
            items={[
              { value: "latest", label: "Mới nhất", count: 24 },
              { value: "high", label: "Lương cao", count: 12 },
              { value: "fresher", label: "Thực tập / Fresher", count: 6 },
              { value: "remote", label: "Từ xa", count: 5 },
            ]}
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <JobCard job={SAMPLE_JOB} onToggleSave={() => {}} />
            <JobCard job={SAMPLE_JOB} applicationStatus="INTERVIEW" />
          </div>
          <Panel className="overflow-hidden">
            <JobRow job={SAMPLE_JOB} selected onToggleSave={() => {}} />
            <JobRow job={SAMPLE_JOB} applicationStatus="VIEWED" />
          </Panel>
          <Pagination page={page} totalPages={5} totalItems={58} pageSize={12} onPageChange={setPage} />
        </div>

        <div className="space-y-4">
          <h2 className="text-[20px] font-semibold">EmptyState &amp; Skeletons</h2>
          <EmptyState
            title="Chưa có việc nào khớp bộ lọc này."
            description="Thử bỏ bớt bộ lọc hiện tại hoặc tìm bằng công nghệ khác."
            actionLabel="Xóa bộ lọc"
            onAction={() => {}}
          />
          <JobCardSkeleton count={3} />
          <Panel className="overflow-hidden">
            <JobRowSkeleton count={2} />
          </Panel>
        </div>
      </div>
    </div>
  );
};

export default UiShowcasePage;
