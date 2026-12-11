import React from "react";
import { Button } from "./Button";

export const EmptyState = ({
  title,
  description,
  actionLabel,
  onAction,
  className = "",
}) => {
  return (
    <div
      className={`border border-[#D5E2E7] bg-white rounded-[4px] px-6 py-10 text-center space-y-2 ${className}`}
    >
      {title && <p className="text-[16px] font-semibold text-[#152329]">{title}</p>}
      {description && (
        <p className="text-[14px] text-[#4F616A] max-w-md mx-auto leading-relaxed">
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <div className="pt-2">
          <Button variant="secondary" size="sm" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
};

export const JobRowSkeleton = ({ count = 5 }) => {
  return (
    <div className="divide-y divide-slate-200 bg-white">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-start gap-3.5 px-4 py-3.5 animate-pulse">
          <div className="w-11 h-11 rounded-[4px] bg-slate-200/80 shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-slate-200 rounded w-2/3" />
            <div className="h-3 bg-slate-100 rounded w-1/2" />
            <div className="flex gap-1.5 pt-1">
              <div className="h-5 w-14 bg-slate-100 rounded" />
              <div className="h-5 w-16 bg-slate-100 rounded" />
            </div>
          </div>
          <div className="w-24 space-y-2">
            <div className="h-4 bg-slate-200 rounded w-full" />
            <div className="h-3 bg-slate-100 rounded w-14 ml-auto" />
          </div>
        </div>
      ))}
    </div>
  );
};
