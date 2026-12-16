import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, mkdtemp, readFile, readdir, readlink, rename, rm, stat, symlink } from 'node:fs/promises';
import { join } from 'node:path';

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

export async function verifyRelease(dir) {
    const xml = await readFile(join(dir, 'sitemap.xml'), 'utf8');
    const paths = new Set([...xml.matchAll(/<loc>https:\/\/qusad-prod\.com(\/[\w/-]+)<\/loc>/g)].map(m => m[1]));
    const assets=new Set();
    for(const mandatory of ['/ru/','/en/','/ru/articles/','/en/articles/','/ru/projects/','/en/projects/']) {
      if(!paths.has(mandatory))throw Error('Missing page '+mandatory);
    }
    for (const path of [...paths,'/ru/search/','/en/search/']) {
      const other = path.replace(/^\/(ru|en)\//, (_, lang) => lang === 'ru' ? '/en/' : '/ru/');
      const html = await readFile(join(dir, path, 'index.html'), 'utf8');
      if ((!paths.has(other) && !path.endsWith('/search/')) || !html.includes('rel="canonical" href="https://qusad-prod.com' + path + '"') ||
          !html.includes('hreflang="' + other.slice(1, 3) + '" href="https://qusad-prod.com' + other + '"')) throw Error('Invalid page ' + path);
      if((html.match(/<h1(?: |>|\n)/gi)??[]).length!==1)throw Error('Expected one heading on '+path);
      for(const [,target] of html.matchAll(/(?:href|src)="(\/(?!\/)[^"#?]*)/g)){
        if(target.startsWith('/admin/') || target.includes('..') || target.includes('\\'))throw Error('Invalid internal URL on '+path);
        assets.add(target.endsWith('/')?target+'index.html':target);
      }
    }
    for(const asset of [...assets,'/ru/search-index.json','/en/search-index.json','/404.html']){
      if(!(await stat(join(dir,asset))).isFile())throw Error('Invalid asset '+asset);
    }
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

export async function release(root, build = dir => promisify(execFile)(process.execPath,
  ['node_modules/vite/bin/vite.js', 'build', '--mode', 'firestore', '--outDir', dir],
  { timeout: 180000, maxBuffer: 4000000 })) {
  await mkdir(root, { recursive: true });
  const dir = await mkdtemp(join(root, 'release-'));
  const name = dir.split('/').pop();
  try {
    await build(dir);
    await verifyRelease(dir);
    const previous=await activeRelease(root);
    if(previous) await pointTo(root,'previous',previous);
    await symlink(name, dir + '.next');
    await rename(dir + '.next', join(root, 'current'));
  } catch (error) {
    await rm(dir, { recursive: true, force: true });
    throw error;
  }
  const previous=await activeRelease(root,'previous');
  for (const old of await readdir(root)) {
    if (old !== name && old !== previous && /^release-[a-zA-Z0-9]{6}$/.test(old)) {
      await rm(join(root, old), { recursive: true, force: true }).catch(() => {});
    }
  }
}

export function scheduler(build, backup) {
  const status = { site: 'pending', backup: backup ? 'pending' : 'disabled' };
  function queue(key, work) {
    let running = false, pending = false, retry;
    return async function start() {
      pending = true;
      if (running) return;
      running = true;
      do {
        clearTimeout(retry);
        pending = false;
        status[key] = 'pending';
        try {
          await work();
          status[key] = new Date().toISOString();
        } catch (error) {
          console.error(key, error.code || error.message.slice(0, 160));
          status[key] = 'failed';
          retry = setTimeout(start, 300000);
          retry.unref();
        }
      } while (pending);
      running = false;
    };
  }
  const update = queue('site', build);
  const snapshot = backup ? queue('backup', backup) : () => {};
  if (backup) setInterval(snapshot, 86400000).unref();
  return { status, publish() { void update(); void snapshot(); } };
}
