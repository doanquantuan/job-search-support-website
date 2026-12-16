import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FileText, LoaderCircle, Search, SlidersHorizontal, UploadCloud } from "lucide-react";
import { AppHeader } from "@/components/common/AppHeader";
import { AppFooter } from "@/components/common/AppFooter";
import { EmptyState } from "@/components/common/EmptyState";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { JobSummaryGrid } from "@/features/job/components/JobSummaryGrid";
import { cvService } from "@/features/profile/services/cv.service";
import { getRecommendationCv, recommendationService, setRecommendationCv } from "@/services/recommendationService";
import { useAuthStore } from "@/store/useAuthStore";

const INPUT_CLASS = "rounded-[4px] border border-[#D5E2E7] bg-white px-3 py-2.5 text-sm focus:border-[#005F78] focus:outline-none focus:ring-1 focus:ring-[#005F78]";
const BUTTON_CLASS = "inline-flex items-center justify-center rounded-[4px] bg-[#005F78] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#00495D] disabled:opacity-50";
const WORK_MODES = { ONSITE: "Tại văn phòng", REMOTE: "Từ xa", HYBRID: "Kết hợp" };
const SOURCES = [
  { value: "profile", label: "Hồ sơ của tôi" },
  { value: "saved_cv", label: "CV đã lưu" },
  { value: "upload", label: "Tải CV mới" },
  { value: "text", label: "Nhập kỹ năng và kinh nghiệm" },
];
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const errorMessage = (error, fallback) => {
  const detail = error.response?.data?.detail || error.response?.data?.message;
  return typeof detail === "string" ? detail : fallback;
};

const MatchForm = ({ userId, fromHomepage }) => {
  const [source, setSource] = useState(fromHomepage ? "profile" : "upload");
  const [cvs, setCvs] = useState([]);
  const [cvId, setCvId] = useState("");
  const [cvLoading, setCvLoading] = useState(true);
  const [cvError, setCvError] = useState("");
  const [preferredCv, setPreferredCv] = useState(() => getRecommendationCv(userId));
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [saveFile, setSaveFile] = useState(false);
  const [jobs, setJobs] = useState(null);
  const [working, setWorking] = useState(fromHomepage);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const request = useRef(null);
  const [location, setLocation] = useState("");
  const [workMode, setWorkMode] = useState("");
  const resultsHeading = useRef(null);
  const focusResults = useRef(false);

  useEffect(() => {
    let active = true;
    cvService.getCvs().then((items) => {
      if (!active) return;
      setCvs(items);
      const preferred = getRecommendationCv(userId);
      setCvId(items.find((item) => item.cvId === preferred)?.cvId || items[0]?.cvId || "");
    }).catch(() => {
      if (active) setCvError("Tạm thời không tải được CV đã lưu.");
    }).finally(() => {
      if (active) setCvLoading(false);
    });
    return () => { active = false; };
  }, [userId]);

  useEffect(() => {
    if (!fromHomepage) return undefined;
    const controller = new AbortController();
    request.current = controller;
    setWorking(true);
    recommendationService.matchJobs({
      source: "homepage", cvId: getRecommendationCv(userId), expanded: true, signal: controller.signal,
    }).then((results) => {
      if (!controller.signal.aborted) setJobs(results);
    }).catch((failure) => {
      if (!controller.signal.aborted) setError(errorMessage(failure, "Tạm thời không tải được gợi ý."));
    }).finally(() => {
      if (!controller.signal.aborted) setWorking(false);
    });
    return () => controller.abort();
  }, [fromHomepage, userId]);

  useEffect(() => () => request.current?.abort(), []);

  useEffect(() => {
    if (jobs && focusResults.current) {
      focusResults.current = false;
      resultsHeading.current?.focus();
    }
  }, [jobs]);

  const chooseFile = (selected) => {
    if (!selected) return;
    if (!/\.pdf$/i.test(selected.name) || selected.size > MAX_FILE_SIZE) {
      setFile(null);
      setError("Chọn tệp PDF có dung lượng tối đa 5 MB.");
      return;
    }
    setFile(selected);
    setError("");
    setMessage("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (working) return;
    setError("");
    setMessage("");
    if (source === "upload" && !file) {
      setError("Chọn tệp PDF có dung lượng tối đa 5 MB.");
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setWorking(true);
    setJobs(null);
    setLocation("");
    setWorkMode("");
    try {
      const results = source === "upload"
        ? await recommendationService.matchUploadedCv({ file, signal: controller.signal })
        : await recommendationService.matchJobs({
          source, cvId: source === "saved_cv" ? cvId : undefined, text, signal: controller.signal,
        });
      if (controller.signal.aborted) return;
      focusResults.current = true;
      setJobs(results);
      if (source === "upload" && saveFile) {
        try {
          const saved = await cvService.uploadCv(file);
          if (controller.signal.aborted) return;
          setCvs((items) => [saved, ...items]);
          setCvId(saved.cvId);
          setMessage("Đã lưu CV vào kho của bạn.");
        } catch (failure) {
          if (!controller.signal.aborted) setMessage(errorMessage(failure, "Đã có kết quả tìm kiếm, nhưng chưa lưu được CV."));
        }
      }
    } catch (failure) {
      if (!controller.signal.aborted) setError(errorMessage(failure, "Tạm thời không tìm được việc làm. Vui lòng thử lại."));
    } finally {
      if (!controller.signal.aborted) setWorking(false);
    }
  };

  const updatePreference = () => {
    const next = cvId === preferredCv ? "" : cvId;
    try {
      setRecommendationCv(userId, next);
      setPreferredCv(next);
      setMessage(next ? "Trang chủ sẽ ưu tiên CV này khi gợi ý." : "Đã bỏ lựa chọn CV ưu tiên.");
    } catch {
      setError("Trình duyệt không lưu được lựa chọn CV.");
    }
  };

  const locations = [...new Set(jobs?.map((job) => job.province).filter(Boolean))].sort();
  const modes = [...new Set(jobs?.map((job) => job.workMode).filter(Boolean))];
  const filteredJobs = jobs?.filter((job) =>
    (!location || job.province === location) && (!workMode || job.workMode === workMode));
  const clearFilters = () => {
    setLocation("");
    setWorkMode("");
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-8">
      <form onSubmit={handleSubmit} className="min-w-0 space-y-5 rounded-[4px] border border-[#D5E2E7] bg-white p-5">
        <fieldset disabled={working} className="min-w-0 space-y-4 disabled:opacity-70">
          <legend className="mb-3 text-base font-semibold">Dữ liệu tìm kiếm</legend>
          <SelectDropdown
            ariaLabel="Chọn dữ liệu tìm kiếm"
            value={source}
            options={SOURCES}
            buttonClassName="w-full"
            menuWidthClass="w-full"
            onChange={(value) => {
              if (value === source) return;
              setSource(value);
              setText("");
              setError("");
              setMessage("");
            }}
          />
          {source === "saved_cv" && (
            <div className="space-y-2">
              <div className="space-y-2">
                <label htmlFor="job-match-cv" className="block text-sm font-medium">Chọn CV</label>
                <select id="job-match-cv" className={`${INPUT_CLASS} w-full`} value={cvId} onChange={(event) => setCvId(event.target.value)} required>
                  {!cvs.length && <option value="">{cvLoading ? "Đang tải CV…" : "Chưa có CV để chọn"}</option>}
                  {cvs.map((cv) => <option key={cv.cvId} value={cv.cvId}>{cv.title}</option>)}
                </select>
              </div>
              {cvError && <p className="text-sm text-[#A33525]">{cvError}</p>}
              {cvId ? (
                <button type="button" onClick={updatePreference} className="text-sm font-medium text-[#005F78] hover:underline">
                  {preferredCv === cvId ? "Bỏ ưu tiên CV này trên trang chủ" : "Dùng CV này để gợi ý trên trang chủ"}
                </button>
              ) : !cvLoading && !cvError && (
                <Link to="/cvs" className="text-sm font-medium text-[#005F78] hover:underline">Mở kho CV</Link>
              )}
            </div>
          )}
          {source === "upload" && (
            <div className="space-y-3">
              <input
                id="job-match-file" type="file" accept="application/pdf,.pdf" className="peer sr-only"
                onChange={(event) => { chooseFile(event.target.files?.[0]); event.target.value = ""; }}
              />
              <label
                htmlFor="job-match-file"
                className={`flex min-w-0 cursor-pointer flex-col items-center gap-2 rounded-[4px] border border-dashed px-3 py-5 text-center text-sm transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-[#005F78] ${
                  dragging ? "border-[#005F78] bg-[#EFF6F8]" : "border-[#9CBAC5] hover:bg-[#EFF6F8]"
                }`}
                onDragOver={(event) => { event.preventDefault(); if (!working) setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragging(false);
                  if (!working) chooseFile(event.dataTransfer.files[0]);
                }}
              >
                {file ? <FileText className="size-5 text-[#005F78]" aria-hidden="true" /> : <UploadCloud className="size-5 text-[#005F78]" aria-hidden="true" />}
                <span className="max-w-full break-all font-medium text-[#005F78]">{file ? file.name : "Chọn hoặc kéo thả tệp CV"}</span>
                <span className="text-xs text-[#4F616A]">{file ? "Bấm để đổi tệp" : "PDF có thể sao chép chữ · tối đa 5 MB"}</span>
              </label>
              <label className="flex items-center gap-2 text-sm text-[#465860]">
                <input type="checkbox" className="size-4 accent-[#005F78]" checked={saveFile} onChange={(event) => setSaveFile(event.target.checked)} />
                Lưu CV này vào kho CV
              </label>
            </div>
          )}
          {source === "text" && (
            <label className="block space-y-2 text-sm font-medium">
              <span>Kỹ năng và kinh nghiệm</span>
              <textarea className={`${INPUT_CLASS} w-full`} rows={4} value={text} maxLength={6000} required
                onChange={(event) => setText(event.target.value)} placeholder="Ví dụ: 2 năm làm frontend với React và TypeScript." />
            </label>
          )}
          {(source === "profile" || source === "saved_cv") && (
            <details key={source} className="text-sm">
              <summary className="cursor-pointer font-medium text-[#005F78]">Thêm mục tiêu tìm việc</summary>
              <textarea aria-label="Mục tiêu tìm việc" className={`${INPUT_CLASS} mt-2 w-full`} rows={3} value={text}
                maxLength={6000} onChange={(event) => setText(event.target.value)} placeholder="Ví dụ: Tìm vị trí frontend làm từ xa." />
            </details>
          )}
        </fieldset>
        <button type="submit" className={`${BUTTON_CLASS} w-full gap-2`} disabled={working || (source === "saved_cv" && !cvId)}>
          {working ? <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <Search className="size-4" aria-hidden="true" />}
          {working ? "Đang tìm việc…" : "Tìm việc phù hợp"}
        </button>
        {error && <p role="alert" className="text-sm text-[#A33525]">{error}</p>}
        {message && <p role="status" className="text-sm text-[#465860]">{message}</p>}
      </form>
      <section className="min-w-0 space-y-4" aria-labelledby="job-match-results" aria-busy={working}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="job-match-results" ref={resultsHeading} tabIndex={-1} className="scroll-mt-28 text-xl font-semibold outline-none">
            Việc làm phù hợp
          </h2>
          {jobs && (
            <p role="status" className="text-sm tabular-nums text-[#465860]">
              {filteredJobs.length} việc làm
            </p>
          )}
        </div>
        {jobs?.length > 0 && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 text-sm font-medium">
              <SlidersHorizontal className="size-4 text-[#005F78]" aria-hidden="true" /> Bộ lọc
            </span>
            <div className="grid min-w-0 flex-auto gap-2 sm:flex sm:flex-wrap">
              <select aria-label="Lọc theo địa điểm" className={`${INPUT_CLASS} min-w-0 max-w-full`} value={location} onChange={(event) => setLocation(event.target.value)}>
                <option value="">Tất cả địa điểm</option>
                {locations.map((name) => <option key={name}>{name}</option>)}
              </select>
              <select aria-label="Lọc theo hình thức làm việc" className={`${INPUT_CLASS} min-w-0 max-w-full`} value={workMode} onChange={(event) => setWorkMode(event.target.value)}>
                <option value="">Mọi hình thức làm việc</option>
                {modes.map((mode) => <option key={mode} value={mode}>{WORK_MODES[mode] || mode}</option>)}
              </select>
            </div>
            {(location || workMode) && (
              <button type="button" onClick={clearFilters} className="text-sm font-medium text-[#005F78] hover:underline">
                Xóa bộ lọc
              </button>
            )}
          </div>
        )}
        {working && !jobs && (
          <div role="status" className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-[4px] border border-[#D5E2E7] bg-white p-6 text-sm text-[#465860]">
            <LoaderCircle className="size-6 animate-spin text-[#005F78] motion-reduce:animate-none" aria-hidden="true" />
            Đang tìm việc làm phù hợp…
          </div>
        )}
        {!working && !jobs && !error && (
          <EmptyState icon={Search} title="Tìm việc từ CV của bạn" description="Tải CV, dùng hồ sơ đã lưu hoặc nhập kỹ năng để xem các vị trí phù hợp." />
        )}
        {jobs && (filteredJobs.length ? (
          <JobSummaryGrid jobs={filteredJobs} columnsClassName="grid-cols-1 md:grid-cols-2" />
        ) : (
          <EmptyState
            icon={Search}
            title={jobs.length ? "Không có việc làm theo bộ lọc" : "Chưa có việc làm phù hợp"}
            description={jobs.length ? "Thử chọn địa điểm hoặc hình thức làm việc khác." : "Thử dùng CV khác hoặc bổ sung kỹ năng và kinh nghiệm."}
          />
        ))}
      </section>
    </div>
  );
};

export default function JobMatchPage() {
  const user = useAuthStore((state) => state.user);
  const [params] = useSearchParams();
  const userId = user?.userId || user?.id;
  const fromHomepage = params.get("from") === "homepage";
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFB] text-[#152329]">
      <AppHeader />
      <main className="w-full flex-1">
        <div className="border-b border-[#D5E2E7] bg-[#EFF6F8]">
          <div className="mx-auto max-w-[1248px] px-4 py-7 sm:px-6 sm:py-9">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-[32px]">Tìm việc theo CV</h1>
            <p className="mt-2 text-sm text-[#465860] sm:text-base">Xem những vị trí phù hợp với kỹ năng và kinh nghiệm của bạn.</p>
          </div>
        </div>
        <div className="mx-auto max-w-[1248px] px-4 py-6 sm:px-6 sm:py-8">
          {user?.role === "JOB_SEEKER" && userId ? (
            <MatchForm key={`${userId}:${fromHomepage}`} userId={userId} fromHomepage={fromHomepage} />
          ) : (
            <div className="max-w-lg space-y-4 rounded-[4px] border border-[#D5E2E7] bg-white p-5 sm:p-6">
              <p className="text-sm text-[#465860]">Đăng nhập bằng tài khoản ứng viên để bắt đầu tìm việc.</p>
              <Link className={BUTTON_CLASS} to="/login">Đăng nhập ứng viên</Link>
            </div>
          )}
        </div>
      </main>
      <AppFooter />
    </div>
  );
}
