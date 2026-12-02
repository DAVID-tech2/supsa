import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import type { AddressInfo } from 'node:net';

process.env.SUPSA_AUTOSTART = 'false';
process.env.FIREBASE_SERVICE_ACCOUNT_JSON = '';
process.env.FIREBASE_PROJECT_ID = '';
process.env.FIREBASE_CLIENT_EMAIL = '';
process.env.FIREBASE_PRIVATE_KEY = '';
const TEST_DB_PATH = path.join(os.tmpdir(), `supsa-test-${Date.now()}.json`);
process.env.SUPSA_DB_FILE = TEST_DB_PATH;

async function startTestServer() {
  const { createApp } = await import('../src/index.js');
  const { ensureInitialSeedData } = await import('../src/seed/initialData.js');
  const { castSecretBallotTransaction, listCollection } = await import('../src/services/dataStore.js');

  await ensureInitialSeedData();
  const app = createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    castSecretBallotTransaction,
    listCollection,
    close: () =>
      new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      ),
  };
}

test('SUPSA API integration checks', async (t) => {
  const srv = await startTestServer();
  t.after(async () => {
    await srv.close();
    if (fs.existsSync(TEST_DB_PATH)) {
      fs.unlinkSync(TEST_DB_PATH);
    }
  });

  await t.test('GET /api/health returns service ok', async () => {
    const res = await fetch(`${srv.baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const json = (await res.json()) as { status: string; service: string };
    assert.equal(json.status, 'ok');
    assert.equal(json.service, 'SUPSA Backend API');
  });

  await t.test('GET /api/public/site-data returns seeded homepage, leadership count & news', async () => {
    const res = await fetch(`${srv.baseUrl}/api/public/site-data`);
    assert.equal(res.status, 200);
    const json = (await res.json()) as {
      homepage: { heroSlides: unknown[]; presidentName: string };
      statistics: {
        members: number;
        publicResources: number;
        completedProjects: number;
        platformAccess: string;
      };
      leadershipCount: number;
      latestNews: unknown[];
    };
    assert.equal(json.homepage.heroSlides.length, 5);
    assert.equal(json.statistics.members, 125);
    assert.equal(json.statistics.publicResources, 25);
    assert.equal(json.statistics.completedProjects, 13);
    assert.equal(json.statistics.platformAccess, '24/7');
    assert.equal(json.leadershipCount, 11);
    assert.ok(json.latestNews.length >= 3);
  });

  await t.test('Protected routes reject unauthenticated requests', async () => {
    const res = await fetch(`${srv.baseUrl}/api/portal/dashboard`);
    assert.equal(res.status, 401);

    const adminRes = await fetch(`${srv.baseUrl}/api/admin/overview`);
    assert.equal(adminRes.status, 401);
  });

  await t.test('POST /api/auth/login-initiate enforces first-login flow for SUPSA-ADMIN-0001 and rejects unknown IDs', async () => {
    const badRes = await fetch(`${srv.baseUrl}/api/auth/login-initiate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: 'NON-EXISTENT-9999',
        password: 'wrong-password',
      }),
    });
    assert.equal(badRes.status, 401);

    const adminInit = await fetch(`${srv.baseUrl}/api/auth/login-initiate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: 'SUPSA-ADMIN-0001',
        password: 'SUPSA-ADMIN-0001',
      }),
    });
    assert.equal(adminInit.status, 200);
    const initJson = (await adminInit.json()) as {
      status: string;
      challengeToken: string;
      accountPreview: { identifier: string; role: string };
    };
    assert.equal(initJson.status, 'FIRST_LOGIN_VERIFICATION');
    assert.ok(initJson.challengeToken);
    assert.equal(initJson.accountPreview.identifier, 'SUPSA-ADMIN-0001');
    assert.equal(initJson.accountPreview.role, 'super_admin');
  });

  await t.test('Secret ballot transaction enforces single vote and omits voter UID from ballot doc', async () => {
    const electionId = `test-elec-${Date.now()}`;
    const voterUid = 'test-voter-uid-1';

    await srv.castSecretBallotTransaction({
      electionId,
      uid: voterUid,
      choices: { pos1: 'candA' },
    });

    await assert.rejects(
      () =>
        srv.castSecretBallotTransaction({
          electionId,
          uid: voterUid,
          choices: { pos1: 'candB' },
        }),
      /ALREADY_VOTED/
    );

    const ballots = await srv.listCollection<Record<string, unknown>>('electionBallots');
    const created = ballots.find((b) => b.electionId === electionId);
    assert.ok(created);
    assert.equal('uid' in created, false);
    assert.equal('voterUid' in created, false);
  });

  await t.test('GET /api/public/projects and /api/public/leadership reflect updated portraits & projects endpoint', async () => {
    const projRes = await fetch(`${srv.baseUrl}/api/public/projects`);
    assert.equal(projRes.status, 200);
    const projJson = await projRes.json();
    assert.ok(Array.isArray(projJson));

    const leadRes = await fetch(`${srv.baseUrl}/api/public/leadership`);
    assert.equal(leadRes.status, 200);
    const leaders = (await leadRes.json()) as Array<{ name: string; photoUrl?: string }>;
    const golooba = leaders.find((l) => l.name === 'Golooba Anthony');
    const jovin = leaders.find((l) => l.name === 'Sekabembe Jovin');
    const anitah = leaders.find((l) => l.name === 'Nakawooya Anitah Desire');
    const reagan = leaders.find((l) => l.name === 'Kyamulamira Reagan');
    assert.equal(golooba?.photoUrl, '/assets/leadership/golooba-anthony.jpg');
    assert.equal(jovin?.photoUrl, '/assets/leadership/sekabembe-jovin.jpg');
    assert.equal(anitah?.photoUrl, '/assets/leadership/nakawooya-anitah.jpg');
    assert.equal(reagan?.photoUrl, '/assets/leadership/kyamulamira-reagan.jpg');
    const denise = leaders.find((l) => l.name === 'Sebuwuufu Denise Zalwango');
    assert.equal(denise?.photoUrl, '/assets/leadership/president-denise.jpg');
  });

  await t.test('POST /api/pharmify/chat responds using RAG fallback safely', async () => {
    const res = await fetch(`${srv.baseUrl}/api/pharmify/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: 'Who is SUPSA and what is the vision and mission?',
      }),
    });
    assert.equal(res.status, 200);
    const json = (await res.json()) as { answer: string; sources: unknown[] };
    assert.ok(typeof json.answer === 'string' && json.answer.length > 20);
    assert.ok(Array.isArray(json.sources));
  });

  await t.test('errorHandler returns 413 for payload-too-large errors', async () => {
    const { errorHandler } = await import('../src/middleware/errorHandler.js');
    let statusCode = 0;
    let body: unknown = null;
    const mockRes = {
      status(code: number) {
        statusCode = code;
        return this;
      },
      json(payload: unknown) {
        body = payload;
        return this;
      },
    };
    errorHandler(
      { type: 'entity.too.large', status: 413 },
      {} as never,
      mockRes as never,
      (() => {}) as never
    );
    assert.equal(statusCode, 413);
    assert.deepEqual(body, {
      error: 'Uploaded file exceeds the maximum allowed size of 25MB.',
    });
  });

  await t.test('CSV parser handles 5-year BPharm defaultYearOfStudy & Seeta reg number formats', async () => {
    const { parseAndValidateStudentCsv } = await import('../src/services/csvService.js');
    const csv =
      'registrationNumber,fullName\n' +
      '26/08/BPH/UG/0051,Jane Doe\n' +
      '25/08/BPH/U/0006,John Smith\n';
    const result = parseAndValidateStudentCsv(csv, new Set(), {
      defaultYearOfStudy: 'Year 5',
    });
    assert.equal(result.validRows.length, 2);
    assert.equal(result.validRows[0].registrationNumber, '26/08/BPH/UG/0051');
    assert.equal(result.validRows[0].yearOfStudy, 'Year 5');
    assert.equal(result.validRows[1].registrationNumber, '25/08/BPH/U/0006');
  });

  await t.test('GET /api/public/blog includes the 3 published pharmacy blogs', async () => {
    const res = await fetch(`${srv.baseUrl}/api/public/blog`);
    assert.equal(res.status, 200);
    const blogs = (await res.json()) as Array<{ slug: string }>;
    const slugs = new Set(blogs.map((b) => b.slug));
    assert.ok(slugs.has('fighting-antimicrobial-resistance-in-uganda'));
    assert.ok(slugs.has('managing-common-conditions-safely'));
    assert.ok(slugs.has('top-free-digital-tools-every-university-pharmacy-student-should-know'));
  });
});
