module.exports = {
  testEnvironment: 'jsdom',
  setupFiles: [
    '<rootDir>/tests/jest.setup.js'
  ],
  moduleFileExtensions: [
    'js',
    'json',
    'node',
    'ts',
    'vue'
  ],
  transform: {
    '^.+\\.vue$': '@vue/vue2-jest',
    '.+\\.(css|styl|less|sass|scss|png|jpg|ttf|woff|woff2)$': 'jest-transform-stub',
    '^.+\\.tsx?$': 'ts-jest',
    '^.+\\.po$': '<rootDir>/tests/PoTransformer.js',
    // Transpile the ESM-only dependencies listed in transformIgnorePatterns to CommonJS.
    '^.+\\.m?js$': 'babel-jest',
  },
  // ESM-only dependencies, which Jest 27 can't load natively, and therefore need to be transpiled.
  transformIgnorePatterns: [
    '/node_modules/(?!(@scure|@noble)/)',
  ],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    'config': '<rootDir>/src/config/config.local.ts',
    // Jest 27 does not support package.json exports. Resolve the CommonJS builds of packages that only expose them
    // via exports.
    '^bitcoinjs-lib/src/(.*)$': '<rootDir>/node_modules/bitcoinjs-lib/src/cjs/$1.cjs',
    '^valibot$': '<rootDir>/node_modules/valibot/dist/index.cjs',
  },
  snapshotSerializers: [
    'jest-serializer-vue'
  ],
  testMatch: [
    '**/tests/unit/**/*.spec.(js|ts)|**/__tests__/*.(js|ts)'
  ],
  testURL: 'http://localhost/',
  modulePathIgnorePatterns: [
    '<rootDir>/dist/',
    '<rootDir>/deployment-hub/'
  ]
}
