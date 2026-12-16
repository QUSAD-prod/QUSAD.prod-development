import { studio as studioConfig } from '../src/domain/studio.ts';
import { encodeImage } from './media.ts';
import { inquiryAction, localInquiries } from './inquiries.ts';
import { inquiryPaths } from './inquiry.ts';
import { indexedPaths, mapPath, searchEntry, searchPath, type SearchItem } from './search.ts';
import { pageAction, startSchedule } from './pageContent.ts';
import { studioPaths } from './studioPages.ts';
import { readFileSync } from 'node:fs';
import type { IncomingMessage } from 'node:http';
import type { Plugin } from 'vite';
import { locales, type Locale, type Publication } from './model.ts';
import { imageIds, legacy, page, renderMarkdown, sitemap } from './pages.ts';
import { collection } from './store.ts';
import { projectPaths } from './projects.ts';
import { firestoreStore } from './firestore.ts';

type Store = ReturnType<typeof collection> | ReturnType<typeof firestoreStore>;
const index = '/articles/';
const pathsFor = (base: string[], posts: Publication[]) =>
  [...new Set([...base, ...studioPaths, ...inquiryPaths, searchPath]), ...projectPaths, ...posts.map(post => index + post.slug + '/'), mapPath];

function recordKey(path:string) {
  return path==='/'||path.startsWith('/projects/')?'projects/':path.slice(1);
}

function templatePath(path: string) {
  if (path===mapPath || inquiryPaths.includes(path) || path===searchPath || studioPaths.includes(path)) return '/studio/';
  return path.startsWith('/projects/') ? '/projects/' : path.startsWith('/articles/') ? index : path;
}

async function studioRequest(req: IncomingMessage, store: Store, refresh?:()=>void) {
  if (req.method !== 'POST' || req.headers.origin !== 'http://127.0.0.1:5180' ||
      req.headers['content-type'] !== 'application/json') throw new Error('Локальный доступ запрещён.');
  let body = '';
  req.setEncoding('utf8');
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 1000000) throw new Error('Слишком большой запрос.');
  }
  const request = JSON.parse(body);
  const { action, draft, version, markdown } = request;
  if (['demoInquiry','inquiries','saveInquiry','saveProposal'].includes(action)) {
    return inquiryAction(localInquiries('.editorial.local'),request);
  }
  if (['pages','savePage','pageHistory','previewPage'].includes(action)) {
    const result=await pageAction(store.pages, request);
    if(action==='savePage')refresh?.();
    return result;
  }
  switch (action) {
    case 'images': return store.listImages();
    case 'list': return store.read();
    case 'preview': return renderMarkdown(markdown).replaceAll('<img src="/media/', '<img src="/admin/media/');
    case 'save': case 'publish': case 'withdraw': {
      if(action==='publish') for(const id of new Set(locales.flatMap(lang=>imageIds(draft[lang].markdown)))) await store.getImage(id);
      return store.save(draft, version, action);
    }
    default: throw new Error('Неизвестная команда.');
  }
}

export function publishing(): Plugin {
  let studio = false;
  let store: Store = collection('.editorial.local');
  let backend = 'Локальный файл';
  let paths: string[] = [];
  return {
    name: 'qusad:publishing',
    enforce: 'post',
    configResolved(config) {
      studio = config.mode === 'studio';
      if (config.mode === 'firestore') {
        store = firestoreStore();
        backend = process.env.FIRESTORE_EMULATOR_HOST ? 'Эмулятор Firestore' : 'Firestore · qusad-prod-web';
      }
      const inputs = config.build.rollupOptions.input;
      if (!inputs || typeof inputs === 'string') throw new Error('Expected HTML entries');
      paths = Object.values(inputs).filter(file => file.endsWith('/index.html'))
        .map(file => file.slice(config.root.length, -'index.html'.length));
    },
    async closeBundle() {
      if ('close' in store) await store.close();
    },
    configureServer(server) {
      const schedule=studio?startSchedule(store.pages,()=>{}):undefined;
      server.httpServer?.once('close',()=>schedule?.stop());
      server.middlewares.use(async (req, res, next) => {
        const [raw, query] = (req.url || '/').split(/\?(.*)/s);
        const send = (body: string, type = 'text/html', status = 200) => {
          res.writeHead(status, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store' });
          res.end(body);
        };
        try {
          if (raw.startsWith('/admin/')) {
            if (!studio || req.headers.host !== '127.0.0.1:5180' || req.socket.remoteAddress !== '127.0.0.1') {
              return send('', 'text/plain', 404);
            }
            if (raw === '/admin/upload') {
              if (req.method!=='POST'||req.headers.origin!=='http://127.0.0.1:5180'||req.headers['content-type']!=='application/octet-stream') return send('', 'text/plain',403);
              const chunks:Buffer[]=[];
              let size=0;
              for await(const chunk of req) {
                size+=chunk.length;
                if(size>10485760) return send(JSON.stringify('Файл больше 10 МБ.'),'application/json',413);
                chunks.push(chunk);
              }
              try {
                const id=await store.putImage(await encodeImage(Buffer.concat(chunks)));
                return send(JSON.stringify('/media/'+id+'.webp'),'application/json');
              } catch {return send(JSON.stringify('Не удалось обработать фото. Проверьте формат и размер.'),'application/json',400);}
            }
            if (raw === '/admin/api') {
              try { return send(JSON.stringify(await studioRequest(req, store, schedule?.refresh)), 'application/json'); }
              catch (error) {
                return send(JSON.stringify(error instanceof Error ? error.message : 'Ошибка'), 'application/json', 400);
              }
            }
            if (raw === '/admin/') {
              const shell = readFileSync('publishing/studio.html', 'utf8');
              return send(await server.transformIndexHtml(raw, shell.replace('<html ', `<html data-backend="${backend}" `)));
            }
          }
          const photo=raw.match(/^\/(admin\/)?media\/([a-f0-9]{64})\.webp$/);
          if(photo){
            if(photo[1] && req.headers['sec-fetch-site']==='cross-site') return send('', 'text/plain',403);
            if(!photo[1] && !(await store.published()).some(post=>locales.some(l=>imageIds(post[l].markdown).includes(photo[2]))))return send('', 'text/plain',404);
            try {
              const data=await store.getImage(photo[2]);
              res.writeHead(200,{'Content-Type':'image/webp','Cache-Control':'no-store','Cross-Origin-Resource-Policy':'same-origin'});
              return res.end(data);
            } catch { return send('', 'text/plain',404); }
          }
          const searchLang = raw.match(/^\/(ru|en)\/search-index\.json$/)?.[1] as Locale | undefined;
          const mapLang=raw.match(/^\/(ru|en)\/sitemap\/$/)?.[1] as Locale | undefined;
          const indexLang=searchLang??mapLang;
          if (indexLang) {
            const posts = await store.published();
            const records = await store.pages.read();
            const results = indexedPaths(pathsFor(paths, posts)).filter(path=>path!==mapPath).map(path=>{
              const template=readFileSync('.'+templatePath(path)+'index.html','utf8');
              return searchEntry(path,page(template,path,indexLang,posts,records[recordKey(path)]?.live?.value,[],records["projects/"]?.live?.value));
            }).filter((entry):entry is SearchItem=>!!entry);
            if(mapLang) {
              const file=templatePath(mapPath)+'index.html';
              const template=readFileSync('.'+file,'utf8');
              return send(await server.transformIndexHtml(file,page(template,mapPath,mapLang,posts,undefined,results)));
            }
            return send(JSON.stringify(results),'application/json');
          }
          if (raw !== '/sitemap.xml' && !/^\/(?:[a-z0-9-]+\/)*(?:[a-z0-9-]+|index\.html)?$/.test(raw)) return next();
          const posts = locales.some(lang=>raw==='/'+lang+'/'+studioConfig.founder) || /^\/(?:ru|en)\/$/.test(raw) || /^\/(?:sitemap\.xml|(?:(?:ru|en)\/)?articles(?:\/|$))/.test(raw)
            ? await store.published() : [];
          const all = pathsFor(paths, posts);
          if (raw === '/sitemap.xml') return send(sitemap(indexedPaths(all)), 'application/xml');
          const normalized = raw.replace(/index\.html$/, '').replace(/([^/])$/, '$1/');
          const lang = normalized.match(/^\/(ru|en)\//)?.[1] as Locale | undefined;
          const path = lang ? normalized.slice(3) : normalized;
          if (!all.includes(path)) return next();
          if (normalized !== raw) {
            res.writeHead(302, { Location: normalized + (query ? '?' + query : '') });
            return res.end();
          }
          if (!lang) return send(legacy(path));
          const file = templatePath(path) + 'index.html';
          const template = readFileSync('.' + file, 'utf8');
          const records = studioPaths.includes(path)||path.startsWith('/services/')||recordKey(path)==='projects/' ? await store.pages.read() : {};
          const revision=records[recordKey(path)]?.live;
          return send(await server.transformIndexHtml(file, page(template, path, lang, posts, revision?.value,[],records["projects/"]?.live?.value)));
        } catch (error) { next(error); }
      });
    },
    generateBundle: {
      order: 'post',
      async handler(_, bundle) {
        const posts = await store.published();
        const records = await store.pages.read();
        const all = pathsFor(paths, posts);
        const ids = new Set(posts.flatMap(post => locales.flatMap(lang => imageIds(post[lang].markdown))));
        for (const id of ids) {
          const source = await store.getImage(id);
          this.emitFile({ type: 'asset', fileName: 'media/' + id + '.webp', source });
        }
        const templates = new Map(paths.map(path => {
          const asset = bundle[path.slice(1) + 'index.html'];
          if (asset?.type !== 'asset') throw new Error('Missing HTML for ' + path);
          return [path, String(asset.source)];
        }));
        const search: Record<Locale, SearchItem[]> = {ru:[],en:[]};
        for (const path of all) {
          const file = path.slice(1) + 'index.html';
          const template = templates.get(templatePath(path))!;
          for (const lang of locales) {
            const source = page(template, path, lang, posts, records[recordKey(path)]?.live?.value,search[lang],records["projects/"]?.live?.value);
            const entry = searchEntry(path,source);
            if (entry) search[lang].push(entry);
            this.emitFile({ type: 'asset', fileName: lang + '/' + file, source });
          }
          const existing = bundle[file];
          if (existing?.type === 'asset') existing.source = legacy(path);
          else this.emitFile({ type: 'asset', fileName: file, source: legacy(path) });
        }
        for (const lang of locales) this.emitFile({type:'asset',fileName:lang+'/search-index.json',source:JSON.stringify(search[lang])});
        this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap(indexedPaths(all)) });
      },
    },
  };
}
