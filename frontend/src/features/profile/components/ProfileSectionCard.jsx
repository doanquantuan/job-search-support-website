import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { listItemEnter } from "@/lib/motionVariants";
import { SectionCard } from "@/components/common/SectionCard";

export const ProfileSectionCard = ({
  title,
  items = [],
  emptyText,
  onAdd,
  onEdit,
  onDelete,
  getId = (item, idx) => item.id || idx,
  renderContent,
}) => {
  const [expandedIds, setExpandedIds] = useState([]);

  const toggleExpand = (id) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <SectionCard
      title={title}
      size="md"
      headerClassName="max-sm:px-4"
      bodyClassName="mx-4 border-t border-[#E5E7EB] pb-5 pt-4 sm:mx-6 sm:pb-6"
      rightAction={
        onAdd ? (
          <button
            type="button"
            onClick={onAdd}
            className="h-8 px-3 rounded-[4px] border border-[#005F78] bg-white text-[#005F78] hover:bg-[#005F78] hover:text-white text-[13px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Thêm</span>
          </button>
        ) : null
      }
    >
      {items.length > 0 ? (
        <div className="divide-y divide-[#E5E9F0]">
          <AnimatePresence mode="popLayout" initial={false}>
            {items.map((item, idx) => {
              const id = getId(item, idx);
              const isExpanded = expandedIds.includes(id);

              return (
                <motion.div
                  key={id}
                  layout
                  variants={listItemEnter}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className="py-4 first:pt-0 last:pb-0"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      {renderContent(item, {
                        isExpanded,
                        toggleExpand: () => toggleExpand(id),
                      })}
                    </div>

                    <div className="flex items-center gap-1 flex-shrink-0">
                      {onEdit && (
                        <button
                          type="button"
                          onClick={() => onEdit(item)}
                          className="p-1.5 rounded-[4px] text-[#4F616A] hover:text-[#005F78] hover:bg-[#EFF6F8] transition-colors cursor-pointer"
                          title="Sửa"
                          aria-label="Sửa"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                      )}
                      {onDelete && (
                        <button
                          type="button"
                          onClick={() => onDelete(item)}
                          className="p-1.5 rounded-[4px] text-[#4F616A] hover:text-[#C83E2B] hover:bg-red-50 transition-colors cursor-pointer"
                          title="Xóa"
                          aria-label="Xóa"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      ) : (
        <p className="text-[14px] text-[#4F616A]">
          {emptyText || `Chưa có thông tin ${title.toLowerCase()}.`}
        </p>
      )}
    </SectionCard>
  );
};
