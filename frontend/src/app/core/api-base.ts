// The API base URL. In development the local .NET API runs on 5199.
// In production the demo API runs as a serverless function in this same
// Vercel project (api/[...path].js), so requests go to the same origin.
export const API_BASE = location.hostname === 'localhost' || location.hostname === '127.0.0.1'
  ? 'http://127.0.0.1:5199'
  : '';
