import { createPortal } from "react-dom";

export function ModalBackdrop({ children, onClose }) {
  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#152329]/50"
      onClick={onClose}
    >
      {children}
    </div>,
    document.body
  );
}

export default ModalBackdrop;
