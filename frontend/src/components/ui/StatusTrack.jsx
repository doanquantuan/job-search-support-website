import React from "react";

export const STATUS_META = {
  APPLIED: { label: "Đã nộp", color: "#6E7C7A", step: 0 },
  VIEWED: { label: "Đã xem", color: "#4F7A93", step: 1 },
  REVIEWING: { label: "Đang xét", color: "#C98A0D", step: 2 },
  INTERVIEW: { label: "Phỏng vấn", color: "#146A70", step: 3 },
  HIRED: { label: "Trúng tuyển", color: "#2E7D32", step: 4 },
  REJECTED: { label: "Không phù hợp", color: "#B3402F", step: 4 },
};

const STEPS = [
  { key: "APPLIED", label: "Đã nộp" },
  { key: "VIEWED", label: "Đã xem" },
  { key: "REVIEWING", label: "Đang xét" },
  { key: "INTERVIEW", label: "Phỏng vấn" },
  { key: "RESULT", label: "Kết quả" },
];

export const StatusTrack = ({
  status = "APPLIED",
  variant = "full",
  history = [],
  className = "",
}) => {
  const normalized = String(status || "APPLIED").toUpperCase();
  const meta = STATUS_META[normalized] || STATUS_META.APPLIED;
  const currentStep = meta.step;

  if (variant === "compact") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 font-sans text-[12px] leading-[1.2] font-medium px-2 py-1 rounded-tag border bg-surface ${className}`}
        style={{ borderColor: meta.color, color: "#11201F" }}
      >
        <span
          className="w-2 h-2 rounded-full shrink-0 transition-colors duration-150"
          style={{ backgroundColor: meta.color }}
          aria-hidden="true"
        />
        <span>{meta.label}</span>
      </span>
    );
  }

  const historyMap = {};
  if (Array.isArray(history)) {
    history.forEach((h) => {
      const k = String(h.status || h.newStatus || "").toUpperCase();
      if (k) {
        historyMap[k === "HIRED" || k === "REJECTED" ? "RESULT" : k] = h;
      }
    });
  }

  return (
    <div className={`w-full ${className}`} role="list" aria-label="Tiến độ hồ sơ">
      <div className="flex items-start justify-between">
        {STEPS.map((step, idx) => {
          const isCompleted = idx < currentStep;
          const isCurrent = idx === currentStep;
          const stepLabel =
            step.key === "RESULT" && (normalized === "HIRED" || normalized === "REJECTED")
              ? meta.label
              : step.label;
          const histEntry = historyMap[step.key];

          return (
            <div
              key={step.key}
              role="listitem"
              aria-current={isCurrent ? "step" : undefined}
              className="flex-1 flex flex-col items-start relative"
            >
              <div className="flex items-center w-full">
                <span
                  className="w-3 h-3 rounded-full shrink-0 transition-all duration-150 ease-out relative z-10"
                  style={
                    isCompleted
                      ? { backgroundColor: "#11201F", border: "2px solid #11201F" }
                      : isCurrent
                        ? {
                            backgroundColor: meta.color,
                            border: `2.5px solid ${meta.color}`,
                            boxShadow: "0 0 0 2px #FFFFFF",
                          }
                        : { backgroundColor: "#FFFFFF", border: "1.5px solid #C3CCC9" }
                  }
                  aria-hidden="true"
                />
                {idx < STEPS.length - 1 && (
                  <span
                    className="h-[1.5px] flex-1 mx-1.5 transition-colors duration-150"
                    style={{
                      backgroundColor: idx < currentStep ? "#11201F" : "#DDE3E1",
                    }}
                    aria-hidden="true"
                  />
                )}
              </div>

              <div className="mt-2 pr-2">
                <p
                  className={`text-[12px] leading-tight ${
                    isCurrent
                      ? "font-semibold"
                      : isCompleted
                        ? "font-medium text-ink"
                        : "text-ink-faint"
                  }`}
                  style={isCurrent ? { color: meta.color } : undefined}
                >
                  {stepLabel}
                </p>
                {histEntry?.timestamp && (
                  <p className="font-mono text-[11px] text-ink-faint mt-0.5 tabular-nums">
                    {histEntry.timestamp}
                  </p>
                )}
                {histEntry?.note && (
                  <p className="text-[12px] text-ink-soft mt-0.5 line-clamp-1">
                    {histEntry.note}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default StatusTrack;
