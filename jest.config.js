module.exports = {
  testEnvironment: 'jsdom',
  setupFiles: ['<rootDir>/src/test/polyfills.ts'],
  setupFilesAfterEnv: ['<rootDir>/src/setupTests.ts'],
  // Playwright owns e2e/, PHPUnit owns backend/.
  testPathIgnorePatterns: ['/node_modules/', '<rootDir>/e2e/', '<rootDir>/backend/'],
  modulePathIgnorePatterns: ['<rootDir>/backend/'],
  moduleNameMapper: {
    // CSS Modules: styles.button resolves to the string "button".
    '\\.module\\.css$': 'identity-obj-proxy',
    '\\.svg$': '<rootDir>/src/test/fileStub.js',
  },
};
