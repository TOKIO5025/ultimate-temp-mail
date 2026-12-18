module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Accept');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    let path = '/domains';
    if (req.query && req.query.p) {
      path = String(req.query.p);
    } else if (req.url) {
      try {
        const u = new URL(req.url, 'http://x');
        if (u.searchParams.get('p')) path = u.searchParams.get('p');
      } catch (e) {}
    }
    if (!path.startsWith('/')) path = '/' + path;
    if (path.includes('..')) {
      return res.status(400).json({ message: 'Invalid path' });
    }

    const target = 'https://api.mail.tm' + path;

    const headers = {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'User-Agent': 'UltimateTempMail/1.0',
    };
    if (req.headers && req.headers.authorization) {
      headers.Authorization = req.headers.authorization;
    }

    const opts = { method: req.method || 'GET', headers };
    if (opts.method !== 'GET' && opts.method !== 'HEAD') {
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
    else res.setHeader('Content-Type', 'application/json');
    return res.send(text);
  } catch (err) {
    return res.status(502).json({
      message: 'Proxy error: ' + (err && err.message ? err.message : String(err)),
    });
  }
};
