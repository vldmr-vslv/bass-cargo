const GITHUB_AUTHORIZE_URL = 'https://github.com/login/oauth/authorize';
const STATE_COOKIE = 'decap_oauth_state';

/** Redirects the Decap CMS popup to GitHub OAuth with a per-request CSRF state cookie. */
export async function onRequestGet({ request, env }) {
  const clientId = env?.GITHUB_CLIENT_ID?.trim();
  if (!clientId) {
    return new Response('OAuth configuration error: missing GITHUB_CLIENT_ID', {
      status: 500,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  }

  const url = new URL(request.url);
  const state = crypto.randomUUID();
  const scope = url.searchParams.get('scope') || 'repo,user';

  const authorizeUrl = new URL(GITHUB_AUTHORIZE_URL);
  authorizeUrl.searchParams.set('client_id', clientId);
  authorizeUrl.searchParams.set('redirect_uri', `${url.origin}/api/callback`);
  authorizeUrl.searchParams.set('scope', scope);
  authorizeUrl.searchParams.set('state', state);

  const secureFlag = url.protocol === 'https:' ? '; Secure' : '';
  const cookie = `${STATE_COOKIE}=${state}; HttpOnly; SameSite=Lax; Path=/api/callback; Max-Age=600${secureFlag}`;

  return new Response(null, {
    status: 302,
    headers: {
      Location: authorizeUrl.toString(),
      'Set-Cookie': cookie,
      'Cache-Control': 'no-store',
    },
  });
}
