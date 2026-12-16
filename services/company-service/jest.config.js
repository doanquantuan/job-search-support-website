import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default {
  testEnvironment: 'node',
  collectCoverageFrom: ['src/**/*.js'],
  coverageReporters: ['text-summary', 'json-summary', 'lcov'],
  coverageThreshold: { global: { lines: 70 } },
  transform: {},
  testMatch: ['<rootDir>/tests/unit/**/*.test.js'],
  moduleDirectories: [
    'node_modules',
    path.resolve(__dirname, 'node_modules'),
  ],
  moduleNameMapper: {
    '^#shared/(.*)$': path.resolve(__dirname, '../../shared/$1').replace(/\\/g, '/'),
  },
};

