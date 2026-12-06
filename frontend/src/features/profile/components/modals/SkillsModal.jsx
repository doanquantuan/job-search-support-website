import React, { useState, useEffect } from "react";
import { Modal } from "./Modal";
import { X, Plus, Loader2 } from "lucide-react";
import { POPULAR_SKILLS } from "@/constants/jobFilters";

export const SkillsModal = ({
  isOpen,
  onClose,
  initialSkills = [],
  onSave,
}) => {
  const [skills, setSkills] = useState([]);
  const [inputValue, setInputValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const normalized = (initialSkills || []).map((s) =>
      typeof s === "string" ? s : s.skillName || s.name || "",
    );
    setSkills(normalized.filter(Boolean));
    setInputValue("");
    setError(null);
  }, [initialSkills, isOpen]);

  const addSkill = (name) => {
    const trimmed = (name || inputValue).trim();
    if (!trimmed) return;

    if (skills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setError(`Kỹ năng "${trimmed}" đã tồn tại.`);
      return;
    }

    if (skills.length >= 30) {
      setError("Bạn chỉ có thể thêm tối đa 30 kỹ năng.");
      return;
    }

    setSkills([...skills, trimmed]);
    setInputValue("");
    setError(null);
  };

  const removeSkill = (indexToRemove) => {
    setSkills(skills.filter((_, idx) => idx !== indexToRemove));
    setError(null);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addSkill();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const ok = await onSave(skills);
      if (ok) {
        onClose();
      }
    } catch (err) {
      setError(err.message || "Lỗi khi lưu kỹ năng");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={loading ? () => {} : onClose}
      title="Thêm / chỉnh sửa kỹ năng"
      subtitle="Chọn hoặc nhập các kỹ năng chuyên môn của bạn"
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex gap-2">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => {
              setInputValue(e.target.value);
              if (error) setError(null);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Nhập tên kỹ năng và nhấn Enter..."
            className="flex-1 h-10 px-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[14px] text-[#152329] placeholder:text-[#6A7C85] focus:outline-none focus:border-[#005F78]"
          />
          <button
            type="button"
            onClick={() => addSkill()}
            className="h-10 px-4 rounded-[4px] border border-[#005F78] bg-white text-[#005F78] hover:bg-[#005F78] hover:text-white text-[14px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm</span>
          </button>
        </div>

        {error && <p className="text-[12px] text-[#C83E2B]">{error}</p>}

        <div>
          <label className="block text-[13px] font-semibold text-[#152329] mb-2">
            Kỹ năng đã chọn ({skills.length}/30)
          </label>
          <div className="flex flex-wrap gap-2 p-3 bg-[#F7FAFB] rounded-[4px] min-h-[90px] max-h-40 overflow-y-auto border border-[#D5E2E7]">
            {skills.length === 0 ? (
              <span className="text-[13px] text-[#6A7C85] italic m-auto">
                Chưa có kỹ năng nào. Nhập phía trên để thêm.
              </span>
            ) : (
              skills.map((skill, index) => (
                <span
                  key={index}
                  className="inline-flex h-8 items-center gap-1.5 px-2.5 bg-[#E5F2F6] border border-[#B8D7E2] text-[#005F78] rounded-[4px] text-[12px] font-semibold"
                >
                  {skill}
                  <button
                    type="button"
                    onClick={() => removeSkill(index)}
                    className="hover:text-[#C83E2B] transition-colors p-0.5 cursor-pointer"
                    aria-label={`Xóa ${skill}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))
            )}
          </div>
        </div>

        <div>
          <label className="block text-[12px] font-semibold text-[#6A7C85] uppercase tracking-wide mb-2">
            Gợi ý phổ biến
          </label>
          <div className="flex flex-wrap gap-1.5">
            {POPULAR_SKILLS.filter(
              (p) => !skills.some((s) => s.toLowerCase() === p.toLowerCase()),
            )
              .slice(0, 8)
              .map((suggest) => (
                <button
                  key={suggest}
                  type="button"
                  onClick={() => addSkill(suggest)}
                  className="h-7 px-2.5 rounded-[4px] bg-[#F7FAFB] hover:bg-[#EFF6F8] text-[#465860] hover:text-[#005F78] border border-[#D5E2E7] hover:border-[#005F78] text-[12px] font-medium transition-colors cursor-pointer"
                >
                  + {suggest}
                </button>
              ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-[#E5E9F0]">
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="h-10 px-4 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] hover:text-[#005F78] text-[#465860] text-[14px] font-medium transition-colors cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={loading}
            className="h-10 px-5 rounded-[4px] bg-[#005F78] hover:bg-[#004457] disabled:opacity-50 text-white text-[14px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Lưu thay đổi</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
