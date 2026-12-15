import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequestGet as authGet } from '../functions/api/auth.js';
import { handleCallback } from '../functions/api/callback.js';

function extractCookieValue(setCookieHeader, name) {
  const match = setCookieHeader?.match(new RegExp(`${name}=([^;]+)`));
  return match ? match[1] : null;
}

test('auth redirects to GitHub OAuth with client_id, redirect_uri, scope, and HttpOnly state cookie', async () => {
  const res = await authGet({
    request: new Request('https://bass-cargo.pages.dev/api/auth?provider=github&scope=repo'),
    env: { GITHUB_CLIENT_ID: 'client-123' },
  });

  assert.equal(res.status, 302);
  const location = new URL(res.headers.get('location'));
  assert.equal(location.origin + location.pathname, 'https://github.com/login/oauth/authorize');
  assert.equal(location.searchParams.get('client_id'), 'client-123');
  assert.equal(location.searchParams.get('redirect_uri'), 'https://bass-cargo.pages.dev/api/callback');
  assert.equal(location.searchParams.get('scope'), 'repo');

  const state = location.searchParams.get('state');
  assert.ok(state && state.length >= 16, 'Expected non-empty random state');
  const setCookie = res.headers.get('set-cookie');
  assert.equal(extractCookieValue(setCookie, 'decap_oauth_state'), state);
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /Secure/i);
  assert.match(setCookie, /SameSite=Lax/i);
});

test('auth returns 500 when GITHUB_CLIENT_ID is missing', async () => {
  const res = await authGet({
    request: new Request('https://bass-cargo.pages.dev/api/auth'),
    env: {},
  });

  assert.equal(res.status, 500);
  const body = await res.text();
  assert.match(body, /GITHUB_CLIENT_ID/);
});

test('callback exchanges code for token via fetch adapter and renders Decap postMessage HTML', async () => {
  const calls = [];
  const fakeFetch = async (url, init) => {
    calls.push({ url, init });
    return new Response(JSON.stringify({ access_token: 'gho_test_token', token_type: 'bearer' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  const res = await handleCallback(
    {
      request: new Request('https://bass-cargo.pages.dev/api/callback?code=code-xyz&state=st-1', {
        headers: { cookie: 'decap_oauth_state=st-1' },
      }),
      env: { GITHUB_CLIENT_ID: 'client-123', GITHUB_CLIENT_SECRET: 'secret-456' },
    },
    fakeFetch
  );

  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /text\/html/);
  assert.match(res.headers.get('cache-control'), /no-store/);
  assert.match(res.headers.get('set-cookie'), /decap_oauth_state=;\s*Max-Age=0/i);

  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://github.com/login/oauth/access_token');
  assert.equal(calls[0].init.method, 'POST');
  const sent = JSON.parse(calls[0].init.body);
  assert.deepEqual(sent, {
    client_id: 'client-123',
    client_secret: 'secret-456',
    code: 'code-xyz',
    redirect_uri: 'https://bass-cargo.pages.dev/api/callback',
  });

  const html = await res.text();
  assert.ok(html.includes('authorizing:github'));
  assert.ok(html.includes('authorization:github:success:'));
  assert.ok(html.includes('"token":"gho_test_token"'));
  assert.ok(html.includes('"provider":"github"'));
  assert.equal(html.includes('secret-456'), false, 'Client secret must never appear in HTML');
});

test('callback handles missing env, missing code, invalid state, and GitHub failures safely', async () => {
  const unconfigured = await handleCallback(
    {
      request: new Request('https://bass-cargo.pages.dev/api/callback?code=c&state=s', {
        headers: { cookie: 'decap_oauth_state=s' },
      }),
      env: { GITHUB_CLIENT_ID: 'client-123' },
    },
    async () => assert.fail('fetch must not run when env secret is missing')
  );
  assert.equal(unconfigured.status, 500);
  assert.match(await unconfigured.text(), /authorization:github:error:/);

  const env = { GITHUB_CLIENT_ID: 'client-123', GITHUB_CLIENT_SECRET: 'secret-456' };

  const missingCode = await handleCallback(
    {
      request: new Request('https://bass-cargo.pages.dev/api/callback?state=s', {
        headers: { cookie: 'decap_oauth_state=s' },
      }),
      env,
    },
    async () => assert.fail('fetch must not run without code')
  );
  assert.equal(missingCode.status, 400);

  const badState = await handleCallback(
    {
      request: new Request('https://bass-cargo.pages.dev/api/callback?code=c&state=wrong', {
        headers: { cookie: 'decap_oauth_state=expected' },
      }),
      env,
    },
    async () => assert.fail('fetch must not run on state mismatch')
  );
  assert.equal(badState.status, 403);

  const denied = await handleCallback(
    {
      request: new Request('https://bass-cargo.pages.dev/api/callback?error=access_denied&error_description=User%20canceled'),
      env,
    },
    async () => assert.fail('fetch must not run on OAuth error query')
  );
  assert.equal(denied.status, 401);
  assert.match(await denied.text(), /authorization:github:error:/);

  const githubError = await handleCallback(
    {
      request: new Request('https://bass-cargo.pages.dev/api/callback?code=c&state=s', {
        headers: { cookie: 'decap_oauth_state=s' },
      }),
      env,
    },
    async () =>
      new Response(JSON.stringify({ error: 'bad_verification_code', error_description: 'The code passed is incorrect.' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
  );
  assert.equal(githubError.status, 401);
  const errBody = await githubError.text();
  assert.match(errBody, /authorization:github:error:/);
  assert.equal(errBody.includes('secret-456'), false);

  const networkDown = await handleCallback(
    {
      request: new Request('https://bass-cargo.pages.dev/api/callback?code=c&state=s', {
        headers: { cookie: 'decap_oauth_state=s' },
      }),
      env,
    },
    async () => {
      throw new Error('ECONNRESET');
    }
  );
  assert.equal(networkDown.status, 502);
  const netBody = await networkDown.text();
  assert.match(netBody, /authorization:github:error:/);
  assert.equal(netBody.includes('secret-456'), false);
});
