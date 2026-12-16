import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { currencies, proposalFields, stages, terms, type Inquiry, type Proposal } from '../src/domain/inquiries.ts';
import { directions, telegramService } from '../src/domain/studio.ts';

type Notification = {id:string; state:'disabled'|'pending'|'sent'; attempts:number};
type State={items:Inquiry[]; queue:Notification[]};
type Input=Record<string,unknown>;

function clean(value:unknown,limit:number,optional=false) {
  if(typeof value!=='string'||value.length>limit||(!optional&&!value.trim())) throw Error('Проверьте заполнение полей.');
  return value.trim();
}
function choice<T extends string>(value:unknown, allowed:readonly T[]):T {
  const match=allowed.find(a=>a===value);
  if(!match) throw Error('Недопустимый вариант.');
  return match;
}
function date(value:unknown) {
  const text=clean(value,10);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(text)||!Number.isFinite(Date.parse(text))||
     new Date(text).toISOString().slice(0,10)!==text) throw Error('Проверьте дату.');
  return text;
}

function proposal(input:Input):Proposal {
  const amount=input.amount;
  if(typeof amount!=='number'||amount<=0||!Number.isSafeInteger(amount)||amount>999999999999) throw Error('Укажите целую сумму больше нуля.');
  const fields=Object.fromEntries(Object.keys(proposalFields).map(key=>[key,clean(input[key],3000)])) as Record<keyof typeof proposalFields,string>;
  return {...fields,expires:date(fields.expires),amount,currency:choice(input.currency,currencies),lang:choice(input.lang,['ru','en'] as const)};
}

export interface InquiryRepository {
  read():State;
  update<T>(fn:(state:State)=>T):T;
}

// Single local studio process. A production adapter must implement atomic updates.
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
  if(!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(requestId)||input.terms!==terms||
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

export function inquiryAction(repo:InquiryRepository,input:Input) {
  if(input.action==='demoInquiry') return demoInquiry(repo,input);
  if(input.action==='inquiries') return repo.read().items;
  return repo.update(state=>{
    const item=state.items.find(i=>i.id===input.id);
    if(!item||item.version!==input.version) throw Error('Заявка изменилась. Обновите список.');
    const time=new Date().toISOString();
    if(input.action==='saveInquiry'){
      const status=choice(input.status,stages);
      const note=clean(input.note,2000,true);
      const owner=clean(input.owner,80);
      const reminder=input.reminder===''?'':date(input.reminder);
      item.history.unshift({time,status,note,owner,reminder});
      Object.assign(item,{status,owner,reminder});
    } else if(input.action==='saveProposal' && input.proposal && typeof input.proposal==='object'){
      const next=proposal(input.proposal as Input);
      item.proposals.unshift({...next,created:time,number:item.proposals.length+1});
    } else throw Error('Неизвестная операция.');
    item.version++;
    return item;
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
