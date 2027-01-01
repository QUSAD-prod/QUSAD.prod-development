import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, mkdtemp, readFile, readdir, readlink, rename, rm, stat, symlink } from 'node:fs/promises';
import { basename, join } from 'node:path';

const validRelease=/^release-[a-zA-Z0-9]{6}$/;
async function activeRelease(root,link='current'){
  try {
    const id=await readlink(join(root,link));
    if(!validRelease.test(id))throw Error('Unexpected release link');
    return id;
  } catch(error) {
    if(error.code==='ENOENT') return null;
    throw error;
  }
}
async function pointTo(root,link,name) {
  const temp=join(root,link+'.next');
  await rm(temp,{force:true});
  await symlink(name,temp);
  await rename(temp,join(root,link));
}

async function checkBatches(items, check) {
  // Bound concurrent file reads even when the article archive grows.
  for (let i = 0; i < items.length; i += 12) {
    await Promise.all(items.slice(i, i + 12).map(check));
  }
}

export async function verifyRelease(dir) {
  const xml = await readFile(join(dir, 'sitemap.xml'), 'utf8');
  const robots = await readFile(join(dir, 'robots.txt'), 'utf8');
  if (!/^Sitemap: https:\/\/qusad-prod\.com\/sitemap\.xml\s*$/m.test(robots)) {
    throw Error('Missing sitemap in robots.txt');
  }
  const paths = new Set([...xml.matchAll(/<loc>https:\/\/qusad-prod\.com(\/(?:ru|en)\/(?:[\w-]+\/)*)<\/loc>/g)].map(m => m[1]));
  if (paths.size !== (xml.match(/<loc>/g) ?? []).length) throw Error('Duplicate or malformed sitemap URL');
  const assets = new Set(['/index.html', '/404.html']);
  const searchable = new Set();
  for (const mandatory of ['/ru/','/en/','/ru/articles/','/en/articles/','/ru/projects/','/en/projects/']) {
    if (!paths.has(mandatory)) throw Error('Missing page ' + mandatory);
  }
  await checkBatches([...paths, '/ru/search/', '/en/search/'], async path => {
    const other = path.replace(/^\/(ru|en)\//, (_, lang) => lang === 'ru' ? '/en/' : '/ru/');
    const html = await readFile(join(dir, path, 'index.html'), 'utf8');
    if ((!paths.has(other) && path.slice(3) !== '/search/') ||
        !html.includes('rel="canonical" href="https://qusad-prod.com' + path + '"') ||
        !html.includes('hreflang="' + other.slice(1, 3) + '" href="https://qusad-prod.com' + other + '"')) {
      throw Error('Invalid page ' + path);
    }
    if ((html.match(/<h1\b/gi) ?? []).length !== 1) throw Error('Expected one heading on ' + path);
    if (paths.has(path) && path.slice(3) !== '/sitemap/' && !html.includes(' data-profile-only')) searchable.add(path);
    for (const [, target] of html.matchAll(/(?:href|src)="(\/(?!\/)[^"#?]*)/g)) {
      if (target.startsWith('/admin/') || target.includes('..') || target.includes('\\')) {
        throw Error('Invalid internal URL on ' + path);
      }
      assets.add(target.endsWith('/') ? target + 'index.html' : target);
    }
  });
  for (const lang of ['ru', 'en']) {
    const entries = JSON.parse(await readFile(join(dir, lang, 'search-index.json'), 'utf8'));
    if (!Array.isArray(entries)) throw Error('Invalid search index ' + lang);
    for (const item of entries) {
      if (typeof item?.path !== 'string' || typeof item.title !== 'string' || !item.title.trim() ||
          typeof item.body !== 'string' || !item.body.trim() || !searchable.delete('/' + lang + item.path)) {
        throw Error('Invalid search entry ' + lang);
      }
    }
  }
  if (searchable.size) throw Error('Missing search entry ' + searchable.values().next().value);
  await checkBatches([...assets], async asset => {
    if (!(await stat(join(dir, asset))).isFile()) throw Error('Invalid asset ' + asset);
  });
}

export async function rollback(root) {
  const previous=await activeRelease(root,'previous');
  const current=await activeRelease(root);
  if(!previous||!current||previous===current)throw Error('No previous release');
  await verifyRelease(join(root,previous));
  await pointTo(root,'current',previous);
  await pointTo(root,'previous',current);
  return previous;
}

export function buildSite(dir, mode = 'firestore') {
  return promisify(execFile)(process.execPath,
  ['node_modules/vite/bin/vite.js', 'build', '--mode', mode, '--outDir', dir],
  { timeout: 180000, maxBuffer: 4000000 });
}

export async function release(root, build = buildSite) {
  await mkdir(root, { recursive: true });
  const dir = await mkdtemp(join(root, 'release-'));
  const name = basename(dir);
  try {
    await build(dir);
    await verifyRelease(dir);
    const previous=await activeRelease(root);
    if(previous) await pointTo(root,'previous',previous);
    await pointTo(root, 'current', name);
  } catch (error) {
    await rm(dir, { recursive: true, force: true });
    throw error;
  }
  const previous=await activeRelease(root,'previous');
  for (const old of await readdir(root)) {
    if (old !== name && old !== previous && validRelease.test(old)) {
      await rm(join(root, old), { recursive: true, force: true }).catch(() => {});
    }
  }
}

export function scheduler(build, backup) {
  const status = { site: 'pending', backup: backup ? 'pending' : 'disabled' };
  function queue(key, work) {
    let running, pending = false, retry;
    function start() {
      pending = true;
      running ??= drain();
      return running;
    }
    async function drain() {
      do {
        clearTimeout(retry);
        pending = false;
        status[key] = 'pending';
        try {
          await Promise.resolve().then(work);
          status[key] = new Date().toISOString();
        } catch (error) {
          console.error(key, error?.code || String(error?.message ?? error).slice(0, 160));
          status[key] = 'failed';
          retry = setTimeout(start, 300000);
          retry.unref();
        }
      } while (pending);
      running = undefined;
    }
    return start;
  }
  const update = queue('site', build);
  const snapshot = backup ? queue('backup', backup) : () => {};
  if (backup) setInterval(snapshot, 86400000).unref();
  return { status, publish() { return Promise.all([update(), snapshot()]); } };
}
