import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createDatabase } from '../src/db/connection.js';
import { seedPhrasebook } from '../src/db/seed.js';
import { createApp } from '../src/app.js';

let db;
let server;
let baseUrl;

async function request(method, path, body) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  return { status: res.status, data };
}

before(async () => {
  db = createDatabase(':memory:');
  const firstSeed = seedPhrasebook(db);
  assert.ok(firstSeed.totalSeedPhrases >= 50, 'Should seed rich multilingual phrases');

  // Verify seed idempotency
  const secondSeed = seedPhrasebook(db);
  assert.equal(secondSeed.phrasesInserted, 0, 'Re-running seed must not duplicate rows');

  const app = createApp(db, { corsOrigins: ['http://127.0.0.1:5173'] });
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  db.close();
});

describe('Smart Travel Phrasebook API', () => {
  it('GET /api/health reports connected database', async () => {
    const res = await request('GET', '/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.data.status, 'ok');
    assert.equal(res.data.database, 'connected');
  });

  it('GET /api/phrasebook/meta returns languages, categories, and counts', async () => {
    const res = await request('GET', '/api/phrasebook/meta');
    assert.equal(res.status, 200);
    assert.equal(res.data.languages.length, 6);
    assert.equal(res.data.categories.length, 6);
    assert.ok(res.data.summary.totalPhrases >= 50);
    assert.ok(res.data.summary.emergencyPhrases >= 6);
  });

  it('filters phrases by language, category, emergency flag, and search query', async () => {
    const jaRes = await request('GET', '/api/phrasebook/phrases?language=ja');
    assert.equal(jaRes.status, 200);
    assert.ok(jaRes.data.phrases.length > 0);
    assert.ok(jaRes.data.phrases.every((p) => p.languageCode === 'ja'));

    const emRes = await request('GET', '/api/phrasebook/phrases?emergencyOnly=true');
    assert.equal(emRes.status, 200);
    assert.ok(emRes.data.phrases.length > 0);
    assert.ok(emRes.data.phrases.every((p) => p.isEmergency));

    const searchRes = await request('GET', '/api/phrasebook/phrases?search=passport');
    assert.equal(searchRes.status, 200);
    assert.ok(searchRes.data.phrases.length >= 1);
  });

  it('rejects invalid phrase creation with 400 validation details', async () => {
    const res = await request('POST', '/api/phrasebook/phrases', {
      languageCode: 'ja',
      categorySlug: 'essentials',
      englishText: 'A',
      translatedText: '',
    });
    assert.equal(res.status, 400);
    assert.ok(Array.isArray(res.data.error.details));
    assert.ok(res.data.error.details.length >= 2);
  });

  it('rejects unknown language code on creation', async () => {
    const res = await request('POST', '/api/phrasebook/phrases', {
      languageCode: 'zz',
      categorySlug: 'essentials',
      englishText: 'Test phrase',
      translatedText: 'Test',
    });
    assert.equal(res.status, 400);
    assert.match(res.data.error.message, /Unknown language/);
  });

  it('supports full CRUD lifecycle for custom phrases and bookmarking', async () => {
    // Create
    const createdRes = await request('POST', '/api/phrasebook/phrases', {
      languageCode: 'es',
      categorySlug: 'dining',
      englishText: 'Do you have gluten-free bread?',
      translatedText: '¿Tienen pan sin gluten?',
      pronunciation: 'tye-nen pan sin gloo-ten?',
      usageNote: 'Helpful for celiac or gluten-sensitive travelers.',
      formality: 'polite',
      isEmergency: true,
      isBookmarked: false,
    });
    assert.equal(createdRes.status, 201);
    const id = createdRes.data.phrase.id;
    assert.equal(createdRes.data.phrase.isCustom, true);

    // Read
    const readRes = await request('GET', `/api/phrasebook/phrases/${id}`);
    assert.equal(readRes.status, 200);
    assert.equal(readRes.data.phrase.englishText, 'Do you have gluten-free bread?');

    // Bookmark toggle
    const bmRes = await request('PATCH', `/api/phrasebook/phrases/${id}/bookmark`, {
      isBookmarked: true,
    });
    assert.equal(bmRes.status, 200);
    assert.equal(bmRes.data.phrase.isBookmarked, true);

    // Filter bookmarkedOnly
    const listBm = await request('GET', '/api/phrasebook/phrases?bookmarkedOnly=true');
    assert.equal(listBm.status, 200);
    assert.ok(listBm.data.phrases.some((p) => p.id === id));

    // Edit custom phrase
    const patchRes = await request('PATCH', `/api/phrasebook/phrases/${id}`, {
      pronunciation: 'tee-eh-nen pan sin gloo-ten?',
      usageNote: 'Updated pronunciation hint.',
    });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.data.phrase.pronunciation, 'tee-eh-nen pan sin gloo-ten?');

    // Delete custom phrase
    const delRes = await request('DELETE', `/api/phrasebook/phrases/${id}`);
    assert.equal(delRes.status, 204);

    // Confirm deleted
    const afterDel = await request('GET', `/api/phrasebook/phrases/${id}`);
    assert.equal(afterDel.status, 404);
  });

  it('protects built-in seed phrases from text edits and deletion, but allows bookmarking', async () => {
    const listRes = await request('GET', '/api/phrasebook/phrases?language=ja');
    const seedPhrase = listRes.data.phrases.find((p) => !p.isCustom);
    assert.ok(seedPhrase, 'Expected a built-in Japanese seed phrase');

    const editAttempt = await request('PATCH', `/api/phrasebook/phrases/${seedPhrase.id}`, {
      englishText: 'Hijacked',
    });
    assert.equal(editAttempt.status, 403);

    const deleteAttempt = await request('DELETE', `/api/phrasebook/phrases/${seedPhrase.id}`);
    assert.equal(deleteAttempt.status, 403);

    const bookmarkAttempt = await request('PATCH', `/api/phrasebook/phrases/${seedPhrase.id}/bookmark`, {
      isBookmarked: true,
    });
    assert.equal(bookmarkAttempt.status, 200);
    assert.equal(bookmarkAttempt.data.phrase.isBookmarked, true);
  });

  it('rejects invalid IDs gracefully with 400', async () => {
    const res = await request('GET', '/api/phrasebook/phrases/not-a-number');
    assert.equal(res.status, 400);
  });
});
