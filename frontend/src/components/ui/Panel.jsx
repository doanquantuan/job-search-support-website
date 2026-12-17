import React from "react";

export const Panel = ({ className = "", children, ...props }) => {
  return (
    <div
      className={`bg-white border border-[#D5E2E7] rounded-[4px] ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export default Panel;
