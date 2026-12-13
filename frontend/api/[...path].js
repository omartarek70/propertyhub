// Vercel serverless entry point for the PropertyHub demo API.
// Same origin as the Angular app, so no CORS and no external API host.
const { handle } = require('./_core.js');

module.exports = async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  let out;
  try {
    out = handle({
      method: req.method,
      path: url.pathname,
      query: Object.fromEntries(url.searchParams.entries()),
      body: body || {},
      auth: req.headers.authorization
    });
  } catch (err) {
    out = { status: 500, body: { message: 'Demo API error: ' + (err && err.message) } };
  }
  res.statusCode = out.status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.end(JSON.stringify(out.body));
};
