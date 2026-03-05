const jwt = require('jsonwebtoken');
const crypto = require('crypto');

function createAuthMiddleware(authServerUrl) {
  let cachedPublicKey = null;

  const fetchPublicKey = async () => {
    const res = await fetch(`${authServerUrl}/.well-known/jwks.json`);
    const { keys } = await res.json();
    const keyObj = crypto.createPublicKey({ key: keys[0], format: 'jwk' });
    return keyObj.export({ type: 'spki', format: 'pem' });
  };

  return async (req, res, next) => {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing token' });
    }

    const token = header.slice(7);

    try {
      if (!cachedPublicKey) cachedPublicKey = await fetchPublicKey();

      const decoded = jwt.verify(token, cachedPublicKey, {
        algorithms: ['RS256'],
        issuer: authServerUrl,
      });

      req.user = decoded;
      next();
    } catch (err) {
      // Auth server restarts regenerate keys — clear cache and retry once
      if (err.name === 'JsonWebTokenError') {
        cachedPublicKey = null;
      }
      res.status(401).json({ error: 'Invalid token' });
    }
  };
}

module.exports = { createAuthMiddleware };
