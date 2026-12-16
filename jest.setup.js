// Jest runs in an isolated VM context that does not inherit globalThis.crypto
// even on Node.js 20+. Polyfill it so code that imports
// react-native-get-random-values (mocked in tests) still has access to
// Web Crypto's getRandomValues.
if (!globalThis.crypto) {
  globalThis.crypto = require('crypto').webcrypto;
}
