import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { currencies, inquiryPlatforms, inquiryStages, privacyTerms, proposalFields, stages, terms, type Inquiry, type Proposal } from '../src/domain/inquiries.ts';
import { directions, telegramService } from '../src/domain/studio.ts';

type Notification = {id:string; state:'disabled'|'pending'|'sent'; attempts:number};
type State={items:Inquiry[]; queue:Notification[]};
type Input=Record<string,unknown>;
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;

export function invalidInput(message = 'Проверьте заполнение полей.') {
  return Object.assign(new Error(message), {code: 'INVALID_INPUT'});
}

export function requestConflict(message = 'Запрос с таким номером уже обработан.') {
  return Object.assign(new Error(message), {code: 'REQUEST_CONFLICT'});
}

function clean(value:unknown,limit:number,optional=false) {
  if(typeof value!=='string'||value.length>limit||(!optional&&!value.trim())) throw invalidInput();
  return value.trim();
}
function choice<T extends string>(value:unknown, allowed:readonly T[]):T {
  const match=allowed.find(a=>a===value);
  if(!match) throw invalidInput('Недопустимый вариант.');
  return match;
}
function date(value:unknown) {
  const text=clean(value,10);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(text)||!Number.isFinite(Date.parse(text))||
     new Date(text).toISOString().slice(0,10)!==text) throw invalidInput('Проверьте дату.');
  return text;
}

function proposal(input:Input):Proposal {
  const amount=input.amount;
  if(typeof amount!=='number'||amount<=0||!Number.isSafeInteger(amount)||amount>999999999999) throw invalidInput('Укажите целую сумму больше нуля.');
  const fields=Object.fromEntries(Object.keys(proposalFields).map(key=>[key,clean(input[key],3000)])) as Record<keyof typeof proposalFields,string>;
  return {...fields,expires:date(fields.expires),amount,currency:choice(input.currency,currencies),lang:choice(input.lang,['ru','en'] as const)};
}

export interface InquiryRepository {
  read():State;
  update<T>(fn:(state:State)=>T):T;
}

// Demo only. The public form never writes to this file.
export function localInquiries(dir:string):InquiryRepository {
  const file=join(dir,'inquiries-demo.json');
  function read():State {
    return existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{items:[],queue:[]};
  }
  return {read,update(fn){
    const state=read();
    const result=fn(state);
    mkdirSync(dir,{recursive:true,mode:0o700});
    const tmp=file+'.'+randomUUID();
    writeFileSync(tmp,JSON.stringify(state),{mode:0o600,flag:'wx'});
    renameSync(tmp,file);
    return result;
  }};
}

const serviceIds=[...directions,telegramService].map(d=>d.id).concat(['react','vue','ios','android','flutter','other','unsure']);
export function demoInquiry(repo:InquiryRepository,input:Input) {
  const requestId=clean(input.requestId,36);
  if(!uuid.test(requestId)||input.terms!==terms||
     Object.keys(input).some(k=>!['action','requestId','terms','lang','origin','service','currency'].includes(k))) {
    throw Error('Допустимы только тестовые параметры.');
  }
  const lang=choice(input.lang,['ru','en'] as const);
  const origin=choice(input.origin,['brief','contact'] as const);
  const currency=choice(input.currency,currencies);
  const subject=choice(input.service,serviceIds);
  return repo.update(state=>{
    const existing=state.items.find(i=>i.requestId===requestId);
    if(existing) {
      if(existing.lang!==lang||existing.origin!==origin||existing.currency!==currency||existing.subject!==subject)
        throw Error('Запрос с таким номером уже обработан.');
      return {id:existing.id};
    }
    const created=new Date().toISOString();
    const id='TEST-'+String(state.items.length+1).padStart(4,'0');
    state.items.unshift({id,requestId,created,lang,origin,currency,subject,terms,version:1,
      status:'Новая',owner:'Владелец',reminder:'',history:[],proposals:[]});
    state.queue.push({id,state:'disabled',attempts:0});
    return {id};
  });
}

const publicFields = new Set([
  'requestId', 'terms', 'lang', 'origin', 'service', 'currency', 'goal', 'platforms',
  'stage', 'budget', 'date', 'contact', 'name', 'materials', 'source',
]);

function expiresAt(created: Date) {
  const next = new Date(created);
  next.setUTCFullYear(next.getUTCFullYear() + 1);
  // JS rolls Feb 29 into March in a non-leap year. Clamp it to February's last day.
  if (next.getUTCMonth() !== created.getUTCMonth()) next.setUTCDate(0);
  return next.toISOString();
}

export function parseInquiry(value: unknown, now = new Date()): Inquiry & {expiresAt: string} {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw invalidInput();
  const input = value as Input;
  if (Object.keys(input).some(key => !publicFields.has(key))) throw invalidInput();
  const requestId = clean(input.requestId, 36);
  if (!uuid.test(requestId) || input.terms !== privacyTerms) throw invalidInput();
  const lang = choice(input.lang, ['ru', 'en'] as const);
  const origin = choice(input.origin, ['brief', 'contact'] as const);
  const currency = choice(input.currency, currencies);
  const subject = choice(input.service, serviceIds);

  const options = inquiryPlatforms(lang);
  if (!Array.isArray(input.platforms) || input.platforms.length > options.length) throw invalidInput();
  const platforms = input.platforms.map(item => choice(item, options));
  if ((origin === 'brief' && !platforms.length) || platforms.length !== new Set(platforms).size ||
      (platforms.length > 1 && platforms.includes(options[options.length - 1]))) throw invalidInput();
  const stage = origin === 'contact' && input.stage === '' ? '' : choice(input.stage, inquiryStages(lang));
  const budget = clean(input.budget, 12, true);
  if (budget && !/^[1-9][0-9]{0,11}$/.test(budget)) throw invalidInput();
  const source = input.source === undefined ? '' : clean(input.source, 200, true);
  if (source && (!/^https:\/\/qusad-prod\.com\/(?:ru|en)\/(?:projects|industries)\/[a-z0-9-]{1,80}\/$/.test(source)
    || !source.startsWith('https://qusad-prod.com/' + lang + '/'))) throw invalidInput();
  const details = {
    goal: clean(input.goal, 4000), contact: clean(input.contact, 150), name: clean(input.name, 100, true),
    date: clean(input.date, 200, true), materials: clean(input.materials, 1200, true),
    platforms, stage, budget, source,
  };
  const id = 'Q-' + createHash('sha256').update(requestId).digest('hex').slice(0, 24);
  return {
    id, requestId, lang, origin, currency, subject, terms: privacyTerms, details,
    created: now.toISOString(), expiresAt: expiresAt(now),
    version: 1, status: 'Новая', owner: 'Владелец', reminder: '', history: [], proposals: [],
  };
}

export function editInquiry(item: Inquiry | undefined, input: Input, time = new Date().toISOString()): Inquiry {
  if (!item || item.version !== input.version) throw requestConflict('Заявка изменилась. Обновите список.');
  const version = item.version + 1;
  if (input.action === 'saveInquiry') {
    const status = choice(input.status, stages);
    const note = clean(input.note, 2000, true);
    const owner = clean(input.owner, 80);
    const reminder = input.reminder === '' ? '' : date(input.reminder);
    const history = [{time, status, note, owner, reminder}, ...item.history];
    return {...item, version, status, owner, reminder, history};
  }
  if (input.action === 'saveProposal' && input.proposal && typeof input.proposal === 'object') {
    const next = proposal(input.proposal as Input);
    const snapshot = {...next, created: time, number: item.proposals.length + 1};
    return {...item, version, proposals: [snapshot, ...item.proposals]};
  }
  throw invalidInput('Неизвестная операция.');
}

export function inquiryAction(repo: InquiryRepository, input: Input) {
  if (input.action === 'demoInquiry') return demoInquiry(repo, input);
  if (input.action === 'inquiries') return repo.read().items;
  return repo.update(state => {
    const index = state.items.findIndex(item => item.id === input.id);
    const updated = editInquiry(state.items[index], input);
    state.items[index] = updated;
    return updated;
  });
}

// Never called from the demo. No client data is passed to the delivery adapter.
export async function deliverNotice(repo:InquiryRepository,id:string,deliver:(id:string)=>Promise<void>){
  const job=repo.read().queue.find(entry=>entry.id===id);
  if(job?.state!=='pending') return;
  await deliver(id);
  repo.update(state=>{
    const notice=state.queue.find(entry=>entry.id===id)!;
    notice.attempts++;
    notice.state='sent';
  });
}
