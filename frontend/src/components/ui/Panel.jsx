import React from "react";

export const Panel = ({ className = "", children, ...props }) => {
  return (
    <div
      className={`bg-surface border border-line rounded-surface ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export default Panel;
