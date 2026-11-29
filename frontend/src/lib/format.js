/**
 * Tiện ích chuẩn hóa dữ liệu hiển thị (Lương, Monogram logo, Thời gian, Nhãn trạng thái).
 * Dùng chung ở mọi nơi hiển thị để đảm bảo định dạng nhất quán toàn hệ thống.
 */

const fmtVnd = (n) => {
  const m = n >= 100_000 ? n / 1_000_000 : n;
  return Number.isInteger(m) ? String(m) : m.toFixed(1).replace(".", ",");
};

const fmtUsd = (n) => `$${Math.round(n).toLocaleString("en-US")}`;

/**
 * Chuẩn hóa hiển thị lương về một định dạng duy nhất:
 * - "Thỏa thuận"
 * - "25 – 40 triệu", "Từ 20 triệu", "Tới 35 triệu", "30 triệu"
 * - "$1,500 – $2,500", "Từ $1,500", "Tới $3,000"
 * Hỗ trợ cả object `{ min, max, currency, negotiable }` lẫn chuỗi `string` từ API.
 */
export function formatSalary(input) {
  if (!input) return "Thỏa thuận";

  // Trường hợp truyền object chuẩn
  if (typeof input === "object" && !Array.isArray(input)) {
    const {
      min,
      max,
      salaryMin,
      salaryMax,
      currency = "VND",
      negotiable,
      salary,
    } = input;

    if (negotiable) return "Thỏa thuận";

    const lo = min ?? salaryMin ?? null;
    const hi = max ?? salaryMax ?? null;
    if (lo || hi) {
      const cur = String(currency || "VND").toUpperCase();
      if (cur === "USD") {
        if (lo && hi) return lo === hi ? fmtUsd(lo) : `${fmtUsd(lo)} – ${fmtUsd(hi)}`;
        return hi ? `Tới ${fmtUsd(hi)}` : `Từ ${fmtUsd(lo)}`;
      }
      if (lo && hi) return lo === hi ? `${fmtVnd(lo)} triệu` : `${fmtVnd(lo)} – ${fmtVnd(hi)} triệu`;
      return hi ? `Tới ${fmtVnd(hi)} triệu` : `Từ ${fmtVnd(lo)} triệu`;
    }

    if (typeof salary === "string" && salary.trim()) {
      return formatSalary(salary);
    }
    return "Thỏa thuận";
  }

  // Trường hợp truyền chuỗi từ API
  const raw = String(input).trim();
  const lower = raw.toLowerCase();
  if (
    !raw ||
    lower.includes("thỏa thuận") ||
    lower.includes("thoả thuận") ||
    lower.includes("thương lượng") ||
    lower === "negotiable" ||
    lower === "competitive"
  ) {
    return "Thỏa thuận";
  }

  const isUsd = lower.includes("$") || lower.includes("usd");
  const isUpTo = lower.includes("tới") || lower.includes("đến") || lower.includes("up to") || lower.includes("dưới");
  const isFrom = lower.includes("từ") || lower.includes("trên") || lower.includes("from") || lower.includes("+");

  // Trích xuất các số (hỗ trợ cả 1,500 hoặc 25.5 hoặc 25,5)
  const matches = raw.match(/\d+(?:[.,]\d{3})*(?:[.,]\d+)?/g) || [];
  const nums = matches
    .map((token) => {
      // Nếu dạng 1,500 hoặc 25,000,000 -> bỏ dấu phẩy ngăn nghìn
      if (/^\d{1,3}(,\d{3})+$/.test(token)) {
        return Number(token.replace(/,/g, ""));
      }
      if (/^\d{1,3}(\.\d{3})+$/.test(token)) {
        return Number(token.replace(/\./g, ""));
      }
      return parseFloat(token.replace(",", "."));
    })
    .filter((n) => !isNaN(n) && n > 0);

  if (!nums.length) return "Thỏa thuận";

  if (isUsd) {
    if (nums.length >= 2) {
      const lo = Math.min(nums[0], nums[1]);
      const hi = Math.max(nums[0], nums[1]);
      return lo === hi ? fmtUsd(lo) : `${fmtUsd(lo)} – ${fmtUsd(hi)}`;
    }
    const val = nums[0];
    if (isUpTo) return `Tới ${fmtUsd(val)}`;
    if (isFrom) return `Từ ${fmtUsd(val)}`;
    return fmtUsd(val);
  }

  // VND
  if (nums.length >= 2) {
    const lo = Math.min(nums[0], nums[1]);
    const hi = Math.max(nums[0], nums[1]);
    return lo === hi
      ? `${fmtVnd(lo)} triệu`
      : `${fmtVnd(lo)} – ${fmtVnd(hi)} triệu`;
  }

  const val = nums[0];
  if (isUpTo) return `Tới ${fmtVnd(val)} triệu`;
  if (isFrom) return `Từ ${fmtVnd(val)} triệu`;
  return `${fmtVnd(val)} triệu`;
}

/**
 * Quy đổi chuỗi hoặc object lương sang khoảng triệu VNĐ để tính toán lọc / trung vị.
 */
export function parseSalaryRangeMillions(input) {
  const formatted = formatSalary(input);
  if (formatted === "Thỏa thuận") return null;
  const isUsd = formatted.includes("$");
  const matches = formatted.match(/\d+(?:[.,]\d+)?/g) || [];
  const nums = matches
    .map((m) => (isUsd ? Number(m.replace(/,/g, "")) : parseFloat(m.replace(",", "."))))
    .filter((n) => !isNaN(n) && n > 0);
  if (!nums.length) return null;
  const converted = nums.map((n) => (isUsd ? (n * 25.4) / 1000 : n));
  const min = Math.min(...converted);
  const max = Math.max(...converted);
  if (min <= 0 || max > 300) return null;
  return { min: Math.round(min), max: Math.round(max), mid: (min + max) / 2 };
}

const TILES = [
  ["#DCEEEE", "#0E4D52"],
  ["#FCEFD0", "#7A4E00"],
  ["#E7ECEA", "#2D3B39"],
  ["#E4EDE3", "#2F4A33"],
  ["#F1E9DD", "#5A4630"],
  ["#E3ECF0", "#2F4B57"],
];

/**
 * Sinh monogram chữ cái đầu và màu nền/chữ nhất quán theo tên công ty.
 */
export function monogram(name = "?") {
  const clean = String(name || "?").trim() || "?";
  const words = clean.split(/\s+/).filter(Boolean);
  const initials = (
    words.length > 1
      ? words[0][0] + words[1][0]
      : Array.from(words[0] || "?").slice(0, 2).join("")
  ).toUpperCase();
  let h = 0;
  for (const ch of clean) {
    h = (h * 31 + ch.codePointAt(0)) >>> 0;
  }
  const [bg, fg] = TILES[h % TILES.length];
  return { initials, bg, fg };
}

/**
 * Từ chối ảnh stock / placeholder không phải logo công ty thật.
 */
export function isPlaceholderStockUrl(url) {
  if (!url || typeof url !== "string") return true;
  const trimmed = url.trim().toLowerCase();
  if (!trimmed) return true;
  return (
    trimmed.includes("images.unsplash.com") ||
    trimmed.includes("unsplash.com/photo") ||
    trimmed.includes("picsum.photos") ||
    trimmed.includes("placeholder.com") ||
    trimmed.includes("via.placeholder")
  );
}

/**
 * Thời gian tương đối ngắn gọn bằng tiếng Việt ("Hôm nay", "2 ngày trước", ...).
 */
export function formatRelativeTime(rawDate) {
  if (!rawDate) return "";
  const d = new Date(rawDate);
  if (isNaN(d.getTime())) return "";
  const diffMs = Date.now() - d.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return "Hôm nay";
  if (diffDays === 1) return "Hôm qua";
  if (diffDays < 30) return `${diffDays} ngày trước`;
  const months = Math.floor(diffDays / 30);
  if (months < 12) return `${months} tháng trước`;
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}

export function formatDateVi(rawDate) {
  if (!rawDate) return "";
  const d = new Date(rawDate);
  if (isNaN(d.getTime())) return "";
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}

export function formatShortTimestamp(rawDate) {
  if (!rawDate) return "";
  const d = new Date(rawDate);
  if (isNaN(d.getTime())) return "";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${dd}/${mm} ${hh}:${min}`;
}

/**
 * Lấy số ngày còn lại trước hạn nộp.
 */
export function getDeadlineDaysLeft(rawDeadline) {
  if (!rawDeadline) return null;
  const d = new Date(rawDeadline);
  if (isNaN(d.getTime())) return null;
  return Math.ceil((d.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
}

/**
 * Xác định nhãn duy nhất (tối đa 1) cho tin tuyển dụng khi có căn cứ dữ liệu thật:
 * - Hot: chỉ khi API có cờ `isHot`
 * - Gấp: khi `isUrgent` hoặc hạn nộp còn <= 7 ngày (>= 0)
 * - Mới: khi đăng trong vòng 3 ngày
 */
export function getJobBadge(job) {
  if (!job) return null;
  if (job.isHot) {
    return { type: "hot", label: "Hot" };
  }
  const daysLeft = getDeadlineDaysLeft(job.deadline);
  if (job.isUrgent || (daysLeft !== null && daysLeft >= 0 && daysLeft <= 7)) {
    return { type: "urgent", label: "Gấp" };
  }
  const rawPosted = job.publishedAt || job.createdAt;
  if (rawPosted) {
    const d = new Date(rawPosted);
    if (!isNaN(d.getTime())) {
      const diffDays = (Date.now() - d.getTime()) / (1000 * 60 * 60 * 24);
      if (diffDays >= 0 && diffDays <= 3) {
        return { type: "new", label: "Mới" };
      }
    }
  }
  return null;
}

/**
 * Tên công ty hiển thị chuẩn: không bao giờ để trống hay ghi chung chung "Doanh nghiệp".
 */
export function getCompanyDisplayName(source) {
  if (!source) return "Nhà tuyển dụng ẩn danh";
  if (typeof source === "string") {
    const t = source.trim();
    if (!t || t.toLowerCase() === "doanh nghiệp") return "Nhà tuyển dụng ẩn danh";
    return t;
  }
  const candidate =
    source.resolvedCompanyName ||
    source.companyName ||
    source.company?.companyName ||
    source.company?.name ||
    source.name ||
    "";
  const trimmed = String(candidate).trim();
  if (!trimmed || trimmed.toLowerCase() === "doanh nghiệp") {
    return "Nhà tuyển dụng ẩn danh";
  }
  return trimmed;
}

/**
 * Định dạng địa điểm gọn: nơi đầu tiên + "+N" nếu nhiều nơi.
 */
export function formatLocationCompact(rawLocation) {
  if (!rawLocation) return "Việt Nam";
  const parts = String(rawLocation)
    .split(/[,;|/]/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (!parts.length) return "Việt Nam";
  if (parts.length === 1) return parts[0];
  return `${parts[0]} +${parts.length - 1}`;
}
