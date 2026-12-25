import { apiClient } from '@/lib/apiClient';

// Helper chuẩn hóa dữ liệu công ty từ backend API thật
export const formatCompanyData = (raw) => {
  if (!raw) return null;
  const id = raw.companyId || raw.id;
  const name = raw.companyName || raw.name || 'Doanh nghiệp';
  const province = raw.province || raw.location || 'Chưa cập nhật';
  const address = raw.address || province;
  const rawSize = raw.companySize || raw.size;
  const sizeLabelMap = {
    SIZE_1_50: '1 - 50 nhân viên',
    SIZE_51_200: '51 - 200 nhân viên',
    SIZE_201_500: '201 - 500 nhân viên',
    SIZE_501_1000: '501 - 1.000 nhân viên',
    SIZE_1001_5000: '1.000+ nhân viên',
  };
  const size = sizeLabelMap[rawSize] || rawSize || '50+ nhân viên';
  const industry = raw.industry || 'Công nghệ thông tin';
  const isVerified = raw.verificationStatus === 'APPROVED';
  const isFeatured = Boolean(raw.isFeatured);
  const environmentImages = Array.isArray(raw.environmentImages)
    ? raw.environmentImages
    : (Array.isArray(raw.cultureGallery) ? raw.cultureGallery : []);

  return {
    id,
    companyId: id,
    name,
    companyName: name,
    logo: raw.logo || null,
    industry,
    size,
    companySize: rawSize,
    sizeRange: raw.sizeRange || rawSize,
    description: raw.description || 'Công ty hiện chưa cập nhật phần giới thiệu chi tiết.',
    location: province,
    province,
    address,
    website: raw.website || null,
    email: raw.email || null,
    phone: raw.phone || null,
    taxCode: raw.taxCode || null,
    verificationStatus: raw.verificationStatus || 'NOT_REGISTERED',
    isVerified,
    isFeatured,
    viewCount: typeof raw.viewCount === 'number' ? raw.viewCount : 0,
    activeJobsCount: typeof raw.activeJobsCount === 'number' ? raw.activeJobsCount : (raw.jobs ? raw.jobs.length : 0),
    tags: raw.tags && Array.isArray(raw.tags) && raw.tags.length > 0
      ? raw.tags
      : [industry, province].filter(Boolean),
    coverImage: raw.coverImage || environmentImages[0] || null,
    workingDays: raw.workingDays || 'Thứ 2 - Thứ 6',
    companyType: raw.companyType || 'Doanh nghiệp',
    founded: raw.foundedYear ? String(raw.foundedYear) : (raw.founded ? String(raw.founded) : null),
    foundedYear: raw.foundedYear || (raw.founded ? parseInt(raw.founded, 10) : null),
    keySkills: raw.keySkills || [],
    benefits: raw.benefits || [],
    jobs: raw.jobs || [],
    reviews: raw.reviews || [],
    environmentImages,
    cultureGallery: environmentImages,
  };
};

export const companyApi = {
  async getCompanyFilters(signal) {
    const response = await apiClient.get('/companies/filters', { signal });
    return response.data.data;
  },

  // Lấy danh sách công ty từ backend API thật với tìm kiếm, lọc mảng & phân trang
  async getCompanies({
    search = '',
    location = '',
    industry = [],
    size = [],
    industryGroup = '',
    sortBy = 'default',
    order,
    page = 1,
    limit = 6,
    signal,
    throwOnError = false,
  } = {}) {
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      if (search && search.trim()) params.set('search', search.trim());
      if (location && location !== 'all') params.set('location', location);

      const industryList = Array.isArray(industry)
        ? industry.filter(Boolean)
        : industry
          ? [industry]
          : [];
      industryList.forEach((value) => params.append('industries', value));

      if (industryGroup && industryGroup !== 'all' && industryGroup !== 'most_viewed') {
        params.set('industryGroup', industryGroup);
      }

      const sizeList = Array.isArray(size) ? size.filter(Boolean) : size ? [size] : [];
      sizeList.forEach((value) => params.append('sizes', value));

      if (sortBy && sortBy !== 'default') {
        params.set('sortBy', sortBy);
        if ((sortBy === 'name' || sortBy === 'companyName') && !order) {
          params.set('order', 'asc');
        }
      }
      if (order) {
        params.set('order', order);
      }

      const response = await apiClient.get('/companies', { params, signal });
      const responseData = response.data?.data || response.data;
      const rawList = Array.isArray(responseData)
        ? responseData
        : responseData.companies || responseData.data || [];
      const pagination = responseData.pagination || {
        total: rawList.length,
        page,
        limit,
        totalPages: Math.ceil(rawList.length / limit) || 1,
      };

      return {
        data: rawList.map(formatCompanyData),
        pagination,
      };
    } catch (err) {
      if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') {
        throw err;
      }
      console.error('Lỗi khi tải danh sách công ty từ API:', err.message);
      if (throwOnError) {
        throw err;
      }
      return {
        data: [],
        pagination: { total: 0, page: 1, limit, totalPages: 1 },
      };
    }
  },

  // Gợi ý nhanh tên công ty (Autocomplete)
  async suggestCompanies(q, limit = 5, signal) {
    const trimmed = String(q || '').trim();
    if (!trimmed) return [];
    try {
      const response = await apiClient.get('/companies/suggest', {
        params: { q: trimmed, limit },
        signal,
      });
      const data = response.data?.data;
      return Array.isArray(data) ? data : [];
    } catch (err) {
      if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') {
        throw err;
      }
      return [];
    }
  },

  // Lấy chi tiết 1 công ty theo ID từ backend API thật
  async getCompanyById(id) {
    try {
      const response = await apiClient.get('/companies/' + id);
      const raw = response.data?.data || response.data;
      return formatCompanyData(raw);
    } catch (err) {
      console.error('Lỗi khi tải chi tiết công ty từ API:', err.message);
      throw err;
    }
  },

  // Ghi nhận lượt xem thực tế cho hồ sơ công ty (chống spam trong cùng phiên trình duyệt)
  async recordCompanyView(id) {
    if (!id) return null;
    const sessionKey = `viewed_company_${id}`;
    try {
      if (sessionStorage.getItem(sessionKey)) {
        return null;
      }
      sessionStorage.setItem(sessionKey, '1');
    } catch {
      // Bỏ qua nếu trình duyệt chặn sessionStorage
    }
    try {
      const response = await apiClient.post(`/companies/${id}/view`);
      return response.data?.data || response.data;
    } catch {
      return null;
    }
  },

  // Lấy các công ty khác (loại trừ ID hiện tại)
  async getSimilarCompanies(currentId, limit = 3) {
    try {
      const res = await this.getCompanies({ page: 1, limit: limit + 1 });
      return (res.data || []).filter((c) => c.id !== currentId).slice(0, limit);
    } catch {
      return [];
    }
  },

  // =========================================================
  // Dành cho Người tìm việc (Job Seeker - Theo dõi công ty)
  // =========================================================

  // Theo dõi một công ty
  async followCompany(companyId) {
    const response = await apiClient.post(`/companies/${companyId}/follow`);
    return response.data?.data || response.data;
  },

  // Hủy theo dõi một công ty
  async unfollowCompany(companyId) {
    const response = await apiClient.delete(`/companies/${companyId}/follow`);
    return response.data?.data || response.data;
  },

  // Kiểm tra trạng thái theo dõi
  async getFollowStatus(companyId) {
    if (!companyId) return { isFollowing: false };
    try {
      const response = await apiClient.get(`/companies/${companyId}/follow-status`);
      return response.data?.data || response.data || { isFollowing: false };
    } catch {
      return { isFollowing: false };
    }
  },

  // Lấy danh sách các công ty đang theo dõi của người dùng hiện tại
  async getFollowingCompanies(params = {}) {
    try {
      const response = await apiClient.get('/companies/following/me', { params });
      const resData = response.data?.data || response.data;
      const rawList = Array.isArray(resData)
        ? resData
        : (resData?.data || resData?.companies || resData?.items || []);
      const formatted = rawList.map(formatCompanyData);
      return {
        ...resData,
        data: formatted,
        companies: formatted,
        items: formatted,
      };
    } catch (err) {
      console.warn('[companyApi] Lỗi getFollowingCompanies:', err.message);
      return {
        data: [],
        companies: [],
        items: [],
        pagination: { total: 0, page: 1, limit: params.limit || 10, totalPages: 1 },
      };
    }
  },

  // =========================================================
  // Dành riêng cho Nhà tuyển dụng (Recruiter Portal)
  // =========================================================

  // 1. Lấy trạng thái xác thực doanh nghiệp (UC30)
  async getVerificationStatus() {
    try {
      const response = await apiClient.get('/companies/verification/status');
      return response.data?.data || response.data;
    } catch (err) {
      if (err.response?.status === 404) {
        return {
          companyId: null,
          companyName: null,
          verificationStatus: 'NOT_REGISTERED',
          canRegister: true,
        };
      }
      if (err.response) {
        throw err;
      }
      return {
        companyId: null,
        companyName: null,
        verificationStatus: 'NOT_REGISTERED',
        canRegister: true,
      };
    }
  },

  // 2. Đăng ký xác thực doanh nghiệp mới (UC29)
  async registerVerification(formData) {
    const response = await apiClient.post('/companies/verification', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data?.data || response.data;
  },

  // 3. Cập nhật hồ sơ xác thực doanh nghiệp khi bị từ chối (UC31)
  async updateVerification(formData) {
    const response = await apiClient.put('/companies/verification', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data?.data || response.data;
  },

  // 4. Lấy thông tin công ty nội bộ của Recruiter (UC32)
  async getMyCompany() {
    try {
      const response = await apiClient.get('/companies/my-company');
      return response.data?.data || response.data;
    } catch (err) {
      if (err.response?.status === 404) {
        return null;
      }
      if (err.response) {
        throw err;
      }
      return null;
    }
  },

  // 5. Cập nhật thông tin công ty của Recruiter (UC33 — hỗ trợ upload logo + nhiều ảnh môi trường)
  async updateMyCompany(formData) {
    const response = await apiClient.put('/companies/my-company', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 120000,
    });
    return response.data?.data || response.data;
  },

  // 6. Lấy Presigned URL xem giấy phép kinh doanh
  async getLicenseUrl() {
    try {
      const response = await apiClient.get('/companies/my-company/license-url');
      return response.data?.data || response.data;
    } catch (err) {
      if (err.response?.status === 404) {
        return { url: null, presignedUrl: null };
      }
      if (err.response) {
        throw err;
      }
      return { url: null, presignedUrl: null };
    }
  },
};

export default companyApi;
