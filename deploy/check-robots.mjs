import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const expected = await readFile(new URL('../public/robots.txt', import.meta.url), 'utf8');
for (const scheme of ['https', 'http']) {
  const url = scheme + '://qusad-prod.com/robots.txt';
  try {
    const response = await fetch(url, {
      redirect: 'manual', signal: AbortSignal.timeout(10000),
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; YandexBot/3.0; +http://yandex.com/bots)' },
    });
    console.log(url, response.status, response.headers.get('location') ?? '');
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type') ?? '', /^text\/plain\b/i);
    assert.equal((await response.text()).trim(), expected.trim());
  } catch (error) {
    console.error(url, error.cause?.message ?? error.message);
    process.exitCode = 1;
  }
}
