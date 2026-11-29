import React from "react";
import { useJobStore } from "@/store/useJobStore";
import { Pagination } from "@/components/ui";

export const JobPagination = () => {
  const { currentPage, totalPages, setCurrentPage, totalCount, pageSize = 12 } =
    useJobStore();

  return (
    <Pagination
      page={currentPage}
      totalPages={totalPages}
      totalItems={totalCount}
      pageSize={pageSize}
      itemLabel="việc"
      onPageChange={(page) => {
        setCurrentPage(page);
        window.scrollTo({ top: 180, behavior: "smooth" });
      }}
    />
  );
};

export default JobPagination;
