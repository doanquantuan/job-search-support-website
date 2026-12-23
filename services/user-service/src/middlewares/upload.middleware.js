import { extname } from 'node:path';
import {
  createSingleImageUpload,
  createSingleDocumentUpload,
  TEMP_UPLOAD_DIR,
} from '#shared/middlewares/upload.middleware.js';
import { BadRequestError } from '#shared/utils/errors.util.js';

const CV_MIME_TYPES = new Map([
  ['.pdf', 'application/pdf'],
  ['.doc', 'application/msword'],
  ['.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
]);

/**
 * Upload single image (avatar/image/file)
 */
const uploadSingleImage = (preferredField = 'avatar') =>
  createSingleImageUpload(preferredField, {
    sizeErrorMessage: 'Kích thước ảnh tối đa là 5MB',
  });

/**
 * Upload single CV (cv/file/resume)
 */
const uploadSingleCv = (preferredField = 'cv') =>
  createSingleDocumentUpload(preferredField, {
    fileFilter: (_req, file, callback) => {
      const mimeType = CV_MIME_TYPES.get(extname(file.originalname).toLowerCase());
      if (mimeType && file.mimetype === mimeType) return callback(null, true);
      return callback(new BadRequestError('Định dạng CV không hợp lệ. Chỉ chấp nhận PDF, DOC và DOCX.'));
    },
    sizeErrorMessage: 'Kích thước file CV tối đa là 10MB',
  });

export {
  uploadSingleImage,
  uploadSingleCv,
  TEMP_UPLOAD_DIR,
};
