import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createChatHandler } from '../api/chat.ts';

async function serve(t, handler) {
  const server = createServer(handler);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  return 'http://127.0.0.1:' + server.address().port;
}

async function send(url, messages, language = 'id') {
  return fetch(url + '/api/chat', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ language, messages }),
  });
}
const user = content => ({ role: 'user', content });

test('local answers, role validation, input limits and throttling', async t => {
  const url = await serve(t, createChatHandler({}));
  const faq = await (await send(url, [user('Siapa Arik?')])).json();
  assert.equal(faq.source, 'faq');
  assert.match(faq.answer, /Arik Riko Prasetya/);
  const digiluh = await (await send(url, [user('What did Arik do on DIGILUH?')], 'en')).json();
  assert.match(digiluh.answer, /existing Flutter project/);
  assert.equal((await send(url, [{ role: 'system', content: 'hello' }])).status, 400);
  assert.equal((await send(url, [user(' ')] )).status, 400);
  assert.equal((await send(url, [user('a'.repeat(601))])).status, 400);
  for (let i = 0; i < 7; i++) await send(url, []);
  assert.equal((await send(url, [user('Hello')])).status, 429);
});

test('chat completions uses the server prompt, forwards bounded history and reports provider outages', async t => {
  let forwarded;
  const provider = await serve(t, async (req, res) => {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    if (forwarded) {
      res.writeHead(503).end('private error');
      return;
    }
    forwarded = { url: req.url, auth: req.headers.authorization, ...JSON.parse(raw) };
    res.end(JSON.stringify({ choices: [{ message: { content: 'Example answer' } }] }));
  });
  const url = await serve(t, createChatHandler({ OPENAI_BASE_URL: provider + '/v1/', OPENAI_MODEL: 'test-model', OPENAI_API_KEY: 'test-key' }));
  const turns = [user('Hi'), { role: 'assistant', content: 'Hello' }, user('Tell me more about his work')];
  const result = await (await send(url, turns, 'en')).json();
  assert.deepEqual(result, { answer: 'Example answer', source: 'ai' });
  assert.equal(forwarded.url, '/v1/chat/completions');
  assert.equal(forwarded.auth, 'Bearer test-key');
  assert.equal(forwarded.model, 'test-model');
  assert.equal(forwarded.messages[0].role, 'system');
  assert.match(forwarded.messages[0].content, /Never impersonate/);
  assert.match(forwarded.messages[0].content, /Role clarifications/);
  assert.match(forwarded.messages[0].content, /\/work\/emahawangsa/);
  assert.deepEqual(forwarded.messages.slice(1), turns);
  const failure = await send(url, [user('Proyek apa yang Arik kerjakan?')]);
  assert.equal(failure.status, 502);
  assert.deepEqual(await failure.json(), { error: 'ai_unavailable' });
});

test('no FAQ fallback for missing production settings, blocked destinations or exhausted tokens', async t => {
  const unavailable = await serve(t, createChatHandler({ VERCEL: '1' }));
  assert.equal((await send(unavailable, [user('Siapa Arik?')])).status, 503);
  const provider = await serve(t, (_, res) => res.end(JSON.stringify({
    choices: [{ finish_reason: 'length', message: { content: '', reasoning_content: 'internal' } }],
  })));
  const chat = await serve(t, createChatHandler({ VERCEL: '1', OPENAI_BASE_URL: provider, OPENAI_API_KEY: 'test', OPENAI_MODEL: 'test' }));
  assert.equal((await send(chat, [user('Siapa Arik?')])).status, 502);
  const local = await serve(t, createChatHandler({ OPENAI_BASE_URL: provider, OPENAI_API_KEY: 'test', OPENAI_MODEL: 'test' }));
  const response = await send(local, [user('Siapa Arik?')]);
  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), { error: 'ai_unavailable' });
});

test('CMS settings persist outside the site, keep keys private and protect provider changes', async t => {
  const { aiSettings } = await import('../cms/ai-settings.ts');
  const { join } = await import('node:path');
  const { tmpdir } = await import('node:os');
  const { mkdtemp, mkdir, readFile, writeFile, rm } = await import('node:fs/promises');
  const dir = await mkdtemp(join(tmpdir(), 'portfolio-ai-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const root = join(dir, 'site');
  const docs = join(root, 'content/chat');
  await mkdir(docs, { recursive: true });
  await writeFile(join(docs, 'rules.md'), 'Initial rules');
  await writeFile(join(docs, 'knowledge.md'), 'Initial knowledge');
  const env = { OPENAI_API_KEY: 'inherited-key', OPENAI_MODEL: 'initial' };
  const open = () => aiSettings(root, env, join(dir, 'home'));
  const settings = open();
  const initial = await settings.read();
  assert(initial.hasKey);
  assert(!JSON.stringify(initial).includes(env.OPENAI_API_KEY));
  const baseUrl = 'https://provider.example/v1';
  await assert.rejects(settings.save({ ...initial, baseUrl }), /new key/);
  await assert.rejects(settings.save({ ...initial, baseUrl: 'http://provider.example/v1' }), /HTTPS/);
  await assert.rejects(settings.save({ ...initial, rules: ' ' }), /Rules/);
  const saved = await settings.save({ ...initial, baseUrl, model: 'my-model', apiKey: 'new-token', rules: 'New rules', knowledge: 'New knowledge' });
  assert(!JSON.stringify(saved).includes('new-token'));
  assert.equal(await readFile(join(docs, 'rules.md'), 'utf8'), 'New rules');
  assert.equal(await readFile(join(docs, 'knowledge.md'), 'utf8'), 'New knowledge');
  await assert.rejects(settings.save(initial), /Reload/);
  await settings.save({ ...saved, apiKey: '', model: 'next-model' });
  const restarted = open();
  assert.deepEqual(await restarted.runtime(), { OPENAI_API_KEY: 'new-token', OPENAI_MODEL: 'next-model', OPENAI_BASE_URL: baseUrl });
  await restarted.save({ ...await restarted.read(), removeKey: true });
  assert.equal((await restarted.runtime()).OPENAI_API_KEY, '');
});

test('production admin authenticates writes, protects the key and updates chat across instances', async t => {
  const { createAdminHandler } = await import('../api/admin.ts');
  const { productionAi } = await import('../server/production-ai.ts');
  const { randomBytes, scryptSync } = await import('node:crypto');
  const salt = randomBytes(16);
  const password = randomBytes(24).toString('base64url');
  const env = {
    CMS_CONFIG_KEY: randomBytes(32).toString('base64url'),
    CMS_PASSWORD_HASH: salt.toString('base64url') + '.' + scryptSync(password, salt, 32).toString('base64url'),
    BLOB_READ_WRITE_TOKEN: 'test',
  };
  let record;
  const store = {
    load: async () => record,
    async write(text, etag) {
      assert.equal(record?.etag, etag);
      record = { text, etag: randomBytes(8).toString('hex') };
      return record.etag;
    },
  };
  const open = () => productionAi(env, store);
  const { productionContent } = await import('../server/production-content.ts');
  let snapshot;
  const content = () => productionContent(env, {
    load: async () => snapshot,
    async write(text, etag) {
      assert.equal(snapshot?.etag, etag);
      snapshot = { text, etag: randomBytes(8).toString('hex') };
      return snapshot.etag;
    },
  });
  const { adminSessions } = await import('../server/admin-sessions.ts');
  let sessionRecord;
  const sessionStore = {
    load: async () => sessionRecord,
    async write(text, etag) {
      assert.equal(sessionRecord?.etag, etag);
      sessionRecord = { text, etag: randomBytes(8).toString('hex') };
      return sessionRecord.etag;
    },
  };
  const sessions = adminSessions(env, sessionStore);
  const url = await serve(t, createAdminHandler(env, open, content, sessions));
  let cookie = '';
  const admin = (method, body, origin = url.replace('http:', 'https:')) => fetch(url + '/api/admin', {
    method, headers: { 'content-type': 'application/json', 'x-cms-request': '1', origin, cookie },
    body: JSON.stringify(body),
  });
  const cms = (method, body, scope = 'content') => fetch(url + '/api/admin?scope=' + scope, {
    method, headers: { 'content-type': 'application/json', 'x-cms-request': '1', origin: url.replace('http:', 'https:'), cookie },
    body: JSON.stringify(body),
  });
  assert.equal((await cms('GET')).status, 401);
  assert.equal((await cms('PUT', {})).status, 401);
  assert.equal((await cms('POST', {}, 'upload')).status, 401);
  assert.deepEqual(await (await admin('GET')).json(), { authenticated: false });
  assert.equal((await admin('PUT', {})).status, 401);
  assert.equal((await admin('POST', { password }, 'https://other.example')).status, 403);
  assert.equal((await admin('POST', { password: 'invalid' })).status, 401);
  const login = await admin('POST', { password });
  assert.equal(login.status, 200);
  const setCookie = login.headers.get('set-cookie');
  assert.match(setCookie, /Secure; HttpOnly; SameSite=Strict/);
  cookie = setCookie.split(';')[0] + 'x';
  assert.equal((await admin('PUT', {})).status, 401);
  cookie = cookie.slice(0, -1);
  const { settings } = await login.json();
  assert.equal((await admin('PUT', { ...settings, baseUrl: 'http://localhost:1234' })).status, 400);
  const result = await admin('PUT', { ...settings, model: 'test', apiKey: 'secret-key',
    rules: 'Custom server instructions', knowledge: '### profile\n- id — Changed response' });
  const updated = (await result.json()).settings;
  assert(updated.hasKey);
  const { sections, revision } = await (await cms('GET')).json();
  assert.deepEqual(Object.keys(sections).sort(), ['profile', 'projects', 'services', 'site']);
  const changes = structuredClone(sections);
  changes.projects.projects[0].slug = 'updated-project';
  changes.services.services[0].proof[0].slug = 'updated-project';
  changes.site.pages[0].title = 'Updated title';
  changes.profile.profile.name = 'Updated profile';
  assert.equal((await cms('POST', { full: 'data:image/webp;base64,ZmFrZQ==' }, 'upload')).status, 422);
  assert.equal((await cms('PUT', { revision, changes: { ai: updated } })).status, 422);
  const invalid = structuredClone(changes);
  invalid.profile.profile.github = 'javascript:alert(1)';
  assert.equal((await cms('PUT', { revision, changes: invalid })).status, 422);
  assert.equal((await cms('PUT', { revision, changes })).status, 200);
  assert.deepEqual(await content().published(), changes);
  assert.equal((await cms('PUT', { revision, changes: sections })).status, 409);
  const refreshed = await (await cms('GET')).json();
  assert.equal((await cms('PUT', { revision: refreshed.revision, changes: sections })).status, 200);
  assert.deepEqual(await content().published(), {});
  assert.deepEqual((await (await admin('GET')).json()).settings, updated);
  assert(!JSON.stringify(updated).includes('secret-key'));
  assert(!record.text.includes('secret-key'));
  assert(!record.text.includes('Changed response'));
  assert.deepEqual((await (await admin('GET')).json()).settings, updated);
  assert.equal((await admin('PUT', settings)).status, 409);
  assert.equal((await admin('PUT', { ...updated, baseUrl: 'https://new.example/v1' })).status, 400);
  assert.equal((await open().runtime()).OPENAI_API_KEY, 'secret-key');
  assert.equal((await open().runtime()).rules, 'Custom server instructions');
  assert.equal((await admin('PUT', { ...updated, removeKey: true })).status, 200);
  const chat = await serve(t, createChatHandler({}, open().runtime));
  const faq = await (await send(chat, [user('Siapa Arik?')])).json();
  assert.deepEqual(faq, { answer: 'Changed response', source: 'faq' });
  const token = cookie.split('=')[1];
  const otherInstance = adminSessions(env, sessionStore);
  assert.equal(await otherInstance.has(token), true);
  assert(!sessionRecord.text.includes(token));
  const logout = await admin('DELETE');
  assert.match(logout.headers.get('set-cookie'), /Max-Age=0/);
  assert.equal(await otherInstance.has(token), false);
  assert.deepEqual(await (await admin('GET')).json(), { authenticated: false });
  assert.equal((await cms('GET')).status, 401);
  assert.equal((await cms('PUT', {})).status, 401);
  assert.equal((await cms('POST', {}, 'upload')).status, 401);
  const again = await admin('POST', { password });
  cookie = again.headers.get('set-cookie').split(';')[0];
  record.text = 'invalid';
  assert.equal((await admin('GET')).status, 503);
  assert.equal((await send(chat, [user('Siapa Arik?')])).status, 503);
});

test('compressed Blob downloads retain the quoted conditional-write version', async () => {
  const { entityTag } = await import('../server/production-ai.ts');
  assert.equal(entityTag('W/"1234"'), '"1234"');
  assert.equal(entityTag('"1234"'), '"1234"');
  assert.throws(() => entityTag(''));
});

test('production provider transport only selects public destinations', async () => {
  const { publicAddress } = await import('../server/ai-transport.ts');
  for (const ip of ['127.0.0.1', '10.0.0.1', '169.254.1.1', '::1', 'fc00::1', '::ffff:127.0.0.1', 'invalid']) {
    assert.equal(publicAddress(ip), false);
  }
  assert.equal(publicAddress('1.1.1.1'), true);
  assert.equal(publicAddress('2606:4700:4700::1111'), true);
});

test('CMS fully decodes images and limits variants before upload', async () => {
  const { webp } = await import('../server/cms-images.ts');
  const { readFile } = await import('node:fs/promises');
  const bytes = await readFile('public/images/meta/og-cover.webp');
  const data = buffer => 'data:image/webp;base64,' + buffer.toString('base64');
  const image = await webp(data(bytes), 1600);
  assert.equal(image.toString('ascii', 8, 12), 'WEBP');
  await assert.rejects(webp(data(bytes), 480));
  const truncated = bytes.subarray(0, 32);
  truncated.writeUInt32LE(truncated.length - 8, 4);
  await assert.rejects(webp(data(truncated), 1600));
});

test('published content remains inert JSON and round-trips literal text in the template', async () => {
  const { htmlPage } = await import('../server/template.ts');
  const template = '<html><head></head><body><!--app-html--></body></html>';
  const description = 'Use </script> and <em> literally. $&';
  const content = { site: { pages: [{ path: '/', title: 'About', description }] } };
  const html = htmlPage({ template, manifest: {} }, '/', '<main></main>', content);
  const embedded = html.match(/id="cms-content">(.+?)<\/script>/)[1];
  assert(!embedded.includes('<'));
  assert.deepEqual(JSON.parse(embedded), content);
});

test('admin sessions expire and logout preserves other signed-in devices', async () => {
  const { adminSessions } = await import('../server/admin-sessions.ts');
  let record;
  const sessions = adminSessions({}, {
    load: async () => record,
    async write(text) { record = { text, etag: 'tag' }; return record.etag; },
  });
  await sessions.issue('expired', Date.now() - 1);
  assert.equal(await sessions.has('expired'), false);
  await sessions.issue('first', Date.now() + 60_000);
  await sessions.issue('second', Date.now() + 60_000);
  await sessions.revoke('first');
  assert.equal(await sessions.has('first'), false);
  assert.equal(await sessions.has('second'), true);
});
