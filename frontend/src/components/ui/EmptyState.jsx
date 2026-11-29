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
      className={`border border-line bg-surface rounded-surface px-6 py-10 text-left space-y-2 ${className}`}
    >
      {title && <p className="text-[16px] font-semibold text-ink">{title}</p>}
      {description && (
        <p className="text-[14px] text-ink-soft max-w-prose leading-relaxed">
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
    <div className="divide-y divide-line bg-surface">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-start gap-3.5 px-4 py-3.5 animate-pulse">
          <div className="w-10 h-10 rounded-tile bg-line/70 shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-line/80 rounded-tag w-2/3" />
            <div className="h-3 bg-line/60 rounded-tag w-1/2" />
          </div>
          <div className="w-24 space-y-2">
            <div className="h-4 bg-line/80 rounded-tag w-full" />
            <div className="h-3 bg-line/50 rounded-tag w-14 ml-auto" />
          </div>
        </div>
      ))}
    </div>
  );
};

export const JobCardSkeleton = ({ count = 6 }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-surface border border-line rounded-surface p-4 space-y-4 animate-pulse"
        >
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-tile bg-line/70 shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-line/80 rounded-tag w-4/5" />
              <div className="h-3 bg-line/60 rounded-tag w-1/2" />
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between">
              <div className="h-4 bg-line/80 rounded-tag w-28" />
              <div className="h-4 bg-line/60 rounded-tag w-24" />
            </div>
            <div className="flex gap-1.5">
              <div className="h-6 bg-line/60 rounded-tag w-16" />
              <div className="h-6 bg-line/60 rounded-tag w-20" />
            </div>
          </div>
          <div className="pt-3 border-t border-line flex justify-between">
            <div className="h-3 bg-line/60 rounded-tag w-20" />
            <div className="h-3 bg-line/60 rounded-tag w-12" />
          </div>
        </div>
      ))}
    </div>
  );
};
