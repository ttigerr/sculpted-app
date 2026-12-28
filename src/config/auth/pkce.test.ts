import {describe, it, expect, jest} from '@jest/globals';
import {
  base64Url,
  codeChallengeS256,
  createCodeVerifier,
  randomBase64Url,
} from './pkce';

// Native module; jest runs on Node, which has crypto.getRandomValues.
jest.mock('react-native-get-random-values', () => ({}));

describe('pkce', () => {
  it('matches the RFC 7636 appendix B example', () => {
    expect(
      codeChallengeS256('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'),
    ).toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
  });

  it('makes URL-safe base64 without padding', () => {
    expect(base64Url(new Uint8Array([0xfb, 0xff, 0xfe]))).toBe('-__-');
    expect(base64Url(new Uint8Array([1]))).toBe('AQ');
  });

  it('creates fresh 43 character verifiers', () => {
    const a = createCodeVerifier();
    const b = createCodeVerifier();
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(a).not.toBe(b);
    expect(randomBase64Url(16)).toHaveLength(22);
  });
});
