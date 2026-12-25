export default {
  testEnvironment: 'node',
  collectCoverageFrom: ['src/**/*.js'],
  coverageReporters: ['text-summary', 'json-summary', 'lcov'],
  coverageThreshold: { global: { lines: 70 } },
  testTimeout: 15000,
  verbose: true,
  clearMocks: true,
  transform: {},
  testPathIgnorePatterns: ['/node_modules/', '/tests/real-integration/'],
};
