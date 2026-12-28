// PKCE (RFC 7636, S256) and random state helpers for the mobile sign-in
// bridge. Hermes has no Web Crypto, so randomness comes from the native
// secure random generator via react-native-get-random-values.
import 'react-native-get-random-values';
import {sha256} from '@noble/hashes/sha256';
import {Buffer} from 'buffer';

type RandomSource = {getRandomValues<T extends Uint8Array>(array: T): T};

export function base64Url(bytes: Uint8Array): string {
  return Buffer.from(bytes)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/[=]+$/, '');
}

export function randomBase64Url(byteLength: number): string {
  const {crypto} = globalThis as unknown as {crypto: RandomSource};
  return base64Url(crypto.getRandomValues(new Uint8Array(byteLength)));
}

// 32 random bytes -> a 43 character verifier, the RFC 7636 minimum.
export function createCodeVerifier(): string {
  return randomBase64Url(32);
}

export function codeChallengeS256(verifier: string): string {
  return base64Url(sha256(Buffer.from(verifier, 'ascii')));
}
