import React, { useState } from "react";
import { X, Tag } from "lucide-react";

export const TagInput = ({
  tags = [],
  onChange,
  placeholder = "Nhập từ khóa rồi bấm Enter...",
  suggestions = [],
  maxTags = 20,
  label,
  error,
  helperText,
  disabled = false,
  className = "",
}) => {
  const [inputValue, setInputValue] = useState("");

  const handleAddTag = (tagToAdd) => {
    if (disabled) return;
    const trimmed = (tagToAdd || inputValue).trim();
    if (!trimmed) return;
    if (tags.length >= maxTags) return;

    if (tags.some((t) => t.toLowerCase() === trimmed.toLowerCase())) {
      setInputValue("");
      return;
    }

    onChange?.([...tags, trimmed]);
    setInputValue("");
  };

  const handleRemoveTag = (indexToRemove) => {
    if (disabled) return;
    onChange?.(tags.filter((_, idx) => idx !== indexToRemove));
  };

  const handleKeyDown = (e) => {
    if (disabled) return;
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      handleAddTag();
    } else if (e.key === "Backspace" && !inputValue && tags.length > 0) {
      e.preventDefault();
      handleRemoveTag(tags.length - 1);
    }
  };

  return (
    <div className={`space-y-2 ${className}`}>
      {label && (
        <label className="text-[13px] font-semibold text-[#152329] flex items-center justify-between">
          <span>{label}</span>
          <span className="text-[12px] text-[#6A7C85] font-normal tabular-nums">
            {tags.length}/{maxTags} thẻ
          </span>
        </label>
      )}

      {/* Tags Box */}
      <div
        className={`min-h-[44px] p-2 bg-white rounded-[4px] border transition-colors flex flex-wrap items-center gap-1.5 ${
          error
            ? "border-[#C83E2B]"
            : "border-[#D5E2E7] focus-within:border-[#005F78]"
        } ${disabled ? "opacity-60 bg-[#F7FAFB] cursor-not-allowed" : ""}`}
      >
        {tags.map((tag, idx) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] text-[12px] font-semibold bg-[#E5F2F6] text-[#005F78] border border-[#B8D7E2]"
          >
            <span>{tag}</span>
            {!disabled && (
              <button
                type="button"
                onClick={() => handleRemoveTag(idx)}
                className="rounded-[2px] p-0.5 text-[#005F78]/70 hover:text-[#005F78] hover:bg-white/60 transition-colors cursor-pointer"
                title="Xóa thẻ"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </span>
        ))}

        {tags.length < maxTags && !disabled && (
          <div className="flex-1 min-w-[150px] flex items-center">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={() => {
                if (inputValue.trim()) handleAddTag();
              }}
              placeholder={tags.length === 0 ? placeholder : "Thêm kỹ năng..."}
              className="w-full bg-transparent border-none outline-none text-[14px] text-[#152329] placeholder:text-[#6A7C85] px-1.5 py-0.5"
            />
          </div>
        )}
      </div>

      {error && <p className="text-[12px] text-[#C83E2B]">{error}</p>}
      {helperText && !error && (
        <p className="text-[12px] text-[#6A7C85]">{helperText}</p>
      )}

      {suggestions.length > 0 && !disabled && (
        <div className="space-y-1.5 pt-1">
          <p className="text-[12px] font-medium text-[#6A7C85] flex items-center gap-1.5">
            <Tag className="w-3.5 h-3.5 text-[#005F78]" />
            <span>Gợi ý chọn nhanh:</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {suggestions.map((item) => {
              const isSelected = tags.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  disabled={isSelected || tags.length >= maxTags}
                  onClick={() => handleAddTag(item)}
                  className={`h-7 px-2.5 rounded-[4px] border text-[12px] font-medium transition-colors ${
                    isSelected
                      ? "border-[#E5E9F0] bg-[#F7FAFB] text-[#94A3B8] line-through cursor-not-allowed"
                      : "border-[#D5E2E7] bg-white text-[#465860] hover:border-[#005F78] hover:text-[#005F78] cursor-pointer"
                  }`}
                >
                  + {item}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default TagInput;
