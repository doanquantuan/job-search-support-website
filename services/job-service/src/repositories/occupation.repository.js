import prisma from '../config/prisma.js';

class OccupationRepository {
  async findByName(occupationName) {
    return await prisma.occupation.findUnique({
      where: { occupationName },
    });
  }

  async findById(occupationId) {
    return await prisma.occupation.findUnique({
      where: { occupationId },
      include: {
        specializations: true,
      },
    });
  }

  async findAll() {
    const now = new Date();
    const [occupations, activeLinks] = await Promise.all([
      prisma.occupation.findMany({
        include: {
          specializations: true,
        },
        orderBy: {
          occupationName: 'asc',
        },
      }),
      prisma.jobPostSpecialization.findMany({
        where: {
          jobPost: {
            status: 'PUBLISHED',
            OR: [{ deadline: null }, { deadline: { gte: now } }],
          },
        },
        select: {
          jobId: true,
          specialization: {
            select: { occupationId: true },
          },
        },
      }),
    ]);

    const jobSetsByOccupation = new Map();
    for (const link of activeLinks) {
      const occId = link.specialization?.occupationId;
      if (!occId) continue;
      if (!jobSetsByOccupation.has(occId)) {
        jobSetsByOccupation.set(occId, new Set());
      }
      jobSetsByOccupation.get(occId).add(link.jobId);
    }

    return occupations.map((occ) => ({
      ...occ,
      publishedJobCount: jobSetsByOccupation.get(occ.occupationId)?.size || 0,
    }));
  }

  async create(occupationName) {
    return await prisma.occupation.create({
      data: { occupationName },
    });
  }

  async update(occupationId, occupationName) {
    return await prisma.occupation.update({
      where: { occupationId },
      data: { occupationName },
    });
  }

  async delete(occupationId) {
    return await prisma.occupation.delete({
      where: { occupationId },
    });
  }
}

export default new OccupationRepository();

