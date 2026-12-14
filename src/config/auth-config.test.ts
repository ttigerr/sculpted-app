jest.mock('@env', () => ({
  AZURE_TENANT_NAME: 'test-tenant',
  AZURE_CLIENT_ID: 'test-client-id',
  AZURE_USER_SIGNIN_FLOW: 'B2C_1_signin',
  AZURE_USER_SIGNUP_FLOW: 'B2C_1_signup',
}));

import {authConfig, signUpConfig} from './auth-config';

describe('auth-config security flags', () => {
  it('authConfig does not allow insecure HTTP requests (SEC-1)', () => {
    // The OAuth library passes this flag through to the PKCE flow;
    // true exposes token exchange to interception over plain HTTP.
    expect(authConfig.dangerouslyAllowInsecureHttpRequests).toBe(false);
  });

  it('signUpConfig does not allow insecure HTTP requests (SEC-1)', () => {
    expect(signUpConfig.dangerouslyAllowInsecureHttpRequests).toBe(false);
  });
});
