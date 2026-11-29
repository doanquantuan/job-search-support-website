import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";

/**
 * Hộp thoại (Modal) chuẩn phong cách Jobloria: bo góc 4px, viền #D5E2E7,
 * header nền #EFF6F8 kèm vạch nhấn chéo hai màu (#D98218 / #005F78).
 */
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto font-sans">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#00222C]/55 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className={`relative w-full ${maxWidth} p-0 bg-white rounded-[4px] shadow-float border border-[#D5E2E7] overflow-hidden my-8 z-10`}
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-[#D5E2E7] flex items-center justify-between gap-3 bg-[#EFF6F8]">
              <div className="min-w-0">
                <h3 className="text-[17px] leading-[22px] font-semibold text-[#152329] tracking-tight truncate">
                  {title}
                </h3>
                {subtitle && (
                  <p className="text-[12px] text-[#6A7C85] mt-0.5 truncate">{subtitle}</p>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng"
                className="p-1.5 rounded-[4px] text-[#6A7C85] hover:text-[#152329] hover:bg-white border border-transparent hover:border-[#D5E2E7] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 max-h-[76vh] overflow-y-auto text-[#152329]">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default Modal;
