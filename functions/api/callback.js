const GITHUB_TOKEN_URL = 'https://github.com/login/oauth/access_token';
const STATE_COOKIE = 'decap_oauth_state';

function parseCookie(cookieHeader, name) {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) return rest.join('=');
  }
  return null;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJsonForScript(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function renderOAuthResponse(status, kind, payload, displayText, isHttps) {
  const secureFlag = isHttps ? '; Secure' : '';
  const clearCookie = `${STATE_COOKIE}=; Max-Age=0; HttpOnly; SameSite=Lax; Path=/api/callback${secureFlag}`;
  const serialized = safeJsonForScript(payload);
  const safeKind = kind === 'success' ? 'success' : 'error';

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>GitHub OAuth</title>
</head>
<body>
  <p>${escapeHtml(displayText)}</p>
  <script>
    (function () {
      var message = 'authorization:github:${safeKind}:' + JSON.stringify(${serialized});
      function receiveMessage(event) {
        if (!window.opener || event.source !== window.opener || event.origin !== window.location.origin) return;
        window.opener.postMessage(message, event.origin);
        window.removeEventListener('message', receiveMessage, false);
        setTimeout(function () { window.close(); }, 300);
      }
      window.addEventListener('message', receiveMessage, false);
      if (window.opener) {
        window.opener.postMessage('authorizing:github', window.location.origin);
      }
    })();
  </script>
</body>
</html>`;

  return new Response(html, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'",
      'Set-Cookie': clearCookie,
    },
  });
}

/** Exchanges the GitHub OAuth code for a token and returns Decap CMS postMessage HTML. */
export async function handleCallback({ request, env }, fetchImpl = globalThis.fetch) {
  const url = new URL(request.url);
  const isHttps = url.protocol === 'https:';
  const fail = (status, message) =>
    renderOAuthResponse(status, 'error', { message }, message, isHttps);

  const clientId = env?.GITHUB_CLIENT_ID?.trim();
  const clientSecret = env?.GITHUB_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return fail(500, 'OAuth server is missing GITHUB_CLIENT_ID or GITHUB_CLIENT_SECRET.');
  }

  const oauthError = url.searchParams.get('error');
  if (oauthError) {
    const desc = url.searchParams.get('error_description') || oauthError;
    return fail(401, `GitHub OAuth denied: ${desc}`);
  }

  const expectedState = parseCookie(request.headers.get('cookie'), STATE_COOKIE);
  const returnedState = url.searchParams.get('state');
  if (!expectedState || !returnedState || expectedState !== returnedState) {
    return fail(403, 'Invalid or expired OAuth state.');
  }

  const code = url.searchParams.get('code');
  if (!code) {
    return fail(400, 'Missing authorization code.');
  }

  let tokenResponse;
  try {
    tokenResponse = await fetchImpl(GITHUB_TOKEN_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'User-Agent': 'bass-cargo-decap-oauth',
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: `${url.origin}/api/callback`,
      }),
    });
  } catch {
    return fail(502, 'Failed to reach GitHub OAuth token endpoint.');
  }

  let data;
  try {
    data = await tokenResponse.json();
  } catch {
    return fail(502, 'Invalid JSON response from GitHub OAuth.');
  }

  if (!tokenResponse.ok) {
    return fail(502, data?.error_description || data?.error || 'GitHub OAuth token request failed.');
  }

  if (data?.error || !data?.access_token) {
    return fail(401, data?.error_description || data?.error || 'GitHub did not return an access token.');
  }

  return renderOAuthResponse(
    200,
    'success',
    { token: data.access_token, provider: 'github' },
    'Authorization complete. You can close this window.',
    isHttps
  );
}

/** Cloudflare Pages Function entrypoint for GET /api/callback. */
export function onRequestGet(context) {
  return handleCallback(context);
}
