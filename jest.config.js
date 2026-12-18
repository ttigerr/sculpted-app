module.exports = {
  preset: 'react-native',
  setupFiles: ['<rootDir>/jest.setup.js'],
  moduleNameMapper: {
    // react-native-dotenv resolves @env at build time via babel; in jest we
    // provide empty stubs so modules that import from @env can be loaded.
    '^@env$': '<rootDir>/__mocks__/@env.js',
  },
  // The react-native preset ignores most node_modules; allow babel to transform
  // packages that ship ES module syntax (import/export).
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|react-native-responsive-fontsize|react-native-iphone-x-helper|react-native-reanimated|react-native-gesture-handler|react-native-paper|react-native-linear-gradient|react-native-gradients|@react-navigation|react-native-safe-area-context|react-native-svg|react-native-date-picker|@rneui|react-redux)/).*',
  ],
};
