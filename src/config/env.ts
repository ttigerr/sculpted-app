import {API_URL as ENV_API_URL} from '@env';

// Origin of the sculpted-api backend, without the /api path, e.g.
// https://api.sculpted.site. Set API_URL in .env; when it is missing the app
// talks to a local `npm run dev` server.
export const API_URL = (ENV_API_URL || 'http://localhost:3000').replace(
  /\/+$/,
  '',
);

// Where the backend sends the browser back to the app after sign-in. Must
// match the URL scheme registered in Info.plist and AndroidManifest.xml.
export const AUTH_REDIRECT_URL = 'com.sculpted.app://auth/callback';
