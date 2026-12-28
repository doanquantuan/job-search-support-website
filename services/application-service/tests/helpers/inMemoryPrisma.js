import crypto from 'node:crypto';

function matchCondition(value, condition) {
  if (condition === undefined) return true;
  if (condition === null) return value === null || value === undefined;
  if (typeof condition !== 'object' || condition instanceof Date) {
    return value === condition;
  }
  if ('not' in condition) {
    if (condition.not === null) return value !== null && value !== undefined;
    return value !== condition.not;
  }
  if ('in' in condition) {
    return Array.isArray(condition.in) && condition.in.includes(value);
  }
  const time = value instanceof Date ? value.getTime() : new Date(value).getTime();
  if ('gte' in condition && time < new Date(condition.gte).getTime()) return false;
  if ('lte' in condition && time > new Date(condition.lte).getTime()) return false;
  if ('gt' in condition && time <= new Date(condition.gt).getTime()) return false;
  if ('lt' in condition && time >= new Date(condition.lt).getTime()) return false;
  return true;
}

function matchJobPost(job, where = {}) {
  if (!where || Object.keys(where).length === 0) return true;
  for (const [key, cond] of Object.entries(where)) {
    if (key === 'OR') {
      if (!cond.some((sub) => matchJobPost(job, sub))) return false;
      continue;
    }
    if (!matchCondition(job?.[key], cond)) return false;
  }
  return true;
}

function pickFields(obj, select) {
  if (!select) return obj;
  const out = {};
  for (const [key, val] of Object.entries(select)) {
    if (val === true) {
      out[key] = obj[key];
    } else if (val && typeof val === 'object' && Array.isArray(obj[key])) {
      out[key] = obj[key].map((item) => pickFields(item, val.select));
    }
  }
  return out;
}

export function createInMemoryPrismaStore() {
  const users = new Map();
  const jobPosts = new Map();
  const applications = new Map();
  const statusHistories = [];
  let seq = 0;

  const hydrateApplication = (app, include = {}) => {
    if (!app) return null;
    const result = { ...app };
    if (include?.jobPost) {
      result.jobPost = jobPosts.get(app.jobId) ? { ...jobPosts.get(app.jobId) } : null;
    }
    if (include?.candidate) {
      result.candidate = users.get(app.jobSeekerId) ? { ...users.get(app.jobSeekerId) } : null;
    }
    if (include?.statusHistories) {
      const orderDir = include.statusHistories?.orderBy?.changedAt === 'asc' ? 1 : -1;
      result.statusHistories = statusHistories
        .filter((h) => h.applicationId === app.applicationId)
        .sort((a, b) => {
          const diff = new Date(a.changedAt).getTime() - new Date(b.changedAt).getTime();
          if (diff !== 0) return diff * orderDir;
          return (a._seq - b._seq) * orderDir;
        })
        .map(({ _seq, ...rest }) => ({ ...rest }));
    }
    return result;
  };

  const matchApplication = (app, where = {}) => {
    for (const [key, cond] of Object.entries(where)) {
      if (key === 'jobPost') {
        const job = jobPosts.get(app.jobId);
        if (!job || !matchJobPost(job, cond)) return false;
        continue;
      }
      if (!matchCondition(app[key], cond)) return false;
    }
    return true;
  };

  const sortByField = (list, orderBy) => {
    if (!orderBy) return list;
    const [[field, dir]] = Object.entries(orderBy);
    const mult = dir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      const av = a[field] instanceof Date ? a[field].getTime() : a[field];
      const bv = b[field] instanceof Date ? b[field].getTime() : b[field];
      if (av === bv) return 0;
      return av > bv ? mult : -mult;
    });
  };

  const delegates = {
    user: {
      createMany: async ({ data, skipDuplicates } = {}) => {
        const rows = Array.isArray(data) ? data : [data];
        let count = 0;
        for (const row of rows) {
          if (users.has(row.id)) {
            if (!skipDuplicates) {
              throw Object.assign(new Error('Unique constraint failed'), {
                name: 'PrismaClientKnownRequestError',
                code: 'P2002',
              });
            }
            continue;
          }
          const now = new Date();
          users.set(row.id, {
            email: null,
            fullName: null,
            avatar: null,
            phone: null,
            role: null,
            createdAt: now,
            updatedAt: now,
            ...row,
          });
          count += 1;
        }
        return { count };
      },
      findUnique: async ({ where, select } = {}) => {
        const u = users.get(where?.id);
        if (!u) return null;
        return select ? pickFields({ ...u }, select) : { ...u };
      },
      update: async ({ where, data } = {}) => {
        const existing = users.get(where?.id);
        if (!existing) {
          throw Object.assign(new Error('Record not found'), {
            name: 'PrismaClientKnownRequestError',
            code: 'P2025',
          });
        }
        const cleaned = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined));
        const updated = { ...existing, ...cleaned, updatedAt: new Date() };
        users.set(existing.id, updated);
        return { ...updated };
      },
    },

    jobPost: {
      upsert: async ({ where, update, create } = {}) => {
        const existing = jobPosts.get(where?.jobId);
        if (existing) {
          const cleaned = Object.fromEntries(Object.entries(update || {}).filter(([, v]) => v !== undefined));
          const updated = { ...existing, ...cleaned, updatedAt: new Date() };
          jobPosts.set(existing.jobId, updated);
          return { ...updated };
        }
        const now = new Date();
        const created = {
          companyId: null,
          recruiterId: null,
          status: 'OPEN',
          createdAt: now,
          updatedAt: now,
          ...create,
        };
        jobPosts.set(created.jobId, created);
        return { ...created };
      },
      findUnique: async ({ where } = {}) => {
        const job = jobPosts.get(where?.jobId);
        return job ? { ...job } : null;
      },
      findFirst: async ({ where, select } = {}) => {
        const found = [...jobPosts.values()].find((j) => matchJobPost(j, where));
        if (!found) return null;
        return select ? pickFields({ ...found }, select) : { ...found };
      },
      findMany: async ({ where, select } = {}) => {
        const list = [...jobPosts.values()].filter((j) => matchJobPost(j, where));
        return list.map((j) => (select ? pickFields({ ...j }, select) : { ...j }));
      },
      updateMany: async ({ where, data } = {}) => {
        let count = 0;
        for (const [id, job] of jobPosts.entries()) {
          if (matchJobPost(job, where)) {
            jobPosts.set(id, { ...job, ...data, updatedAt: new Date() });
            count += 1;
          }
        }
        return { count };
      },
    },

    application: {
      create: async ({ data, include } = {}) => {
        for (const existing of applications.values()) {
          if (existing.jobSeekerId === data.jobSeekerId && existing.jobId === data.jobId) {
            throw Object.assign(new Error('Unique constraint failed on (jobSeekerId, jobId)'), {
              name: 'PrismaClientKnownRequestError',
              code: 'P2002',
            });
          }
        }
        const now = new Date();
        const record = {
          applicationId: data.applicationId || crypto.randomUUID(),
          cvId: null,
          cvUrl: null,
          cvTitle: null,
          coverLetter: null,
          applicationStatus: 'APPLIED',
          appliedAt: now,
          updatedAt: now,
          lastRemindedAt: null,
          reminderCount: 0,
          ...data,
        };
        applications.set(record.applicationId, record);
        return hydrateApplication(record, include);
      },
      findUnique: async ({ where, include } = {}) => {
        const app = applications.get(where?.applicationId);
        return hydrateApplication(app, include);
      },
      findFirst: async ({ where, orderBy, include } = {}) => {
        const matched = sortByField(
          [...applications.values()].filter((a) => matchApplication(a, where)),
          orderBy
        );
        return hydrateApplication(matched[0] || null, include);
      },
      count: async ({ where } = {}) => {
        return [...applications.values()].filter((a) => matchApplication(a, where)).length;
      },
      findMany: async ({ where, skip = 0, take, orderBy, include, select } = {}) => {
        let matched = sortByField(
          [...applications.values()].filter((a) => matchApplication(a, where)),
          orderBy
        );
        if (skip) matched = matched.slice(skip);
        if (take !== undefined) matched = matched.slice(0, take);

        const effectiveInclude = include || (select?.statusHistories ? { statusHistories: true } : {});
        return matched.map((app) => {
          const hydrated = hydrateApplication(app, effectiveInclude);
          return select ? pickFields(hydrated, select) : hydrated;
        });
      },
      update: async ({ where, data, include } = {}) => {
        const existing = applications.get(where?.applicationId);
        if (!existing) {
          throw Object.assign(new Error('Record not found'), {
            name: 'PrismaClientKnownRequestError',
            code: 'P2025',
          });
        }
        const next = { ...existing, updatedAt: new Date() };
        for (const [k, v] of Object.entries(data || {})) {
          if (v && typeof v === 'object' && 'increment' in v) {
            next[k] = (next[k] || 0) + v.increment;
          } else if (v !== undefined) {
            next[k] = v;
          }
        }
        applications.set(existing.applicationId, next);
        return hydrateApplication(next, include);
      },
      groupBy: async ({ by, where } = {}) => {
        const field = by[0];
        const counts = new Map();
        for (const app of applications.values()) {
          if (!matchApplication(app, where)) continue;
          const key = app[field];
          counts.set(key, (counts.get(key) || 0) + 1);
        }
        return [...counts.entries()].map(([key, count]) => ({
          [field]: key,
          _count: { applicationId: count },
        }));
      },
    },

    applicationStatusHistory: {
      create: async ({ data } = {}) => {
        seq += 1;
        const entry = {
          historyId: crypto.randomUUID(),
          changedAt: new Date(),
          changedBy: null,
          note: null,
          internalNote: null,
          ...data,
          _seq: seq,
        };
        statusHistories.push(entry);
        const { _seq, ...publicEntry } = entry;
        return publicEntry;
      },
    },
  };

  const prismaMock = {
    $transaction: async (cb) => cb(delegates),
    ...delegates,
  };

  function reset() {
    users.clear();
    jobPosts.clear();
    applications.clear();
    statusHistories.length = 0;
    seq = 0;
  }

  return {
    users,
    jobPosts,
    applications,
    statusHistories,
    delegates,
    prismaMock,
    reset,
  };
}
