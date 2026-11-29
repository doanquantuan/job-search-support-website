import React, { useEffect } from "react";
import { X } from "lucide-react";
import { useToastStore } from "@/store/useToastStore";

const ACCENT_DOT = {
  success: "#2E7D32",
  error: "#B3402F",
  warning: "#C98A0D",
  info: "#146A70",
};

export const Toast = ({ toast, onClose, duration = 4000 }) => {
  useEffect(() => {
    if (!toast || !onClose || duration <= 0) return;
    const timer = setTimeout(() => onClose(), duration);
    return () => clearTimeout(timer);
  }, [toast, onClose, duration]);

  if (!toast) return null;
  const dotColor = ACCENT_DOT[toast.type] || ACCENT_DOT.info;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-[9999] pointer-events-none w-[calc(100vw-2.5rem)] sm:max-w-sm"
    >
      <div className="pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-control bg-ink text-white shadow-pop border border-ink-soft/30">
        <span
          className="w-2 h-2 rounded-full mt-1.5 shrink-0"
          style={{ backgroundColor: dotColor }}
          aria-hidden="true"
        />
        <div className="flex-1 min-w-0">
          {toast.title && (
            <p className="text-[13px] font-semibold leading-snug">{toast.title}</p>
          )}
          {toast.message && (
            <p className="text-[13px] text-white/80 leading-relaxed mt-0.5">
              {toast.message}
            </p>
          )}
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              onClick={() => {
                toast.onAction();
                onClose?.();
              }}
              className="mt-2 text-[12px] font-semibold text-saffron-500 hover:underline cursor-pointer"
            >
              {toast.actionLabel}
            </button>
          )}
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng thông báo"
            className="p-1 text-white/60 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
};

export const ToastContainer = () => {
  const { toasts, removeToast } = useToastStore();

  if (!toasts || toasts.length === 0) return null;

  return (
    <div
      role="region"
      aria-label="Thông báo"
      className="fixed bottom-5 right-5 z-[9999] pointer-events-none flex flex-col items-end gap-2.5 w-[calc(100vw-2.5rem)] sm:max-w-sm"
    >
      {toasts.map((item) => {
        const dotColor = ACCENT_DOT[item.type] || ACCENT_DOT.info;
        return (
          <div
            key={item.id}
            role="status"
            className="pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-control bg-ink text-white shadow-pop border border-ink-soft/30 w-full transition-opacity duration-150"
          >
            <span
              className="w-2 h-2 rounded-full mt-1.5 shrink-0"
              style={{ backgroundColor: dotColor }}
              aria-hidden="true"
            />
            <div className="flex-1 min-w-0">
              {item.title && (
                <p className="text-[13px] font-semibold leading-snug">{item.title}</p>
              )}
              {item.message && (
                <p className="text-[13px] text-white/80 leading-relaxed mt-0.5">
                  {item.message}
                </p>
              )}
              {item.actionLabel && item.onAction && (
                <button
                  type="button"
                  onClick={() => {
                    item.onAction();
                    removeToast(item.id);
                  }}
                  className="mt-2 text-[12px] font-semibold text-saffron-500 hover:underline cursor-pointer"
                >
                  {item.actionLabel}
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => removeToast(item.id)}
              aria-label="Đóng thông báo"
              className="p-1 text-white/60 hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

export default Toast;
