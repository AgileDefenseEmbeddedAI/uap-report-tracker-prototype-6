import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { authenticator } from 'otplib';
import { createApp } from '../app';
import { getDb } from '../db';
import { seedIfEmpty, DEMO_TOTP_SECRET } from '../seed';

const app = createApp();

beforeAll(async () => {
  await seedIfEmpty(getDb());
});

// Returns a supertest agent that is fully authenticated as the given user.
async function loginAs(username: string, password: string) {
  const agent = request.agent(app);

  await agent.post('/api/v1/auth/login')
    .send({ username, password })
    .expect(200);

  const token = authenticator.generate(DEMO_TOTP_SECRET);
  await agent.post('/api/v1/auth/verify-mfa')
    .send({ token })
    .expect(200);

  return agent;
}

describe('RBAC — role-gated API routes', () => {
  it('Submitter cannot PATCH a report (403)', async () => {
    const submitter = await loginAs('submitter', 'Submit123!');
    const res = await submitter
      .patch('/api/v1/reports/1')
      .send({ annotation: 'test note' });
    expect(res.status).toBe(403);
  });

  it('Submitter cannot DELETE a report (403)', async () => {
    const submitter = await loginAs('submitter', 'Submit123!');
    const res = await submitter.delete('/api/v1/reports/1');
    expect(res.status).toBe(403);
  });

  it('Reviewer cannot access GET /audit-log (403)', async () => {
    const reviewer = await loginAs('reviewer', 'Review123!');
    const res = await reviewer.get('/api/v1/audit');
    expect(res.status).toBe(403);
  });

  it('Administrator can PATCH a report (200)', async () => {
    const admin = await loginAs('admin', 'Admin123!');
    const res = await admin
      .patch('/api/v1/reports/1')
      .send({ annotation: 'admin note' });
    expect(res.status).toBe(200);
  });

  it('Administrator can access GET /audit-log (200)', async () => {
    const admin = await loginAs('admin', 'Admin123!');
    const res = await admin.get('/api/v1/audit');
    expect(res.status).toBe(200);
  });

  it('Administrator can DELETE a report (200)', async () => {
    const admin = await loginAs('admin', 'Admin123!');
    // Use report id 10 (last seeded) to avoid breaking other tests
    const res = await admin.delete('/api/v1/reports/10');
    expect(res.status).toBe(200);
  });

  it('Unauthenticated request to /reports returns 401', async () => {
    const res = await request(app).get('/api/v1/reports');
    expect(res.status).toBe(401);
  });
});
