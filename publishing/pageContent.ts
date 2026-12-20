import { copyTemplates, currentCopy, validateCopy } from './siteCopy.ts';
import { productListingPath } from './productNavigation.ts';
import { casePath, caseSettings, caseTemplate, excludedCases } from './caseSettings.ts';
import { currencies } from '../src/domain/inquiries.ts';
import { units, type PriceBook } from '../src/domain/pricing.ts';
import MarkdownIt from 'markdown-it';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Firestore } from '@google-cloud/firestore';
import { catalog, studioPage, type Page } from './studioPages.ts';
import { teamSettings, teamTemplate } from './team.ts';
import { locales } from './model.ts';

export interface Revision { scheduled?: string; value: Page; version: number; date: string; published: boolean }
export interface PageRecord { draft: Revision; live: Revision | null }
type Change = { draftOnly?:boolean; scheduled?:string; path: string; version: number; value: Page; publish: boolean; approved: {ru: boolean; en: boolean} };
export type PageRepository = {
  read: () => Promise<Record<string, PageRecord>>;
  save: (change: Change) => Promise<PageRecord>;
  history: (path: string) => Promise<Revision[]>;
};
function key(path: string) {
  if (typeof path !== 'string' || (path!==casePath && !Object.hasOwn(copyTemplates,path) && !Object.hasOwn(catalog, path))) throw Error('Страница не найдена.');
  return encodeURIComponent(path);
}
function revise(change: Change, previous?: PageRecord): PageRecord {
  const {path, version, publish, approved, value} = change;
  key(path);
  if ((previous?.draft.version ?? 0) !== version) throw Error('Версия изменилась. Перезагрузите страницу.');
  if (typeof publish !== 'boolean' || (publish && !locales.every(l=>approved?.[l]===true))) throw Error('Проверьте оба языка.');
  if(change.draftOnly && (publish || previous?.draft.scheduled)) throw Error('Запланированный выпуск может изменить только владелец.');
  const scheduled=change.scheduled;
  if (scheduled!==undefined && (!publish || typeof scheduled!=='string' || !Number.isFinite(Date.parse(scheduled)) ||
      Date.parse(scheduled)<=Date.now() || new Date(scheduled).toISOString()!==scheduled)) throw Error('Выберите дату публикации в будущем.');
  if(path===casePath || Object.hasOwn(copyTemplates,path)){
    const draft={version:version+1,date:new Date().toISOString(),value:path===casePath ? caseSettings(value,publish) : validateCopy(copyTemplates[path],value,publish),
      published:publish&&!scheduled,...(scheduled?{scheduled}:{})};
    return {draft,live:draft.published?draft:previous?.live??null};
  }
  if(path==='team/'){
    const draft={version:version+1,date:new Date().toISOString(),value:teamSettings(value,publish),
      published:publish&&!scheduled,...(scheduled?{scheduled}:{})};
    return {draft,live:draft.published?draft:previous?.live??null};
  }
  function pair(input: Page['title'], max: number, required=true) {
    for(const l of locales) {
      if (typeof input?.[l] !== 'string' || input[l].length > max || (required && publish && !input[l].trim())) throw Error('Проверьте длину и заполнение полей.');
    }
    return {ru: input.ru.trim(), en: input.en.trim()};
  }
  if (!Array.isArray(value?.rows) || value.rows.length > 24 || !value.rows.length) throw Error('Добавьте от 1 до 24 блоков.');
  const prices:PriceBook={};
  if(value.prices && path.startsWith('services/')){
    for(const code of currencies) {
      const rate=value.prices[code];
      if(!rate) continue;
      const scope=pair(rate.scope,280);
      if(!Number.isSafeInteger(rate.amount)||rate.amount<1||rate.amount>999999999999||
         typeof rate.unit!=='string'||!Object.hasOwn(units,rate.unit)||
         (rate.approved===true && (!scope.ru||!scope.en))) throw Error('Укажите сумму, единицу и минимальный объём работ на обоих языках.');
      prices[code]={amount:rate.amount,unit:rate.unit,scope,approved:rate.approved===true};
    }
  }
  const content: Page = {
    ...(value.seo?{seo:{title:pair(value.seo.title,120,false),description:pair(value.seo.description,320,false)}}:{}),
    ...(Object.keys(prices).length?{prices}:{}),
    title: pair(value.title,120), lead: pair(value.lead,400), group:catalog[path].group,
    rows: value.rows.map(row=>{
      const person = row.person;
      if (person!==undefined && !catalog[path].rows.some(r=>r.person===person && r.path===row.path)) throw Error('Проверьте карточку участника.');
      if (path==='products/' && row.path) row={...row,path:productListingPath(row.path)};
      if (row.path && !catalog[path].rows.some(r=>r.path===row.path)) throw Error('Неизвестная ссылка.');
      if(row.layout && (!['row','highlight','faq'].includes(row.layout) || row.path && row.layout==='faq' ||
          row.layout==='faq' && (!row.lead || (path==='studio/' && person)))) throw Error('Проверьте формат блока.');
      return { ...(person?{person}:{}), ...(row.layout?{layout:row.layout}:{}), title: pair(row.title,120), ...(row.lead ? {lead:pair(row.lead,1200)} : {}),
        ...(row.path ? {path:row.path} : {}), ...(row.hidden===true ? {hidden:true} : {}) };
    }),
  };
  if (publish && content.rows.every(row=>row.hidden)) throw Error('Все блоки скрыты.');
  const draft = {version: version+1, date:new Date().toISOString(), value:content, published:publish&&!scheduled,...(scheduled?{scheduled}:{})};
  return {draft, live: draft.published ? draft : previous?.live ?? null};
}

export function localPages(directory: string): PageRepository {
  const file=join(directory,'pages.json');
  function load(): Record<string,Revision[]> {
    return existsSync(file) ? JSON.parse(readFileSync(file,'utf8')) : {};
  }
  const record = (items:Revision[]) => ({draft:items[0],live:items.find(r=>r.published)??null});
  return {
    async read(){return Object.fromEntries(Object.entries(load()).map(([p,items])=>[p,record(items)]));},
    async history(path){key(path);return load()[path]??[];},
    async save(change){
      key(change.path);
      const all=load(), items=all[change.path]??[];
      const next=revise(change,items.length ? record(items) : undefined);
      all[change.path]=[next.draft,...items];
      mkdirSync(directory,{recursive:true,mode:0o700});
      writeFileSync(file+'.tmp',JSON.stringify(all),{mode:0o600});
      renameSync(file+'.tmp',file);
      return next;
    },
  };
}

export function cloudPages(db:Firestore): PageRepository {
  const pages=db.collection('studioPages');
  return {
    async read(){
      const docs=(await pages.get()).docs;
      return Object.fromEntries(docs.map(doc=>[decodeURIComponent(doc.id), doc.data() as PageRecord]));
    },
    async history(path){
      const history=await pages.doc(key(path)).collection('revisions').orderBy('version','desc').limit(50).get();
      return history.docs.map(d=>d.data() as Revision);
    },
    async save(change){
      const ref=pages.doc(key(change.path));
      return db.runTransaction(async tx=>{
        const current=(await tx.get(ref)).data() as PageRecord|undefined;
        const next=revise(change,current);
        tx.create(ref.collection('revisions').doc(String(next.draft.version)), next.draft);
        tx.set(ref,next);
        return next;
      });
    },
  };
}

export async function pageAction(repo:PageRepository, body:Change & {action:string}) {
  switch(body.action){
    case 'previewPage': {
      if(body.path===casePath || Object.hasOwn(copyTemplates,body.path)) throw Error('Для кейсов используйте предпросмотр каталога.');
      const value=revise({...body,version:0,publish:false}).draft.value;
      const lang=(body as {lang?:string}).lang==='en'?'en':'ru';
      const records=await repo.read();
      if(body.path==='team/') return studioPage('<main></main>','/studio/',lang,new MarkdownIt().utils.escapeHtml,
        records['studio/']?.live?.value,excludedCases(records[casePath]?.live?.value),records[casePath]?.live?.value,value);
      return studioPage('<main></main>','/'+body.path,lang,new MarkdownIt().utils.escapeHtml,value,
        excludedCases(records[casePath]?.live?.value),records[casePath]?.live?.value,records['team/']?.live?.value ?? teamTemplate);
    }
    case 'pages': {
      const records=await repo.read();
      for (const path of Object.keys(copyTemplates)) {
        const draft=records[path]?.draft;
        if (draft) records[path]={...records[path],draft:{...draft,value:currentCopy(path,draft.value)}};
      }
      // Older team revisions predate stable identifiers. Match either translation
      // before the editor changes a name or moves a row.
      for(const path of ['studio/','team/']) {
        for(const row of records[path]?.draft.value.rows??[]) {
          const member = catalog[path].rows.find(r=>r.person && (r.title.ru===row.title.ru || r.title.en===row.title.en));
          if (!row.person && member?.person) row.person=member.person;
        }
      }
      return {templates:{...copyTemplates,[casePath]:caseTemplate,...catalog}, records};
    }
    case 'pageHistory': return (await repo.history(body.path)).map(item=>({
      ...item, value:currentCopy(body.path,item.value),
    }));
    case 'savePage': return repo.save(body);
    default: throw Error('Неизвестное действие.');
  }
}

// A later draft cancels an older schedule. The version check runs inside the
// repository transaction, so two workers cannot publish the same revision.
export async function publishDue(repo:PageRepository,now=Date.now(),onPublish=()=>{}) {
  const records=await repo.read();
  let next=Infinity;
  for(const [path,{draft}] of Object.entries(records)){
    if(!draft.scheduled) continue;
    const time=Date.parse(draft.scheduled);
    if(time>now){next=Math.min(next,time);continue;}
    try {
      await repo.save({path,version:draft.version,value:currentCopy(path,draft.value),publish:true,approved:{ru:true,en:true}});
      onPublish();
    } catch {
      // One stale schedule must not delay independent releases.
      next=Math.min(next,now+60_000);
    }
  }
  return next;
}

export function startSchedule(repo:PageRepository, onPublish:()=>void) {
  let timer:ReturnType<typeof setTimeout>;
  let generation=0;
  async function refresh(){
    const token=++generation;
    clearTimeout(timer);
    let next;
    try { next=await publishDue(repo,Date.now(),onPublish); }
    catch { next=Date.now()+60000; }
    if(token!==generation||!Number.isFinite(next)) return;
    timer=setTimeout(refresh,Math.min(86400000,Math.max(1,next-Date.now())));
    timer.unref();
  }
  void refresh();
  return {refresh,stop(){generation++;clearTimeout(timer);}};
}
