module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Accept');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const parts = req.query.path;
    const subPath = Array.isArray(parts) ? parts.join('/') : (parts || '');
    const url = new URL(req.url, 'http://localhost');
    const qs = url.searchParams;
    qs.delete('path');
    const query = qs.toString();
    const target =
      'https://api.mail.tm/' +
      subPath +
      (query ? '?' + query : '');

    const headers = {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    };
    if (req.headers.authorization) {
      headers.Authorization = req.headers.authorization;
    }

    const opts = { method: req.method, headers };
    if (req.method !== 'GET' && req.method !== 'HEAD' && req.body) {
      opts.body =
        typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    }

    const upstream = await fetch(target, opts);
    const text = await upstream.text();

    res.status(upstream.status);
    const ct = upstream.headers.get('content-type');
    if (ct) res.setHeader('Content-Type', ct);
    return res.send(text);
  } catch (err) {
    return res.status(502).json({
      message: 'Proxy error: ' + (err && err.message ? err.message : String(err)),
    });
  }
};
