import React from "react";

/**
 * Tín hiệu phản hồi của nhà tuyển dụng.
 * Quy tắc bắt buộc: chỉ hiển thị khi API có dữ liệu thật. Nếu thiếu dữ liệu -> ẩn hoàn toàn.
 */
export const ResponseSignal = ({ replyDays, viewRate, className = "" }) => {
  const parts = [];
  if (typeof replyDays === "number" && replyDays > 0) {
    parts.push(`Phản hồi trong khoảng ${replyDays} ngày`);
  }
  if (typeof viewRate === "number" && viewRate > 0) {
    parts.push(`Đã xem ${Math.round(viewRate)}% hồ sơ`);
  }
  if (!parts.length) return null;

  return (
    <p className={`text-[13px] text-ink-soft ${className}`}>
      {parts.join(" · ")}
    </p>
  );
};

export default ResponseSignal;
