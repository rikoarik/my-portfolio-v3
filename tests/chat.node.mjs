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

test('production never substitutes a local FAQ for missing settings or exhausted tokens', async t => {
  const unavailable = await serve(t, createChatHandler({ VERCEL: '1' }));
  assert.equal((await send(unavailable, [user('Siapa Arik?')])).status, 503);
  const provider = await serve(t, (_, res) => res.end(JSON.stringify({
    choices: [{ finish_reason: 'length', message: { content: '', reasoning_content: 'internal' } }],
  })));
  const chat = await serve(t, createChatHandler({ VERCEL: '1', OPENAI_BASE_URL: provider, OPENAI_API_KEY: 'test', OPENAI_MODEL: 'test' }));
  const response = await send(chat, [user('Siapa Arik?')]);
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
  const url = await serve(t, createAdminHandler(env, open));
  let cookie = '';
  const admin = (method, body, origin = url.replace('http:', 'https:')) => fetch(url + '/api/admin', {
    method, headers: { 'content-type': 'application/json', 'x-cms-request': '1', origin, cookie },
    body: JSON.stringify(body),
  });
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
  const logout = await admin('DELETE');
  assert.match(logout.headers.get('set-cookie'), /Max-Age=0/);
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
