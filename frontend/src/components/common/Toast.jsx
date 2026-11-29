import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from "lucide-react";
import { useToastStore } from "@/store/useToastStore";

const getAlertStyle = (type) => {
  switch (type) {
    case "success":
      return {
        bg: "bg-[#1E7B44] text-white border-[#176236]",
        icon: <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-white" />,
        defaultTitle: "Thành công",
      };
    case "error":
      return {
        bg: "bg-[#C83E2B] text-white border-[#A83222]",
        icon: <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-white" />,
        defaultTitle: "Đã có lỗi xảy ra",
      };
    case "warning":
      return {
        bg: "bg-[#D98218] text-white border-[#BF6F0E]",
        icon: <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-white" />,
        defaultTitle: "Cảnh báo",
      };
    case "info":
    default:
      return {
        bg: "bg-[#003B4C] text-white border-[#005F78]",
        icon: <Info className="w-5 h-5 shrink-0 mt-0.5 text-white" />,
        defaultTitle: "Thông báo",
      };
  }
};

export const Toast = ({ toast, onClose, duration = 4000 }) => {
  useEffect(() => {
    if (!toast || !onClose || duration <= 0) return;
    const timer = setTimeout(() => {
      onClose();
    }, duration);
    return () => clearTimeout(timer);
  }, [toast, onClose, duration]);

  if (!toast) return null;

  const style = getAlertStyle(toast.type);

  return (
    <div className="fixed top-4 right-4 z-[9999] pointer-events-none flex flex-col items-end w-[calc(100vw-2rem)] sm:w-full sm:max-w-md font-sans">
      <AnimatePresence mode="wait">
        <motion.div
          key={toast.message || toast.title || "toast-single"}
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.18 }}
          className={`pointer-events-auto flex items-start gap-3 p-4 rounded-[4px] shadow-float border w-full whitespace-normal text-left ${style.bg}`}
        >
          {style.icon}

          <div className="flex-1 min-w-0">
            <p className="font-semibold text-[14px] leading-snug whitespace-normal break-words">
              {toast.title || style.defaultTitle}
            </p>
            {toast.message && (
              <p className="text-[13px] mt-1 opacity-90 leading-relaxed whitespace-normal break-words">
                {toast.message}
              </p>
            )}
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-[4px] shrink-0 text-white/75 hover:text-white hover:bg-black/15 transition-colors cursor-pointer"
              aria-label="Đóng thông báo"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export const ToastContainer = () => {
  const { toasts, removeToast } = useToastStore();

  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-[9999] pointer-events-none flex flex-col items-end gap-2.5 w-[calc(100vw-2rem)] sm:w-full sm:max-w-md font-sans">
      <AnimatePresence>
        {toasts.map((item) => {
          const style = getAlertStyle(item.type);

          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: -16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.18 }}
              className={`pointer-events-auto flex items-start gap-3 p-4 rounded-[4px] shadow-float border w-full whitespace-normal text-left ${style.bg}`}
            >
              {style.icon}

              <div className="flex-1 min-w-0">
                <p className="font-semibold text-[14px] leading-snug whitespace-normal break-words">
                  {item.title || style.defaultTitle}
                </p>
                {item.message && (
                  <p className="text-[13px] mt-1 opacity-90 leading-relaxed whitespace-normal break-words">
                    {item.message}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => removeToast(item.id)}
                className="p-1 rounded-[4px] shrink-0 text-white/75 hover:text-white hover:bg-black/15 transition-colors cursor-pointer"
                aria-label="Đóng thông báo"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};

export default Toast;
