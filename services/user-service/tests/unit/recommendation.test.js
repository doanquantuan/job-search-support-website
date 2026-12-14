import { describe, it, expect, jest } from '@jest/globals';
import { normalizeSkill, normalizeSkillList, hasWholeTermInText } from '../../src/services/recommendation/skillNormalizer.js';
import { matchSkills } from '../../src/services/recommendation/skillMatcher.js';
import { calculateCompatibility } from '../../src/services/recommendation/compatibilityCalculator.js';
import { validateWeights, SKILL_MATCH_STATUS } from '../../src/services/recommendation/recommendation.config.js';
import { RecommendationService } from '../../src/services/recommendation/recommendation.service.js';
import { ForbiddenError, NotFoundError } from '#shared/utils/errors.util.js';

describe('Skill Normalization & Dictionary', () => {
  it('maps aliases and synonyms accurately', () => {
    expect(normalizeSkill('JS').normalized).toBe('JavaScript');
    expect(normalizeSkill('ECMAScript').normalized).toBe('JavaScript');
    expect(normalizeSkill('Postgres').normalized).toBe('PostgreSQL');
    expect(normalizeSkill('REST API').normalized).toBe('RESTful API');
    expect(normalizeSkill('Manual Software Testing').normalized).toBe('Manual Testing');
  });

  it('does NOT match Java from JavaScript (no arbitrary substring matching)', () => {
    expect(hasWholeTermInText('Built frontend with JavaScript and React', 'Java')).toBe(false);
    expect(hasWholeTermInText('Built backend with Java and Spring Boot', 'Java')).toBe(true);
  });

  it('deduplicates duplicate skills after normalization', () => {
    const list = normalizeSkillList(['JavaScript', 'js', '  ECMAScript  ', 'PostgreSQL', 'postgres']);
    expect(list.map((s) => s.normalized)).toEqual(['JavaScript', 'PostgreSQL']);
  });
});

describe('Skill Matching Engine & Compatibility Score', () => {
  it('Case 1: CV has all skills matching JD exactly', () => {
    const matched = matchSkills({
      jdSkills: ['SQL', 'React', 'Node.js'],
      resumeSkills: ['SQL', 'React', 'Node.js'],
    });
    expect(matched.every((s) => s.score === 100 && s.status === SKILL_MATCH_STATUS.MATCHED)).toBe(true);

    const result = calculateCompatibility({
      matchedSkills: matched,
      profile: {
        experiences: [{ startDate: '2022-01-01', endDate: '2025-01-01' }],
        educations: [{ major: 'Computer Science', institution: 'University of Technology' }],
        certificates: [{ certificateName: 'AWS Certified' }],
        careerPreferences: { preferredLocation: 'HCM' },
      },
      jobPost: { experienceMin: 2, educationLevel: 'UNIVERSITY', skills: ['SQL', 'React', 'Node.js'] },
    });
    expect(result.overallScore).toBe(100);
    expect(result.compatibilityLevel).toBe('HIGHLY_COMPATIBLE');
  });

  it('Case 2: CV has partial skills matching JD', () => {
    const matched = matchSkills({
      jdSkills: ['SQL', 'Integration Testing'],
      resumeSkills: ['SQL'],
    });
    expect(matched[0]).toMatchObject({ name: 'SQL', score: 100, status: SKILL_MATCH_STATUS.MATCHED });
    expect(matched[1]).toMatchObject({ name: 'Integration Testing', score: 0, status: SKILL_MATCH_STATUS.NOT_MATCHED });
  });

  it('Case 3: CV has no matching skills', () => {
    const matched = matchSkills({
      jdSkills: ['Python', 'Django'],
      resumeSkills: ['Photoshop', 'Illustrator'],
    });
    expect(matched.every((s) => s.score === 0 && s.status === SKILL_MATCH_STATUS.NOT_MATCHED)).toBe(true);
  });

  it('Case 4: CV has equivalent skills via alias', () => {
    const matched = matchSkills({
      jdSkills: ['JavaScript', 'PostgreSQL'],
      resumeSkills: ['JS', 'Postgres'],
    });
    expect(matched.every((s) => s.score === 80 && s.status === SKILL_MATCH_STATUS.PARTIAL_MATCH)).toBe(true);
  });

  it('Case 5: CV lacks experience & skill data -> distinguishes UNKNOWN from NOT_MATCHED', () => {
    const matched = matchSkills({
      jdSkills: ['SQL', 'Docker'],
      resumeSkills: [],
      evidenceText: '',
    });
    expect(matched.every((s) => s.status === SKILL_MATCH_STATUS.UNKNOWN && s.score === null)).toBe(true);
  });

  it('Case 6: JD has no skills field', () => {
    const matched = matchSkills({
      jdSkills: [],
      resumeSkills: ['SQL'],
    });
    expect(matched).toEqual([]);
    const result = calculateCompatibility({
      matchedSkills: matched,
      profile: {},
      jobPost: { skills: [] },
    });
    expect(result.skillScore).toBe(100);
  });

  it('validates that criteria weights sum to 100', () => {
    expect(validateWeights()).toBe(true);
    expect(() => validateWeights({ TECHNICAL_SKILLS: 50, EDUCATION: 10 })).toThrow();
  });
});

describe('RecommendationService Authorization & Error Handling', () => {
  const mockProfile = {
    userId: 'user_1',
    skills: [{ skill: { skillName: 'SQL' } }],
    experiences: [],
    projects: [],
    educations: [],
    certificates: [],
    careerPreferences: null,
  };

  it('Case 7: throws NotFoundError when Resume does not exist', async () => {
    const service = new RecommendationService({
      prismaClient: {
        cV: { findUnique: jest.fn().mockResolvedValue(null) },
      },
      fetchJobPost: jest.fn(),
    });

    await expect(
      service.analyze({ userId: 'user_1', resumeId: 'missing_cv', jobId: 'job_1' })
    ).rejects.toThrow(NotFoundError);
  });

  it('Case 8: throws NotFoundError when JobPost does not exist', async () => {
    const service = new RecommendationService({
      prismaClient: {
        cV: { findUnique: jest.fn().mockResolvedValue({ cvId: 'cv_1', userId: 'user_1', title: 'My CV' }) },
        profile: { findUnique: jest.fn().mockResolvedValue(mockProfile) },
      },
      fetchJobPost: jest.fn().mockRejectedValue(new NotFoundError('JobPost not found')),
    });

    await expect(
      service.analyze({ userId: 'user_1', resumeId: 'cv_1', jobId: 'missing_job' })
    ).rejects.toThrow(NotFoundError);
  });

  it('Case 9: throws ForbiddenError when user analyzes a Resume they do not own', async () => {
    const service = new RecommendationService({
      prismaClient: {
        cV: { findUnique: jest.fn().mockResolvedValue({ cvId: 'cv_1', userId: 'other_user', title: 'Other CV' }) },
      },
      fetchJobPost: jest.fn(),
    });

    await expect(
      service.analyze({ userId: 'user_1', resumeId: 'cv_1', jobId: 'job_1' })
    ).rejects.toThrow(ForbiddenError);
  });
});
