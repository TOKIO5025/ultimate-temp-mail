module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Accept');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    let path = req.query.p || '/domains';
    if (typeof path !== 'string') path = '/' + path.join('/');
    if (!path.startsWith('/')) path = '/' + path;

    // block weird paths
    if (path.includes('..')) {
      return res.status(400).json({ message: 'Invalid path' });
    }

    const target = 'https://api.mail.tm' + path;

    const headers = {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'User-Agent': 'Mozilla/5.0 UltimateTempMailProxy',
    };
    if (req.headers.authorization) {
      headers.Authorization = req.headers.authorization;
    }

    const opts = { method: req.method, headers };
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      if (req.body) {
        opts.body =
          typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
      }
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
