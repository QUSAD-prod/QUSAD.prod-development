import { startBlogSchedule } from './blogSchedule.ts';
import { studio as studioConfig } from '../src/domain/studio.ts';
import { uploadImage, mediaAction } from './media.ts';
import { inquiryAction, localInquiries } from './inquiries.ts';
import { indexedPaths, mapPath, searchEntry, type SearchItem } from './search.ts';
import { pageAction, startSchedule } from './pageContent.ts';
import { publication, templatePath as publicationTemplatePath } from './publication.ts';
import { liveImageIds } from './pageMedia.ts';
import { devStyles } from './devStyles.ts';
import { readFileSync } from 'node:fs';
import type { IncomingMessage } from 'node:http';
import type { Plugin } from 'vite';
import { locales, type Locale } from './model.ts';
import { imageIds, legacy, renderMarkdown, sitemap } from './pages.ts';
import { collection } from './store.ts';
import { firestoreStore } from './firestore.ts';

type Store = ReturnType<typeof collection> | ReturnType<typeof firestoreStore>;

async function studioRequest(req: IncomingMessage, store: Store, refresh?:()=>void, refreshBlog?:()=>void) {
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
    case 'imageInfo': case 'cropImage': case 'imageOriginal': return mediaAction(store, request);
    case 'images': return store.listImages();
    case 'list': return store.read();
    case 'preview': return renderMarkdown(markdown).replaceAll('<img src="/media/', '<img src="/admin/media/');
    case 'save': case 'publish': case 'schedule': case 'withdraw': {
      if(action==='publish'||action==='schedule') for(const id of new Set(locales.flatMap(lang=>imageIds(draft[lang].markdown)))) await store.getImage(id);
      const result=await store.save(draft, version, action, request.scheduled);
      refreshBlog?.();
      return result;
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
      const blog=studio?startBlogSchedule(store,()=>{}):undefined;
      server.httpServer?.once('close',()=>{ schedule?.stop(); blog?.stop(); });
      server.middlewares.use(async (req, res, next) => {
        const [raw, query] = (req.url || '/').split(/\?(.*)/s);
        const send = (body: string, type = 'text/html', status = 200) => {
          res.writeHead(status, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store' });
          res.end(body);
        };
        // Dev mode gets one blocking, compiled stylesheet instead of Vite's
        // JavaScript CSS injection, so opening a page never flashes white.
        async function devHtml(file: string, html: string) {
          if (!studio) return server.transformIndexHtml(file, html);
          try {
            const stripped = html.replace(/<link rel="stylesheet" href="\/src\/[^"]+"\s*\/?>/g, '');
            const transformed = await server.transformIndexHtml(file, stripped);
            const withoutModules = transformed.replace(/<script type="module" src="\/src\/[^"]+\.(?:scss|css)(?:\?[^"]*)?"><\/script>/g, '');
            return withoutModules.replace('</head>', '<link rel="stylesheet" href="/__qusad/studio.css">\n</head>');
          } catch {
            return server.transformIndexHtml(file, html);
          }
        }
        try {
          const localStudio = studio && req.headers.host === '127.0.0.1:5180' && req.socket.remoteAddress === '127.0.0.1';
          if (raw === '/api/inquiries') {
            if (req.method === 'GET') return send(JSON.stringify({ enabled: false, demo: localStudio }), 'application/json');
            return send(JSON.stringify('Приём заявок отключён.'), 'application/json', 503);
          }
          if (raw === '/__qusad/studio.css') {
            if (!studio) return send('', 'text/plain', 404);
            return send(await devStyles(), 'text/css');
          }
          if (raw.startsWith('/admin/')) {
            if (!localStudio) {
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
                const id=await uploadImage(store,Buffer.concat(chunks));
                return send(JSON.stringify('/media/'+id+'.webp'),'application/json');
              } catch (error) {
                const message = error instanceof Error && error.message.startsWith('Этот кадр')
                  ? error.message : 'Не удалось обработать фото. Проверьте формат и размер.';
                return send(JSON.stringify(message),'application/json',400);
              }
            }
            if (raw === '/admin/api') {
              try { return send(JSON.stringify(await studioRequest(req, store, schedule?.refresh, blog?.refresh)), 'application/json'); }
              catch (error) {
                return send(JSON.stringify(error instanceof Error ? error.message : 'Ошибка'), 'application/json', 400);
              }
            }
            if (raw === '/admin/') {
              const shell = readFileSync('publishing/studio.html', 'utf8');
              return send(await server.transformIndexHtml(raw, shell.replace('<html ', '<html data-backend="' + backend + '" ')));
            }
          }
          const photo=raw.match(/^\/(admin\/)?media\/([a-f0-9]{64})\.webp$/);
          if(photo){
            if(photo[1] && req.headers['sec-fetch-site']==='cross-site') return send('', 'text/plain',403);
            const publishedPosts = await store.published();
            const publishedImage = publishedPosts.some(post=>locales.some(l=>imageIds(post[l].markdown).includes(photo[2])));
            const inPages = !photo[1] && liveImageIds(await store.pages.read()).has(photo[2]);
            if(!photo[1] && !publishedImage && !inPages) return send('', 'text/plain',404);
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
            const {paths: all, render} = publication(paths, posts, records);
            const results = indexedPaths(all).filter(path=>path!==mapPath).map(path=>{
              const template=readFileSync('.'+publicationTemplatePath(path)+'index.html','utf8');
              return searchEntry(path,render(template,path,indexLang,[]));
            }).filter((entry):entry is SearchItem=>!!entry);
            if(mapLang) {
              const file=publicationTemplatePath(mapPath)+'index.html';
              const template=readFileSync('.'+file,'utf8');
              return send(await devHtml(file, render(template,mapPath,mapLang,results)));
            }
            return send(JSON.stringify(results),'application/json');
          }
          if (raw !== '/sitemap.xml' && !/^\/(?:[a-z0-9-]+\/)*(?:[a-z0-9-]+|index\.html)?$/.test(raw)) return next();
          const posts = locales.some(lang=>raw==='/'+lang+'/'+studioConfig.founder) || /^\/(?:ru|en)\/$/.test(raw) || /^\/(?:sitemap\.xml|(?:(?:ru|en)\/)?articles(?:\/|$))/.test(raw)
            ? await store.published() : [];
          const records = await store.pages.read();
          const {paths: all, render} = publication(paths, posts, records);
          if (raw === '/sitemap.xml') return send(sitemap(indexedPaths(all)), 'application/xml');
          const normalized = raw.replace(/index\.html$/, '').replace(/([^/])$/, '$1/');
          const lang = normalized.match(/^\/(ru|en)\//)?.[1] as Locale | undefined;
          const path = lang ? normalized.slice(3) : normalized;
          if (!all.includes(path)) return next();
          if (normalized !== raw) {
            res.writeHead(302, { Location: normalized + (query ? '?' + query : '') });
            return res.end();
          }
          const file = publicationTemplatePath(path) + 'index.html';
          const template = readFileSync('.' + file, 'utf8');
          if (!lang) return send(await server.transformIndexHtml(raw, legacy(path, render(template, path, 'en'))));
          return send(await devHtml(file, render(template, path, lang, [])));
        } catch (error) { next(error); }
      });
    },
    generateBundle: {
      order: 'post',
      async handler(_, bundle) {
        const posts = await store.published();
        const records = await store.pages.read();
        const {paths: all, render} = publication(paths, posts, records);
        const ids = new Set(posts.flatMap(post => locales.flatMap(lang => imageIds(post[lang].markdown))));
        for (const id of liveImageIds(records)) ids.add(id);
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
          const template = templates.get(publicationTemplatePath(path))!;
          let english = '';
          for (const lang of locales) {
            const source = render(template, path, lang, search[lang]);
            if (lang === 'en') english = source;
            const entry = searchEntry(path,source);
            if (entry) search[lang].push(entry);
            this.emitFile({ type: 'asset', fileName: lang + '/' + file, source });
          }
          const existing = bundle[file];
          if (existing?.type === 'asset') existing.source = legacy(path, english);
          else this.emitFile({ type: 'asset', fileName: file, source: legacy(path, english) });
        }
        for (const lang of locales) this.emitFile({type:'asset',fileName:lang+'/search-index.json',source:JSON.stringify(search[lang])});
        this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap(indexedPaths(all)) });
      },
    },
  };
}
