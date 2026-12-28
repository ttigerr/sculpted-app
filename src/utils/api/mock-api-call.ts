// Stand-in for the email/password reset requests, which the API does not
// have (accounts sign in with Google). Waits like a request would and
// returns nothing; it never signs anyone in.
export const resendOtpMockApiCall = (): Promise<void> =>
  new Promise(resolve => {
    setTimeout(resolve, 2000);
  });
