import express from 'express';
import request from 'supertest';
import { unlink } from 'node:fs/promises';
import { uploadSingleCv } from '../../src/middlewares/upload.middleware.js';

const app = express();
const tenMiB = 10 * 1024 * 1024;
app.post('/cvs', uploadSingleCv(), async (req, res) => {
  const { path, size } = req.file;
  await unlink(path);
  res.status(201).json({ size });
});
app.use((error, _req, res, _next) => {
  res.status(error.statusCode || 500).json({ message: error.message });
});

test.each([
  ['sample.pdf', 'application/pdf'],
  ['sample.doc', 'application/msword'],
  ['sample.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
])('accepts a CV carrying the filename and MIME type %s / %s', async (filename, contentType) => {
  await request(app).post('/cvs').attach('cv', Buffer.from('fixture'), { filename, contentType }).expect(201);
});

test.each([
  ['image.png', 'image/png'],
  ['image.pdf', 'image/png'],
  ['other.txt', 'application/pdf'],
])('rejects unsupported filename and MIME type %s / %s', async (filename, contentType) => {
  await request(app).post('/cvs').attach('cv', Buffer.from('fixture'), { filename, contentType }).expect(400);
});

test('accepts exactly 10 MiB and rejects the next byte', async () => {
  const file = { filename: 'sample.pdf', contentType: 'application/pdf' };
  await request(app).post('/cvs').attach('cv', Buffer.alloc(tenMiB), file).expect(201, { size: tenMiB });
  await request(app).post('/cvs').attach('cv', Buffer.alloc(tenMiB + 1), file).expect(400);
});
