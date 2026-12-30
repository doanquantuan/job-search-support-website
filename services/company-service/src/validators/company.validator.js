import { z } from 'zod';

const companySizeEnum = z.enum([
  'SIZE_1_50',
  'SIZE_51_200',
  'SIZE_201_500',
  'SIZE_501_1000',
  'SIZE_1001_5000',
], {
  message: 'Quy mô công ty không hợp lệ',
});

// Đăng ký xác thực doanh nghiệp
const registerVerificationSchema = z.object({
  companyName: z.string({ required_error: 'Tên công ty là bắt buộc' })
    .trim()
    .min(2, 'Tên công ty phải có ít nhất 2 ký tự')
    .max(255, 'Tên công ty không được vượt quá 255 ký tự'),

  taxCode: z.string({ required_error: 'Mã số thuế là bắt buộc' })
    .trim()
    .regex(/^[0-9]{10}(-[0-9]{3})?$/, 'Mã số thuế không đúng định dạng (10 số hoặc 10 số kèm 3 số chi nhánh, vd: 0101234567 hoặc 0101234567-001)'),

  companySize: companySizeEnum.default('SIZE_1_50'),

  industry: z.string({ required_error: 'Lĩnh vực hoạt động là bắt buộc' })
    .trim()
    .min(2, 'Lĩnh vực hoạt động phải có ít nhất 2 ký tự'),

  description: z.string().optional(),
  website: z.string().url('Địa chỉ website không hợp lệ').optional().or(z.literal('')),
  email: z.string().email('Email liên hệ không hợp lệ'),
  phone: z.string().regex(/^[0-9+() -]{9,15}$/, 'Số điện thoại liên hệ không hợp lệ'),

  province: z.string({ required_error: 'Tỉnh/Thành phố là bắt buộc' }).trim().min(2, 'Tên tỉnh/thành phố không hợp lệ'),
  address: z.string({ required_error: 'Địa chỉ chi tiết là bắt buộc' }).trim().min(2, 'Địa chỉ không được để trống'),
});

// Cập nhật hồ sơ xác thực
const updateVerificationSchema = z.object({
  companyName: z.string()
    .trim()
    .min(2, 'Tên công ty phải có ít nhất 2 ký tự')
    .max(255, 'Tên công ty không được vượt quá 255 ký tự')
    .optional(),

  taxCode: z.string()
    .trim()
    .regex(/^[0-9]{10}(-[0-9]{3})?$/, 'Mã số thuế không đúng định dạng')
    .optional(),

  companySize: companySizeEnum.optional(),

  industry: z.string()
    .trim()
    .min(2, 'Lĩnh vực hoạt động phải có ít nhất 2 ký tự')
    .optional(),

  description: z.string().optional(),
  website: z.string().url('Địa chỉ website không hợp lệ').optional().or(z.literal('')),
  email: z.string().email('Email liên hệ không hợp lệ').optional(),
  phone: z.string().regex(/^[0-9+() -]{9,15}$/, 'Số điện thoại liên hệ không hợp lệ').optional(),

  province: z.string().trim().min(2, 'Tên tỉnh/thành phố không hợp lệ').optional(),
  address: z.string().trim().min(2, 'Địa chỉ không được để trống').optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: 'Vui lòng cung cấp ít nhất một trường cần cập nhật' }
);

// Cập nhật thông tin doanh nghiệp (Profile hiển thị)
const updateCompanyProfileSchema = z.object({
  companyName: z.string()
    .trim()
    .min(2, 'Tên công ty phải có ít nhất 2 ký tự')
    .max(255, 'Tên công ty không được vượt quá 255 ký tự')
    .optional(),

  companySize: companySizeEnum.optional(),

  industry: z.string()
    .trim()
    .min(2, 'Lĩnh vực hoạt động phải có ít nhất 2 ký tự')
    .optional(),

  description: z.string().optional(),
  website: z.string().url('Địa chỉ website không hợp lệ').optional().or(z.literal('')),
  email: z.string().email('Email liên hệ không hợp lệ').optional(),
  phone: z.string().regex(/^[0-9+() -]{9,15}$/, 'Số điện thoại liên hệ không hợp lệ').optional(),

  province: z.string().trim().min(2, 'Tên tỉnh/thành phố không hợp lệ').optional(),
  address: z.string().trim().min(2, 'Địa chỉ không được để trống').optional(),
  foundedYear: z
    .preprocess((val) => {
      if (val === undefined || val === null || val === '') return null;
      const num = Number(val);
      return isNaN(num) ? val : num;
    }, z.number().int('Năm thành lập phải là số nguyên').min(1800, 'Năm thành lập không hợp lệ').max(new Date().getFullYear(), 'Năm thành lập không thể lớn hơn năm hiện tại').nullable())
    .optional(),
  founded: z
    .preprocess((val) => {
      if (val === undefined || val === null || val === '') return null;
      const num = Number(val);
      return isNaN(num) ? val : num;
    }, z.number().int().min(1800).max(new Date().getFullYear()).nullable())
    .optional(),
  workingDays: z.string().trim().max(255).optional(),
  retainedEnvironments: z
    .preprocess((val) => {
      if (val === undefined || val === null || val === '') return undefined;
      if (Array.isArray(val)) return val;
      if (typeof val === 'string') {
        try {
          const parsed = JSON.parse(val);
          return Array.isArray(parsed) ? parsed : val;
        } catch {
          return val;
        }
      }
      return val;
    }, z.array(z.string()).max(10, 'Tối đa 10 ảnh môi trường làm việc'))
    .optional(),
});

const parseStringArray = (maxItems = 10) =>
  z
    .preprocess((val) => {
      if (val === undefined || val === null || val === '') return undefined;
      const items = Array.isArray(val)
        ? val
        : String(val)
            .split(',')
            .map((item) => item.trim());
      const cleaned = [...new Set(items.map((item) => String(item).trim()).filter(Boolean))];
      return cleaned.length > 0 ? cleaned : undefined;
    }, z.array(z.string().trim().min(1).max(100)).max(maxItems))
    .optional();

const parseSizeArray = z
  .preprocess((val) => {
    if (val === undefined || val === null || val === '') return undefined;
    const items = Array.isArray(val)
      ? val
      : String(val)
          .split(',')
          .map((item) => item.trim());
    const cleaned = [...new Set(items.map((item) => String(item).trim()).filter(Boolean))];
    return cleaned.length > 0 ? cleaned : undefined;
  }, z.array(companySizeEnum).max(5))
  .optional();

const baseCompanyQueryFields = {
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
  search: z.string().trim().max(120).optional(),
  keyword: z.string().trim().max(120).optional(),
  province: z.string().trim().max(100).optional(),
  location: z.string().trim().max(100).optional(),
  industry: z.string().trim().max(100).optional(),
  industries: parseStringArray(10),
  industryGroup: z.string().trim().max(100).optional(),
  size: companySizeEnum.optional(),
  companySize: companySizeEnum.optional(),
  sizes: parseSizeArray,
  sortBy: z
    .enum(['createdAt', 'newest', 'companyName', 'name', 'views', 'jobs', 'default'])
    .default('default'),
  order: z.enum(['asc', 'desc']).default('desc'),
};

// Schema truy vấn danh sách công ty công khai (ép APPROVED ở tầng service, không nhận verificationStatus)
const getPublicCompaniesQuerySchema = z.object(baseCompanyQueryFields);

// Schema truy vấn danh sách công ty cho Admin (hỗ trợ lọc mọi trạng thái & đếm stats)
const getAdminCompaniesQuerySchema = z.object({
  ...baseCompanyQueryFields,
  verificationStatus: z
    .enum(['PENDING', 'APPROVED', 'REJECTED', 'ADDITIONAL_INFO_REQUIRED', 'ALL'])
    .default('ALL'),
});

// Schema gợi ý tên công ty (autocomplete)
const suggestCompaniesQuerySchema = z.object({
  q: z.string().trim().min(1, 'Vui lòng nhập từ khóa gợi ý').max(100),
  limit: z.coerce.number().int().min(1).max(10).default(5),
});

// Alias giữ tương thích cho các import cũ
const getCompaniesQuerySchema = getPublicCompaniesQuerySchema;

export {
  getCompaniesQuerySchema,
  getPublicCompaniesQuerySchema,
  getAdminCompaniesQuerySchema,
  suggestCompaniesQuerySchema,
  companySizeEnum,
  registerVerificationSchema,
  updateVerificationSchema,
  updateCompanyProfileSchema,
};
