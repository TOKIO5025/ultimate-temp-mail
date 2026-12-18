module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Accept');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    let path = '/domains';
    if (req.query && req.query.p) path = String(req.query.p);
    if (!path.startsWith('/')) path = '/' + path;
    if (path.includes('..')) {
      return res.status(400).json({ message: 'Invalid path' });
    }

    // Support path with query string inside p
    const target = 'https://api.mail.tm' + path;

    const headers = {
      Accept: 'application/json',
      'User-Agent': 'Mozilla/5.0 (compatible; UltimateTempMail/1.0)',
    };
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      headers['Content-Type'] = 'application/json';
    }
    if (req.headers && req.headers.authorization) {
      headers.Authorization = req.headers.authorization;
    }

    const opts = { method: req.method || 'GET', headers };
    if (opts.method !== 'GET' && opts.method !== 'HEAD' && req.body) {
      opts.body =
        typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    }

    const upstream = await fetch(target, opts);
    const text = await upstream.text();

    // Always expose status for debugging empty bodies
    if (!text || upstream.status >= 400) {
      res.setHeader('Content-Type', 'application/json');
      return res.status(upstream.status).json({
        message: text || ('Empty response from upstream status ' + upstream.status),
        target: target,
        status: upstream.status,
      });
    }

    res.status(upstream.status);
    const ct = upstream.headers.get('content-type');
    if (ct) res.setHeader('Content-Type', ct);
    else res.setHeader('Content-Type', 'application/json');
    return res.send(text);
  } catch (err) {
    return res.status(502).json({
      message: 'Proxy error: ' + (err && err.message ? err.message : String(err)),
    });
  }
};
