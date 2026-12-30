import { readFile } from 'node:fs/promises';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import prisma from '../../src/config/prisma.js';
import fileService from '../../src/services/file.service.js';
import config from '../../src/config/env.config.js';

const cvId = '60000000-0000-4000-8000-000000000001';
const userId = 'c1b2c3d4-e5f6-4a7b-8c9d-000000000001';
const legacyUrl = 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf';

export async function ensureSeedCv({ repairOnly = false, pdf } = {}) {
  const { ENDPOINT, ACCESS_KEY, SECRET_KEY } = config.R2;
  if (!ENDPOINT || !ACCESS_KEY || !SECRET_KEY || process.env.STORAGE_MODE === 'local') return;

  const existing = await prisma.cV.findUnique({ where: { cvId } });
  if (existing ? existing.userId !== userId || existing.fileUrl !== legacyUrl : repairOnly) return;

  const key = `documents/cvs/${userId}/seed-fullstack-cv.pdf`;
  const fileUrl = fileService.getFileUrl(key);
  await fileService.s3Client.send(new PutObjectCommand({
    Bucket: fileService.bucketName,
    Key: key,
    Body: pdf ?? await readFile(new URL('./seed-fullstack-cv.pdf', import.meta.url)),
    ContentType: 'application/pdf',
  }));
  if (existing) {
    await prisma.cV.updateMany({ where: { cvId, userId, fileUrl: legacyUrl }, data: { fileUrl } });
  } else {
    await prisma.cV.upsert({
      where: { cvId },
      update: {},
      create: { cvId, userId, title: 'CV mẫu Fullstack.pdf', fileUrl },
    });
  }
}
