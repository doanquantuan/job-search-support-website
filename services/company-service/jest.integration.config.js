import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default {
  testEnvironment: 'node',
  transform: {},
  testTimeout: 30000,
  testMatch: ['<rootDir>/tests/real-integration/**/*.test.js'],
  moduleDirectories: [
    'node_modules',
    path.resolve(__dirname, 'node_modules'),
    path.resolve(__dirname, '../../shared/node_modules'),
  ],
  moduleNameMapper: {
    '^#shared/(.*)$': path.resolve(__dirname, '../../shared/$1').replace(/\\/g, '/'),
  },
};
