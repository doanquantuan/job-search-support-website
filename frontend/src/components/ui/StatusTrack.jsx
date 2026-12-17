import React from "react";

export const STATUS_META = {
  APPLIED: { label: "Đã nộp", color: "#64748B", step: 0 },
  VIEWED: { label: "Đã xem", color: "#2C5E8A", step: 1 },
  REVIEWING: { label: "Đang xét", color: "#B87D14", step: 2 },
  INTERVIEW: { label: "Phỏng vấn", color: "#1B7A6B", step: 3 },
  HIRED: { label: "Trúng tuyển", color: "#237A3E", step: 4 },
  REJECTED: { label: "Không phù hợp", color: "#C53030", step: 4 },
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
        className={`inline-flex items-center gap-1.5 font-sans text-[12px] font-medium px-2.5 py-0.5 rounded-[4px] border border-[#D5E2E7] bg-[#F7FAFB] text-[#152329] whitespace-nowrap shrink-0 ${className}`}
      >
        <span
          className="w-1.5 h-1.5 rounded-full shrink-0"
          style={{ backgroundColor: meta.color }}
        />
        <span>{meta.label}</span>
      </span>
    );
  }

  const historyMap = {};
  if (Array.isArray(history)) {
    history.forEach((h) => {
      const k = String(h.status || "").toUpperCase();
      if (k) {
        historyMap[k === "HIRED" || k === "REJECTED" ? "RESULT" : k] = h;
      }
    });
  }

  return (
    <div className={`w-full ${className}`}>
      <div className="flex items-start justify-between">
        {STEPS.map((step, idx) => {
          const isCompleted = idx < currentStep;
          const isCurrent = idx === currentStep;
          const stepLabel =
            step.key === "RESULT" &&
            (normalized === "HIRED" || normalized === "REJECTED")
              ? meta.label
              : step.label;
          const histEntry = historyMap[step.key];

          return (
            <div key={step.key} className="flex-1 flex flex-col items-start relative">
              <div className="flex items-center w-full">
                <span
                  className="w-3 h-3 rounded-full shrink-0 transition-colors duration-150 relative z-10"
                  style={
                    isCompleted
                      ? { backgroundColor: "#005F78", border: "2px solid #005F78" }
                      : isCurrent
                        ? {
                            backgroundColor: meta.color,
                            border: `2px solid ${meta.color}`,
                            boxShadow: "0 0 0 3px rgba(0, 95, 120, 0.16)",
                          }
                        : { backgroundColor: "#FFFFFF", border: "2px solid #CBD5E1" }
                  }
                />
                {idx < STEPS.length - 1 && (
                  <span
                    className="h-[2px] flex-1 mx-1.5 rounded-full"
                    style={{
                      backgroundColor: idx < currentStep ? "#005F78" : "#D5E2E7",
                    }}
                  />
                )}
              </div>

              <div className="mt-2 pr-2">
                <p
                  className={`text-[12px] leading-tight ${
                    isCurrent
                      ? "font-semibold text-[#152329]"
                      : isCompleted
                        ? "font-medium text-[#465860]"
                        : "text-[#4F616A]"
                  }`}
                >
                  {stepLabel}
                </p>
                {histEntry?.timestamp && (
                  <p className="text-[11px] text-[#4F616A] mt-0.5 tabular-nums">
                    {histEntry.timestamp}
                  </p>
                )}
                {histEntry?.note && (
                  <p className="text-[11px] text-[#465860] mt-0.5 line-clamp-1">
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
