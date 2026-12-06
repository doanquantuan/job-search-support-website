import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  X,
  Building2,
  CheckCircle2,
  Send,
  FileText,
  AlertCircle,
  LogIn,
  UploadCloud,
  FileUp,
  Loader2,
  DollarSign,
  MapPin,
  Briefcase,
  Calendar,
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { applicationApi } from '@/features/job/services/applicationApi';
import { cvService } from '@/features/profile/services/cv.service';
import { SelectDropdown } from '@/components/common/SelectDropdown';

/**
 * Modal nộp hồ sơ ứng tuyển (Apply Job Modal) — đồng bộ hệ thống thiết kế Jobloria.
 */
export const ApplyJobModal = ({ job, company, isOpen, onClose, onApplySuccess }) => {
  const { user, isAuthenticated } = useAuthStore();

  const [applied, setApplied] = useState(false);
  const [note, setNote] = useState('');

  const [cvMode, setCvMode] = useState('SAVED');
  const [selectedCvId, setSelectedCvId] = useState('');
  const [cvList, setCvList] = useState([]);
  const [loadingCvs, setLoadingCvs] = useState(false);

  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    setApplied(false);
    setErrorMessage('');
    setNote('');
    setSelectedFile(null);
    setUploadProgress(0);
    setCvMode('SAVED');

    if (isAuthenticated) {
      setLoadingCvs(true);
      cvService
        .getCvs()
        .then((data) => {
          const list = Array.isArray(data) ? data : [];
          setCvList(list);
          if (list.length > 0) {
            setSelectedCvId(list[0].id || list[0].cvId);
          }
        })
        .catch((err) => {
          console.warn('Không thể tải danh sách CV:', err.message);
          setCvList([]);
        })
        .finally(() => {
          setLoadingCvs(false);
        });
    }
  }, [isOpen, user, isAuthenticated]);

  if (!isOpen || !job) return null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage('Kích thước tập tin CV không được vượt quá 5MB.');
      return;
    }

    const ext = file.name.split('.').pop().toLowerCase();
    if (!['pdf', 'doc', 'docx'].includes(ext)) {
      setErrorMessage('Chỉ chấp nhận tập tin định dạng PDF, DOC hoặc DOCX.');
      return;
    }

    setErrorMessage('');
    setSelectedFile(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) return;

    setIsSubmitting(true);
    setErrorMessage('');

    try {
      let finalCvId = null;
      let finalCvUrl = null;
      let finalCvTitle = null;

      if (cvMode === 'UPLOAD') {
        if (!selectedFile) {
          setErrorMessage('Vui lòng chọn tập tin CV từ máy tính của bạn.');
          setIsSubmitting(false);
          return;
        }

        const uploadRes = await cvService.uploadCv(
          selectedFile,
          selectedFile.name.replace(/\.[^/.]+$/, ''),
          (percent) => setUploadProgress(percent),
        );

        finalCvId = uploadRes?.cvId || uploadRes?.id;
        finalCvUrl = uploadRes?.fileUrl;
        finalCvTitle = uploadRes?.title || selectedFile.name;
      } else {
        const chosenCv = cvList.find((c) => (c.id || c.cvId) === selectedCvId);
        if (!chosenCv && cvList.length > 0) {
          setErrorMessage('Vui lòng chọn một CV để nộp hồ sơ.');
          setIsSubmitting(false);
          return;
        }
        finalCvId = selectedCvId || undefined;
        finalCvUrl = chosenCv?.fileUrl || undefined;
        finalCvTitle = chosenCv?.title || undefined;
      }

      await applicationApi.applyJob({
        jobId: job.id || job.jobId,
        cvId: finalCvId || undefined,
        cvUrl: finalCvUrl || undefined,
        cvTitle: finalCvTitle || undefined,
        coverLetter: note.trim() || undefined,
        jobTitle: job.title,
      });

      setApplied(true);
      if (onApplySuccess) {
        onApplySuccess(job.title);
      }
    } catch (err) {
      console.error('Lỗi khi nộp hồ sơ ứng tuyển:', err);
      const msg =
        err?.response?.data?.message ||
        err.message ||
        'Không thể nộp đơn ứng tuyển lúc này. Vui lòng thử lại sau.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
      setUploadProgress(0);
    }
  };

  const cvOptions = cvList.map((cv) => ({
    value: cv.id || cv.cvId,
    label: `${cv.title || 'CV đã tải lên'}${cv.isDefault ? ' (Mặc định)' : ''}`,
  }));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#00222C]/55 backdrop-blur-xs font-sans"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-[4px] border border-[#D5E2E7] shadow-float max-w-2xl w-full max-h-[90vh] overflow-y-auto flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#D5E2E7] bg-[#EFF6F8] flex items-start justify-between gap-4 sticky top-0 z-10">
          <div className="min-w-0">
            <p className="text-[12px] font-medium text-[#6A7C85]">Ứng tuyển vị trí</p>
            <h3 className="text-[18px] leading-[24px] font-semibold text-[#152329] tracking-tight mt-0.5">
              {job.title}
            </h3>
            <p className="text-[13px] text-[#465860] flex items-center gap-1.5 mt-1">
              <Building2 className="w-3.5 h-3.5 text-[#005F78] shrink-0" />
              <span className="truncate">
                {company?.name || job.companyName || 'Doanh nghiệp tuyển dụng'}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-1.5 rounded-[4px] text-[#6A7C85] hover:text-[#152329] hover:bg-white border border-transparent hover:border-[#D5E2E7] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 flex-1">
          {/* Thông tin tóm tắt tin tuyển dụng — dòng metadata nội tuyến đồng bộ JobDetailPage */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pb-4 border-b border-[#E5E9F0] text-[13px] text-[#465860]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#D98218] tabular-nums">
              <DollarSign className="w-4 h-4 text-[#D98218] shrink-0" />
              <span>{job.salary || 'Thỏa thuận'}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#6A7C85] shrink-0" />
              <span className="font-medium text-[#152329]">
                {job.province || job.location || 'Toàn quốc'}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Briefcase className="w-4 h-4 text-[#6A7C85] shrink-0" />
              <span>{job.experience || 'Không yêu cầu'}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Calendar className="w-4 h-4 text-[#6A7C85] shrink-0" />
              <span>
                Hạn nộp:{' '}
                <strong className="font-medium text-[#152329]">
                  {job.deadline || 'Đang tuyển'}
                </strong>
              </span>
            </span>
          </div>

          {!applied ? (
            !isAuthenticated ? (
              <div className="p-6 rounded-[4px] bg-[#F7FAFB] border border-[#D5E2E7] text-center space-y-4">
                <div className="w-12 h-12 rounded-[4px] bg-[#E5F2F6] text-[#005F78] flex items-center justify-center mx-auto">
                  <LogIn className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-semibold text-[16px] text-[#152329]">
                    Vui lòng đăng nhập để ứng tuyển
                  </h4>
                  <p className="text-[13px] text-[#465860] mt-1 max-w-sm mx-auto">
                    Đăng nhập giúp nhà tuyển dụng dễ dàng xem hồ sơ, CV và liên hệ phỏng vấn trực tiếp với bạn.
                  </p>
                </div>
                <div className="pt-1">
                  <Link
                    to="/login"
                    className="h-10 px-6 rounded-[4px] bg-[#D98218] hover:bg-[#BF6F0E] text-white font-semibold text-[14px] inline-flex items-center justify-center transition-colors"
                  >
                    Đăng nhập ngay
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {errorMessage && (
                  <div className="p-3 rounded-[4px] bg-[#F7FAFB] border border-[#E5E9F0] border-l-[3px] border-l-[#C83E2B] text-[#C83E2B] text-[13px] flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {/* CV Selection */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[13px] font-semibold text-[#152329]">
                      CV ứng tuyển <span className="text-[#C83E2B]">*</span>
                    </label>
                    {cvMode === 'SAVED' && (
                      <Link
                        to="/cvs"
                        target="_blank"
                        className="text-[12px] text-[#005F78] hover:text-[#D98218] font-semibold hover:underline"
                      >
                        + Quản lý CV
                      </Link>
                    )}
                  </div>

                  {/* Tab chuyển đổi phương thức CV */}
                  <div className="grid grid-cols-2 gap-2 p-1 bg-[#F7FAFB] rounded-[4px] border border-[#D5E2E7]">
                    <button
                      type="button"
                      onClick={() => {
                        setCvMode('SAVED');
                        setErrorMessage('');
                      }}
                      className={`h-9 rounded-[4px] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        cvMode === 'SAVED'
                          ? 'bg-[#005F78] text-white'
                          : 'text-[#465860] hover:bg-white hover:text-[#152329]'
                      }`}
                    >
                      <FileText className="w-4 h-4" />
                      <span>CV đã lưu ({cvList.length})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setCvMode('UPLOAD');
                        setErrorMessage('');
                      }}
                      className={`h-9 rounded-[4px] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        cvMode === 'UPLOAD'
                          ? 'bg-[#005F78] text-white'
                          : 'text-[#465860] hover:bg-white hover:text-[#152329]'
                      }`}
                    >
                      <FileUp className="w-4 h-4" />
                      <span>Tải lên từ máy tính</span>
                    </button>
                  </div>

                  {/* Phương thức 1: Chọn từ danh sách đã có bằng SelectDropdown */}
                  {cvMode === 'SAVED' && (
                    <div>
                      {loadingCvs ? (
                        <div className="h-10 flex items-center justify-center bg-[#F7FAFB] border border-[#D5E2E7] rounded-[4px] text-[13px] text-[#6A7C85] gap-2">
                          <Loader2 className="w-4 h-4 animate-spin text-[#005F78]" />
                          <span>Đang tải danh sách CV...</span>
                        </div>
                      ) : cvList.length > 0 ? (
                        <SelectDropdown
                          value={selectedCvId}
                          onChange={setSelectedCvId}
                          options={cvOptions}
                          placeholder="Chọn CV đã lưu"
                          icon={FileText}
                          buttonClassName="w-full"
                          menuWidthClass="w-full"
                          ariaLabel="Chọn CV ứng tuyển"
                        />
                      ) : (
                        <div className="p-3.5 rounded-[4px] bg-[#F7FAFB] border border-[#E5E9F0] border-l-[3px] border-l-[#D98218] text-[13px] text-[#152329] flex flex-wrap items-center justify-between gap-2">
                          <span>Bạn chưa có CV nào trong hồ sơ.</span>
                          <button
                            type="button"
                            onClick={() => setCvMode('UPLOAD')}
                            className="h-8 px-3 rounded-[4px] bg-[#D98218] hover:bg-[#BF6F0E] text-white text-[12px] font-semibold transition-colors cursor-pointer"
                          >
                            Tải CV từ máy lên ngay
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Phương thức 2: Tải lên trực tiếp từ máy tính */}
                  {cvMode === 'UPLOAD' && (
                    <div>
                      {!selectedFile ? (
                        <label className="border-2 border-dashed border-[#D5E2E7] hover:border-[#005F78] bg-[#F7FAFB] hover:bg-[#EFF6F8]/60 rounded-[4px] p-6 flex flex-col items-center justify-center cursor-pointer transition-colors group">
                          <UploadCloud className="w-8 h-8 text-[#6A7C85] group-hover:text-[#005F78] transition-colors mb-2" />
                          <p className="text-[14px] font-semibold text-[#152329] group-hover:text-[#005F78]">
                            Bấm để chọn file CV từ máy tính
                          </p>
                          <p className="text-[12px] text-[#6A7C85] mt-1">
                            Hỗ trợ PDF, DOC, DOCX (Dung lượng tối đa 5MB)
                          </p>
                          <input
                            type="file"
                            accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                            className="hidden"
                            onChange={handleFileChange}
                          />
                        </label>
                      ) : (
                        <div className="flex items-center justify-between p-3.5 rounded-[4px] bg-[#EFF6F8] border border-[#B8D7E2]">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-[4px] bg-white border border-[#D5E2E7] text-[#005F78] flex items-center justify-center shrink-0">
                              <FileText className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-[13px] font-semibold text-[#152329] truncate max-w-xs sm:max-w-md">
                                {selectedFile.name}
                              </p>
                              <p className="text-[12px] text-[#6A7C85]">
                                {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB · Sẵn sàng tải lên
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedFile(null)}
                            className="p-1.5 rounded-[4px] text-[#6A7C85] hover:text-[#C83E2B] hover:bg-red-50 transition-colors cursor-pointer"
                            title="Chọn file khác"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Cover Letter / Note */}
                <div className="space-y-1.5">
                  <label className="block text-[13px] font-semibold text-[#152329]">
                    Thư giới thiệu bản thân (Cover letter)
                  </label>
                  <textarea
                    rows={3}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Giới thiệu ngắn gọn lý do bạn phù hợp với vị trí này..."
                    className="w-full p-3 rounded-[4px] border border-[#D5E2E7] bg-white text-[14px] text-[#152329] placeholder:text-[#6A7C85] leading-relaxed focus:outline-none focus:border-[#005F78]"
                  />
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#E5E9F0]">
                  <button
                    type="button"
                    onClick={onClose}
                    className="h-10 px-4 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] hover:text-[#005F78] text-[14px] font-medium text-[#465860] transition-colors cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="h-10 px-6 rounded-[4px] bg-[#D98218] hover:bg-[#BF6F0E] disabled:opacity-50 text-white font-semibold text-[14px] inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>
                          {uploadProgress > 0 ? `Đang tải CV (${uploadProgress}%)...` : 'Đang gửi...'}
                        </span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>Nộp hồ sơ ứng tuyển</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )
          ) : (
            <div className="text-center py-8 space-y-4">
              <div className="w-12 h-12 rounded-[4px] bg-[#F7FAFB] border border-[#D5E2E7] text-[#1E7B44] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h4 className="text-[18px] font-semibold text-[#152329]">
                  Ứng tuyển thành công!
                </h4>
                <p className="text-[14px] text-[#465860] max-w-sm mx-auto">
                  Hồ sơ ứng tuyển của bạn đã được gửi trực tiếp đến nhà tuyển dụng. Bạn có thể theo dõi tiến độ xét duyệt tại mục Đơn của tôi.
                </p>
              </div>

              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-10 px-5 rounded-[4px] bg-[#005F78] hover:bg-[#004457] text-white font-semibold text-[14px] transition-colors cursor-pointer"
                >
                  Hoàn tất
                </button>
                <Link
                  to="/my-applications"
                  onClick={onClose}
                  className="h-10 px-5 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] text-[#152329] hover:text-[#005F78] font-semibold text-[14px] inline-flex items-center transition-colors"
                >
                  Xem các đơn đã nộp
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const JobDetailModal = ApplyJobModal;
export default ApplyJobModal;
