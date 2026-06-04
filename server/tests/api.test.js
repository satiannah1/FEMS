/**
 * RESTful API integration tests — run with server + MongoDB up:
 *   npm run dev   (terminal 1)
 *   npm run test:api   (terminal 2)
 */
import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';

const BASE = process.env.API_BASE || 'http://localhost:5000/api';
let adminToken = '';
let userToken = '';

async function req(method, path, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data, headers: res.headers };
}

describe('TWZ Fire API — health & docs', () => {
  it('GET /api/health returns 200', async () => {
    const { status, data } = await req('GET', '/health');
    assert.equal(status, 200);
    assert.equal(data.status, 'ok');
  });
});

describe('Auth endpoints', () => {
  const suffix = Date.now();
  const adminEmail = `admin.test.${suffix}@twz.test`;
  const userEmail = `user.test.${suffix}@twz.test`;

  before(async () => {
    // Register public user
    const reg = await req('POST', '/auth/register', {
      firstName: 'Test',
      lastName: 'User',
      email: userEmail,
      password: 'test123456',
    });
    if (reg.status === 201) userToken = reg.data.token;
  });

  it('POST /auth/login rejects bad credentials', async () => {
    const { status } = await req('POST', '/auth/login', {
      email: 'nobody@twz.test',
      password: 'wrong',
    });
    assert.equal(status, 401);
  });

  it('GET /auth/me requires token', async () => {
    const { status } = await req('GET', '/auth/me');
    assert.equal(status, 401);
  });

  it('GET /auth/me returns user with valid token', async () => {
    if (!userToken) return;
    const { status, data } = await req('GET', '/auth/me', null, userToken);
    assert.equal(status, 200);
    assert.ok(data.user.email);
  });

  it('GET list endpoints use pagination limit default 5', async () => {
    if (!userToken) return;
    const { status, data } = await req('GET', '/extinguishers', null, userToken);
    assert.equal(status, 200);
    assert.equal(data.pagination.limit, 5);
  });
});

describe('Reports endpoints', () => {
  it('GET /reports/preview requires auth', async () => {
    const { status } = await req('GET', '/reports/preview?period=daily');
    assert.equal(status, 401);
  });

  it('GET /reports/preview returns stock summary when authenticated', async () => {
    if (!userToken) return;
    const { status, data } = await req('GET', '/reports/preview?period=monthly', null, userToken);
    assert.equal(status, 200);
    assert.ok(data.stock);
    assert.ok(['daily', 'monthly', 'yearly'].includes(data.period));
  });
});

describe('Swagger OpenAPI', () => {
  it('GET /api-docs.json exposes OpenAPI spec', async () => {
    const res = await fetch(`${BASE.replace('/api', '')}/api-docs.json`);
    assert.equal(res.status, 200);
    const spec = await res.json();
    assert.ok(spec.openapi);
    assert.ok(spec.paths['/api/health'] || spec.paths['/api/auth/login']);
  });
});
