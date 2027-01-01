import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { request } from 'node:http';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import express from 'express';
import { serveSite } from './publicSite.mjs';
import { scheduler } from './jobs.mjs';

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'public-site-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const app = express();
  serveSite(app, root);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  function get(path, headers = {}) {
    return new Promise((resolve, reject) => {
      request('http://127.0.0.1:' + server.address().port + path, { method: 'GET', headers }, async res => {
        let body = '';
        for await (const chunk of res) body += chunk;
        resolve({ status: res.statusCode, headers: res.headers, body });
      }).on('error', reject).end();
    });
  }
  return { root, get };
}

test('readiness follows the served release during a rebuild and after failure', async t => {
  const { root, get } = await fixture(t);
  assert.equal((await get('/healthz')).status, 503);
  await mkdir(join(root, 'current'));
  await writeFile(join(root, 'current/index.html'), 'live');
  const build = Promise.withResolvers();
  const jobs = scheduler(() => build.promise);
  const running = jobs.publish();
  assert.equal((await get('/healthz')).status, 200);
  build.reject(Error('test build failure'));
  await running;
  assert.equal(jobs.status.site, 'failed');
  assert.equal((await get('/healthz')).status, 200);
  assert.equal((await get('/')).body, 'live');
});

test('release switch retains hashed chunks but never old HTML or unversioned assets', async t => {
  const { root, get } = await fixture(t);
  for (const dir of ['current','previous']) await mkdir(join(root, dir, 'assets'), { recursive: true });
  await writeFile(join(root, 'current/404.html'), 'missing');
  for (const file of ['draft.html','assets/main.js','assets/chunk-abcd1234.js']) {
    await writeFile(join(root, 'previous', file), 'old');
  }
  const asset = await get('/assets/chunk-abcd1234.js');
  assert.equal(asset.body, 'old');
  assert.match(asset.headers['cache-control'], /immutable/);
  assert.equal((await get('/assets/chunk-abcd1234.js', { 'if-none-match': asset.headers.etag })).status, 304);
  for (const path of ['/draft.html','/assets/main.js','/previous/draft.html']) {
    const result = await get(path);
    assert.equal(result.status, 404);
    assert.equal(result.body, 'missing');
  }
});

test('a burst of 1000 publish events queues only one follow-up build', async () => {
  let calls = 0;
  const gate = Promise.withResolvers();
  const jobs = scheduler(async () => { calls++; await gate.promise; });
  const first = jobs.publish();
  const burst = Array.from({ length: 1000 }, () => jobs.publish());
  await Promise.resolve();
  assert.equal(calls, 1);
  gate.resolve();
  await Promise.all([first, ...burst]);
  assert.equal(calls, 2);
  assert.ok(Number.isFinite(Date.parse(jobs.status.site)));
});

test('all generated HTML pages survive concurrent requests through the public router', async t => {
  const { symlink, readdir } = await import('node:fs/promises');
  const { resolve } = await import('node:path');
  const { root, get } = await fixture(t);
  await symlink(resolve('dist'), join(root, 'current'), 'dir');
  const pages = (await readdir('dist', { recursive: true })).filter(file => file.endsWith('.html'));
  assert.ok(pages.length > 0);
  for (let offset=0; offset<pages.length; offset+=24) {
    await Promise.all(pages.slice(offset,offset+24).map(async file => {
      const url = '/'+file.replaceAll('\\','/').replace(/index\.html$/, '');
      const result = await get(url);
      assert.equal(result.status, 200, url);
      assert.match(result.headers['content-type'], /^text\/html/, url);
      assert.match(result.body, /<html\b/i, url);
      assert.equal(result.headers['x-content-type-options'], 'nosniff');
    }));
  }
});

test('temporary login records expire at the boundary and remain bounded', async () => {
  const { expiringEntries } = await import('./access.mjs');
  let now = 0;
  const cache = expiringEntries(2, 100, () => now);
  cache.put('first', 1);
  cache.put('second', 2);
  now = 10;
  cache.put('third', 3);
  assert.equal(cache.get('first'), undefined);
  assert.equal(cache.get('second'), 2);
  now = 100;
  assert.equal(cache.get('second'), undefined);
  assert.equal(cache.get('third'), 3);
  cache.delete('third');
  assert.equal(cache.get('third'), undefined);
});

test('release checks reject duplicate sitemap entries and missing crawler instructions', async t => {
  const { verifyRelease } = await import('./jobs.mjs');
  const root = await mkdtemp(join(tmpdir(), 'site-metadata-'));
  t.after(() => rm(root,{ recursive:true, force:true }));
  const entry = '<loc>https://qusad-prod.com/ru/</loc>';
  await writeFile(join(root,'sitemap.xml'),entry+entry);
  await writeFile(join(root,'robots.txt'),'User-agent: *');
  await assert.rejects(verifyRelease(root),/Missing sitemap in robots/);
  await writeFile(join(root,'robots.txt'),'Sitemap: https://qusad-prod.com/sitemap.xml');
  await assert.rejects(verifyRelease(root),/Duplicate or malformed sitemap/);
});

test('incomplete or duplicated search results cannot replace a working release', async t => {
  const { cp, readFile } = await import('node:fs/promises');
  const { verifyRelease } = await import('./jobs.mjs');
  const root = await mkdtemp(join(tmpdir(), 'site-index-'));
  t.after(() => rm(root,{ recursive:true, force:true }));
  await cp('dist',root,{recursive:true});
  await verifyRelease(root);
  const file = join(root,'ru/search-index.json');
  const rows = JSON.parse(await readFile(file,'utf8'));
  await writeFile(file,JSON.stringify(rows.slice(1)));
  await assert.rejects(verifyRelease(root),/Missing search entry/);
  await writeFile(file,JSON.stringify([...rows,rows[0]]));
  await assert.rejects(verifyRelease(root),/Invalid search entry/);
});
