import { BadRequestError } from '#shared/utils/errors.util.js';
const validateProfile = (req, res, next) => {
  const {
    fullName,
    avatar,
    contactEmail,
    phone,
    gender,
    address,
    githubUrl,
  } = req.body;
  let { dateOfBirth } = req.body;

  // Kiểm tra fullName
  if (
    fullName !== undefined &&
    (typeof fullName !== 'string' || fullName.trim().length === 0)
  ) {
    return next(new BadRequestError('Tên đầy đủ không hợp lệ'));
  }

  // Kiểm tra avatar
  if (
    avatar !== undefined &&
    avatar !== null &&
    typeof avatar !== 'string'
  ) {
    return next(new BadRequestError('Avatar không hợp lệ'));
  }

  // Kiểm tra contactEmail
  if (
    contactEmail !== undefined &&
    contactEmail !== null &&
    (typeof contactEmail !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim()))
  ) {
    return next(new BadRequestError('Email liên hệ không hợp lệ'));
  }

  // Kiểm tra phone
  if (
    phone !== undefined &&
    phone !== null &&
    (typeof phone !== 'string' || !/^\+?[0-9]{9,15}$/.test(phone.trim()))
  ) {
    return next(new BadRequestError('Số điện thoại không hợp lệ'));
  }

  // Kiểm tra dateOfBirth
  if (dateOfBirth !== undefined && dateOfBirth !== null) {
    if (
      typeof dateOfBirth !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) ||
      Number.isNaN(Date.parse(dateOfBirth)) ||
      new Date(dateOfBirth).toISOString().slice(0, 10) !== dateOfBirth ||
      dateOfBirth > new Date().toISOString().slice(0, 10)
    ) {
      return next(new BadRequestError('Ngày sinh không hợp lệ'));
    }

    dateOfBirth = new Date(`${dateOfBirth}T00:00:00.000Z`);
  }

  // Kiểm tra gender
  if (
    gender !== undefined &&
    gender !== null &&
    !['MALE', 'FEMALE', 'OTHER'].includes(gender)
  ) {
    return next(new BadRequestError('Giới tính không hợp lệ'));
  }

  // Kiểm tra address
  if (
    address !== undefined &&
    address !== null &&
    typeof address !== 'string'
  ) {
    return next(new BadRequestError('Địa chỉ không hợp lệ'));
  }

  // Kiểm tra githubUrl
  if (githubUrl !== undefined && githubUrl !== null) {
    try {
      const url = new URL(githubUrl);

      if (
        !['http:', 'https:'].includes(url.protocol) ||
        url.hostname.toLowerCase() !== 'github.com'
      ) {
        return next(new BadRequestError('Đường dẫn GitHub không hợp lệ'));
      }
    } catch {
      return next(new BadRequestError('Đường dẫn GitHub không hợp lệ'));
    }
  }

  req.body = {
    ...req.body,
    fullName: typeof fullName === 'string' ? fullName.trim() : fullName,
    avatar: avatar ?? null,
    contactEmail: typeof contactEmail === 'string' ? contactEmail.trim() : (contactEmail ?? null),
    phone: typeof phone === 'string' ? phone.trim() : (phone ?? null),
    dateOfBirth: dateOfBirth ?? null,
    gender: gender ?? null,
    address: typeof address === 'string' ? address.trim() : (address ?? null),
    githubUrl: githubUrl ?? null,
  };

  next();
};

const isDateOnly = (value) => (
  typeof value === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(value)) &&
  new Date(value).toISOString().slice(0, 10) === value
);

const validateProfileTimeline = (requiredText, startField, endField, startError, endError, descriptionError) => (req, _res, next) => {
  const body = req.body ?? {};
  const data = {};
  for (const [field, message] of requiredText) {
    if (typeof body[field] !== 'string' || !body[field].trim()) {
      return next(new BadRequestError(message));
    }
    data[field] = body[field].trim();
  }

  const startDate = body[startField];
  const endDate = body[endField];
  if (!isDateOnly(startDate)) return next(new BadRequestError(startError));
  if (endDate != null && (!isDateOnly(endDate) || endDate < startDate)) {
    return next(new BadRequestError(endError));
  }
  if (body.description != null && typeof body.description !== 'string') {
    return next(new BadRequestError(descriptionError));
  }
  req.body = {
    ...data,
    [startField]: new Date(startDate),
    [endField]: endDate == null ? null : new Date(endDate),
    description: body.description,
  };
  return next();
};

const validateEducation = validateProfileTimeline(
  [['institution', 'Tên cơ sở giáo dục là bắt buộc và không được để trống'], ['major', 'Chuyên ngành là bắt buộc và không được để trống']],
  'startDate', 'endDate', 'Ngày bắt đầu không hợp lệ', 'Ngày kết thúc không hợp lệ', 'Mô tả không hợp lệ',
);

const validateExperience = validateProfileTimeline(
  [['companyName', 'Tên công ty là bắt buộc và không được để trống'], ['position', 'Chức vụ là bắt buộc và không được để trống']],
  'startDate', 'endDate', 'Ngày bắt đầu không hợp lệ', 'Ngày kết thúc không hợp lệ', 'Mô tả không hợp lệ',
);

const validateProject = validateProfileTimeline(
  [['projectName', 'Tên dự án là bắt buộc và không được để trống'], ['position', 'Vị trí là bắt buộc và không được để trống']],
  'startDate', 'endDate', 'Ngày bắt đầu không hợp lệ', 'Ngày kết thúc không hợp lệ', 'Mô tả không hợp lệ',
);

const validateCertificate = validateProfileTimeline(
  [['certificateName', 'Tên chứng chỉ là bắt buộc và không được để trống'], ['issuer', 'Tên cơ quan cấp chứng chỉ là bắt buộc và không được để trống']],
  'issueDate', 'expiryDate', 'Ngày cấp không hợp lệ', 'Ngày hết hạn không hợp lệ', 'Mô tả không hợp lệ',
);

const validateAward = (req, res, next) => {
  const { awardName, issuer, description } = req.body;
  let issueDate = req.body.issueDate || req.body.awardDate;
  // Kiểm tra awardName
  if (
    awardName === undefined ||
    awardName === null ||
    typeof awardName !== 'string' ||
    awardName.trim().length === 0
  ) {
    return next(new BadRequestError('Tên giải thưởng là bắt buộc và không được để trống'));
  }

  // Kiểm tra issuer
  if (
    issuer === undefined ||
    issuer === null ||
    typeof issuer !== 'string' ||
    issuer.trim().length === 0
  ) {
    return next(new BadRequestError('Tên cơ quan cấp giải thưởng là bắt buộc và không được để trống'));
  }

  // Kiểm tra issueDate
  if (
    issueDate === undefined ||
    issueDate === null ||
    typeof issueDate !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(issueDate) ||
    Number.isNaN(Date.parse(issueDate)) ||
    new Date(issueDate).toISOString().slice(0, 10) !== issueDate
  ) {

    return next(new BadRequestError('Ngày cấp không hợp lệ'));
  }

  issueDate = new Date(`${issueDate}T00:00:00.000Z`);

  // Kiểm tra description
  if (
    description !== undefined &&
    description !== null &&
    typeof description !== 'string'
  ) {
    return next(new BadRequestError('Mô tả không hợp lệ'));
  }


  const cleanBody = {
    awardName: awardName.trim(),
    issuer: typeof issuer === 'string' ? issuer.trim() : null,
    awardDate: issueDate,
    description: typeof description === 'string' ? description.trim() : null,
  };
  req.body = cleanBody;

  next();
}

const validateCareerPreference = (req, res, next) => {
  const { expectedSalaryMin, expectedSalaryMax, preferredLocation, careerGoal } = req.body;

  // Kiểm tra expectedSalaryMin Decimal(12, 2)
  if (
    expectedSalaryMin === undefined ||
    expectedSalaryMin === null ||
    typeof expectedSalaryMin !== 'number' ||
    expectedSalaryMin <= 0
  ) {
    return next(new BadRequestError('Mức lương tối thiểu mong muốn là bắt buộc và phải là một số dương'));
  }

  // Kiểm tra expectedSalaryMax Decimal(12, 2)
  if (
    expectedSalaryMax === undefined ||
    expectedSalaryMax === null ||
    typeof expectedSalaryMax !== 'number' ||
    expectedSalaryMax <= 0 ||
    expectedSalaryMax < expectedSalaryMin
  ) {
    return next(new BadRequestError('Mức lương tối đa mong muốn là bắt buộc và phải là một số dương lớn hơn mức lương tối thiểu'));
  }

  // Kiểm tra preferredLocation
  if (
    preferredLocation === undefined ||
    preferredLocation === null ||
    typeof preferredLocation !== 'string' ||
    preferredLocation.trim().length === 0
  ) {
    return next(new BadRequestError('Vị trí ưa thích là bắt buộc và không được để trống'));
  }

  // Kiểm tra careerGoal
  if (
    careerGoal === undefined ||
    careerGoal === null ||
    typeof careerGoal !== 'string' ||
    careerGoal.trim().length === 0
  ) {
    return next(new BadRequestError('Mục tiêu nghề nghiệp là bắt buộc và không được để trống'));
  }


  req.body = {
    ...req.body,
    expectedSalaryMin,
    expectedSalaryMax,
    preferredLocation: preferredLocation.trim(),
    careerGoal: careerGoal.trim(),
  };

  next();
};

const validateSkills = (req, res, next) => {
  const { skills } = req.body;

  if (!skills || !Array.isArray(skills)) {
    return next(new BadRequestError('Danh sách skills phải là một mảng'));
  }


  const isActionFormat =
    skills.length > 0 &&
    skills.some((item) => item && typeof item === 'object' && 'action' in item);

  if (isActionFormat) {
    for (let i = 0; i < skills.length; i++) {
      const item = skills[i];
      if (!item || typeof item !== 'object') {
        return next(new BadRequestError(`Phần tử thứ ${i + 1} trong skills không hợp lệ`));
      }

      if (!['ADD', 'REMOVE'].includes(item.action)) {
        return next(
          new BadRequestError(
            `Hành động action tại phần tử thứ ${i + 1} phải là ADD hoặc REMOVE`
          )
        );
      }

      if (item.action === 'ADD') {
        if (
          !item.skillName ||
          typeof item.skillName !== 'string' ||
          item.skillName.trim().length === 0
        ) {
          return next(
            new BadRequestError(
              `skillName là bắt buộc đối với action ADD tại phần tử thứ ${i + 1}`
            )
          );
        }
        item.skillName = item.skillName.trim();
      }

      if (item.action === 'REMOVE') {
        if (!item.skillId && !item.skillName) {
          return next(
            new BadRequestError(
              `skillId hoặc skillName là bắt buộc đối với action REMOVE tại phần tử thứ ${i + 1}`
            )
          );
        }
      }
    }
  } else {
    // Mảng tên kỹ năng
    for (let i = 0; i < skills.length; i++) {
      const item = skills[i];
      if (typeof item === 'string') {
        if (item.trim().length === 0) {
          return next(
            new BadRequestError(`Tên kỹ năng tại phần tử thứ ${i + 1} không được để trống`)
          );
        }
      } else if (item && typeof item === 'object') {
        const name = item.skillName || item.name;
        if (!name || typeof name !== 'string' || name.trim().length === 0) {
          return next(
            new BadRequestError(`skillName là bắt buộc tại phần tử thứ ${i + 1}`)
          );
        }
      } else {
        return next(
          new BadRequestError(
            `Phần tử thứ ${i + 1} trong danh sách skills không hợp lệ`
          )
        );
      }
    }
  }

  next();
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const validateUuidParam = (paramName, entityName = 'Mã định danh') => (req, res, next) => {
  const value = req.params[paramName];
  if (!value || !UUID_REGEX.test(value)) {
    return next(new BadRequestError(`${entityName} không hợp lệ (phải là định dạng UUID)`));
  }
  next();
};

const validateEducationIdParam = validateUuidParam('educationId', 'Mã học vấn');
const validateExperienceIdParam = validateUuidParam('experienceId', 'Mã kinh nghiệm');
const validateProjectIdParam = validateUuidParam('projectId', 'Mã dự án');
const validateCertificateIdParam = validateUuidParam('certificateId', 'Mã chứng chỉ');
const validateAwardIdParam = validateUuidParam('awardId', 'Mã giải thưởng');
const validateCvIdParam = validateUuidParam('cvId', 'Mã CV');

export {
  validateProfile,
  validateEducation,
  validateExperience,
  validateProject,
  validateCertificate,
  validateAward,
  validateCareerPreference,
  validateSkills,
  validateEducationIdParam,
  validateExperienceIdParam,
  validateProjectIdParam,
  validateCertificateIdParam,
  validateAwardIdParam,
  validateCvIdParam,
};
