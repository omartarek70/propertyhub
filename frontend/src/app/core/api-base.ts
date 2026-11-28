// The API base URL. In development the local .NET API runs on 5199.
// In production this points at the deployed Render service.
export const API_BASE = location.hostname === 'localhost' || location.hostname === '127.0.0.1'
  ? 'http://127.0.0.1:5199'
  : 'https://propertyhub-api.onrender.com';
