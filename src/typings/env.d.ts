// Values injected at build time by react-native-dotenv (see babel.config.js).
declare module '@env' {
  export const AZURE_TENANT_NAME: string;
  export const AZURE_CLIENT_ID: string;
  export const AZURE_USER_SIGNIN_FLOW: string;
  export const AZURE_USER_SIGNUP_FLOW: string;
  export const BACKEND_BASE_URL: string;
}
