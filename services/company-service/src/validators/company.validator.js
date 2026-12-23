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

// Express provides one value as a string and repeated query keys as an array.
const queryList = (schema) => z.union([schema, z.array(schema)])
  .transform((values) => Array.isArray(values) ? values : [values])
  .optional();

// Schema truy vấn danh sách công ty (search, filter, pagination)
const getCompaniesQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
  search: z.string().trim().optional(),
  province: z.string().trim().optional(),
  location: z.string().trim().optional(),
  industry: z.string().trim().optional(),
  industries: queryList(z.string().refine((value) => Boolean(value.trim()), 'Lĩnh vực hoạt động không hợp lệ')),
  size: companySizeEnum.optional(),
  sizes: queryList(companySizeEnum),
  companySize: companySizeEnum.optional(),
  verificationStatus: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'ADDITIONAL_INFO_REQUIRED', 'ALL']).optional(),
  sortBy: z.enum(['createdAt', 'companyName', 'name', 'views', 'default']).default('default'),
  order: z.enum(['asc', 'desc']).default('desc'),
});

export {
  getCompaniesQuerySchema,
  companySizeEnum,
  registerVerificationSchema,
  updateVerificationSchema,
  updateCompanyProfileSchema,
};
