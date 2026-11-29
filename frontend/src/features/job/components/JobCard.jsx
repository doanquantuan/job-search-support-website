import React from "react";
import { useJobStore } from "@/store/useJobStore";
import { JobCard as BaseJobCard } from "@/components/ui/JobCard";

export const JobCard = ({ job, applicationStatus = null, onSelect, className = "" }) => {
  const { savedJobIds, toggleSaveJob } = useJobStore();
  const realId = job?.id || job?.jobId;
  const isSaved = savedJobIds.includes(realId);

  return (
    <BaseJobCard
      job={job}
      isSaved={isSaved}
      applicationStatus={applicationStatus}
      onToggleSave={toggleSaveJob}
      onSelect={onSelect}
      className={className}
    />
  );
};

export default JobCard;
