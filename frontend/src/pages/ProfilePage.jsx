import React from "react";
import { Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import { RefreshCw, AlertCircle } from "lucide-react";
import { fadeInDown, slideInLeft, shakeIn } from "@/lib/motionVariants";
import { useAuthStore } from "@/store/useAuthStore";
import { useProfile } from "../features/profile/hooks/useProfile";
import { JobSeekerProfile } from "../features/profile/components/JobSeekerProfile";
import { JobSeekerAccountLayout } from "@/components/common/JobSeekerAccountLayout";
import { Toast } from "../components/common/Toast";

export const ProfilePage = () => {
  const user = useAuthStore((state) => state.user);
  const {
    loading,
    error,
    toast,
    setToast,
    refetch,

    // Job Seeker
    basicInfo,
    educations,
    experiences,
    projects,
    certificates,
    awards,
    skills,
    careerPreference,

    // Actions
    handleUpdateBasicInfo,
    handleUpdateJobSearchStatus,
    handleUploadAvatar,
    handleDeleteAvatar,
    handleCreateEducation,
    handleUpdateEducation,
    handleDeleteEducation,
    handleCreateExperience,
    handleUpdateExperience,
    handleDeleteExperience,
    handleCreateProject,
    handleUpdateProject,
    handleDeleteProject,
    handleCreateCertificate,
    handleUpdateCertificate,
    handleDeleteCertificate,
    handleCreateAward,
    handleUpdateAward,
    handleDeleteAward,
    handleUpdateSkills,
    handleSaveCareerPreference,
  } = useProfile();

  if (user?.role === "RECRUITER") {
    return <Navigate to="/recruiter/company" replace />;
  }

  return (
    <>
      <Toast toast={toast} onClose={() => setToast(null)} />
      <JobSeekerAccountLayout profileData={basicInfo}>
        {/* Loading State: Skeleton */}
        {loading && (
          <div className="space-y-5">
            <div className="bg-white border border-[#D5E2E7] rounded-[4px] p-6 flex flex-col sm:flex-row items-center gap-5">
              <div className="w-20 h-20 rounded-full bg-[#EFF6F8]" />
              <div className="space-y-2.5 flex-1 w-full">
                <div className="h-5 w-48 bg-[#EFF6F8] rounded-[4px]" />
                <div className="h-4 w-32 bg-[#F4F7F9] rounded-[4px]" />
              </div>
            </div>

            <div className="h-80 w-full bg-white border border-[#D5E2E7] rounded-[4px]" />
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <motion.div
            variants={shakeIn}
            initial="hidden"
            animate="visible"
            className="bg-white border border-red-200 rounded-[4px] p-8 text-center max-w-md mx-auto my-10"
          >
            <div className="w-12 h-12 rounded-[4px] bg-red-50 text-[#C83E2B] flex items-center justify-center mx-auto mb-3">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="font-semibold text-[#152329] text-[16px] mb-1">Không thể tải hồ sơ</h3>
            <p className="text-[13px] text-[#4F616A] mb-5">{error}</p>
            <button
              type="button"
              onClick={refetch}
              className="h-9 px-4 rounded-[4px] bg-[#005F78] hover:bg-[#004457] text-white text-[13px] font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Thử lại
            </button>
          </motion.div>
        )}

        {/* Loaded Profile Content */}
        {!loading && !error && (
          <JobSeekerProfile
            basicInfo={basicInfo}
            educations={educations}
            experiences={experiences}
            projects={projects}
            certificates={certificates}
            awards={awards}
            skills={skills}
            careerPreference={careerPreference}
            actions={{
              handleUpdateBasicInfo,
              handleUpdateJobSearchStatus,
              handleUploadAvatar,
              handleDeleteAvatar,
              handleCreateEducation,
              handleUpdateEducation,
              handleDeleteEducation,
              handleCreateExperience,
              handleUpdateExperience,
              handleDeleteExperience,
              handleCreateProject,
              handleUpdateProject,
              handleDeleteProject,
              handleCreateCertificate,
              handleUpdateCertificate,
              handleDeleteCertificate,
              handleCreateAward,
              handleUpdateAward,
              handleDeleteAward,
              handleUpdateSkills,
              handleSaveCareerPreference,
            }}
          />
        )}
      </JobSeekerAccountLayout>
    </>
  );
};

export default ProfilePage;
