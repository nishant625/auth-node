# @nishant625/auth-node

Express middleware for JWT verification. Fetches the public key from your auth server's JWKS endpoint automatically — no manual key configuration needed.

Works with Sentinel or any RS256 OIDC-compatible auth server.

## Install

```bash
npm install @nishant625/auth-node
```

## Usage

```js
const express = require('express')
const { createAuthMiddleware } = require('@nishant625/auth-node')

const app = express()
const requireAuth = createAuthMiddleware('http://localhost:4000')

// Protect a route
app.get('/api/me', requireAuth, (req, res) => {
  res.json({ user: req.user })
})

// Protect all routes under a prefix
app.use('/api', requireAuth)
```

## `req.user`

After the middleware runs, `req.user` contains the decoded JWT payload:

```json
{
  "sub": "1",
  "email": "alice@example.com",
  "aud": "clt_your_client_id",
  "scope": "openid",
  "iat": 1234567890,
  "exp": 1234568790,
  "iss": "http://localhost:4000"
}
```

## How it works

1. Reads the `Authorization: Bearer <token>` header
2. Fetches the public key from `{authServerUrl}/.well-known/jwks.json` (cached in memory)
3. Verifies the RS256 JWT signature using the public key
4. Checks `exp` and `iss` claims
5. Attaches the decoded payload to `req.user` and calls `next()`

Returns `401` if the token is missing, invalid, or expired.

## Key caching and rotation

The public key is cached after the first fetch. If verification fails with a `JsonWebTokenError` (e.g. after an auth server restart that generates a new key pair), the cache is cleared automatically. The client just needs to re-authenticate to get a new token signed with the new key.

In production with persistent keys (see [Sentinel docs](https://github.com/nishant625/sentinel)) this never happens — the key stays the same across restarts.
