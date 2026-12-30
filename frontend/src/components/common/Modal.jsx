import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";

export const Modal = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = "max-w-lg",
}) => {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto font-sans"
        >
          <div
            onClick={onClose}
            className="fixed inset-0 bg-[#00222C]/55"
          />

          <div
            className={`relative w-full ${maxWidth} p-0 bg-white rounded-[4px] shadow-float border border-[#D5E2E7] overflow-hidden my-8 z-10`}
          >
            {/* Header */}
            <div className="px-7 sm:px-8 py-4 border-b border-[#D5E2E7] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-[17px] leading-[22px] font-semibold text-[#152329] tracking-tight truncate">
                  {title}
                </h3>
                {subtitle && (
                  <p className="text-[12px] text-[#4F616A] mt-0.5 truncate">{subtitle}</p>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng"
                className="p-1.5 rounded-[4px] text-[#4F616A] hover:text-[#152329] hover:bg-white border border-transparent hover:border-[#D5E2E7] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content */}
            <div className="px-7 sm:px-8 py-6 max-h-[76vh] overflow-y-auto text-[#152329]">{children}</div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default Modal;
