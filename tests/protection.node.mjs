import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { checkPublicFiles, robotsTxt } from '../scripts/site-protection.mjs';
import config from '../vercel.json' with { type: 'json' };

function denied(path, headers) {
  return config.routes.some(rule => rule.mitigate?.action === 'deny'
    && new RegExp('^' + rule.src + '$').test(path)
    && rule.has.every(({ key, value }) => new RegExp('^(?:' + value + ')$').test(headers[key] ?? '')));
}

test('AI bots can fetch the policy but not the pages, while Google can index the site', () => {
  const policy = robotsTxt('https://arklabs.my.id');
  assert.match(policy, /User-agent: \*\nAllow: \//);
  assert.match(policy, /User-agent: Google-Extended\n/);
  assert.match(policy, /User-agent: GPTBot\n/);
  assert.match(policy, /Disallow: \/\n\nSitemap: https:\/\/arklabs\.my\.id\/sitemap.xml/);
  assert.equal(robotsTxt(undefined), 'User-agent: *\nDisallow: /\n');
  const bots = Array.from(policy.matchAll(/^User-agent: (.+)$/gm), m => m[1]);
  for (const bot of [...bots, 'HTTrack', 'SiteSucker']) {
    if (['*', 'Google-Extended', 'Applebot-Extended'].includes(bot)) continue;
    const headers = { 'user-agent': 'Mozilla/5.0 (compatible; ' + bot + '/1.0)' };
    assert.equal(denied('/robots.txt', headers), false);
    for (const path of ['/', '/work', '/api/page', '/assets/index.js']) assert.ok(denied(path, headers), bot);
  }
  for (const bot of ['Googlebot', 'Google-InspectionTool', 'Google-Site-Verification', 'bingbot', 'Mozilla/5.0']) {
    for (const path of ['/', '/sitemap.xml', '/googled18487ecc4f9648a.html']) {
      assert.equal(denied(path, { 'user-agent': bot }), false);
    }
  }
});

test('block cross-site embeds without denying normal visits or same-origin assets', () => {
  const embed = { 'sec-fetch-site': 'cross-site', 'sec-fetch-dest': 'image' };
  for (const path of ['/images/test.webp', '/api/image', '/assets/index.js', '/media/intro.mp4', '/fonts/a.woff2']) {
    assert.ok(denied(path, embed));
    assert.equal(denied(path, { ...embed, 'sec-fetch-site': 'same-origin' }), false);
    assert.equal(denied(path, { ...embed, 'sec-fetch-dest': 'document' }), false);
  }
  assert.equal(denied('/about', embed), false);
});

test('reject source files, standalone maps and inline source maps', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'portfolio-test-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await writeFile(join(dir, 'index.js'), 'console.log(1)');
  await checkPublicFiles(dir);
  for (const [file, data] of [['app.tsx', ''], ['app.js.map', '{}'], ['app.js', '//# sourceMappingURL=data:application/json;base64,e30=']]) {
    await writeFile(join(dir, file), data);
    await assert.rejects(checkPublicFiles(dir), /public build/);
    await rm(join(dir, file));
  }
});
