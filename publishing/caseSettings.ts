import { projectPeriod } from '../src/utils/projectYears.ts';
import { featuredProjects, projectEntries, type ProjectEntry } from '../src/data/derived.ts';
import { originalDetails, requiredProduct, validCaseId, type CaseDetails, type PublishedCard } from '../src/data/caseDetails.ts';
import { copy } from '../src/domain/studio.ts';
import type { Page, Row } from './studioPages.ts';
export type { CaseDetails } from '../src/data/caseDetails.ts';

export const casePath='projects/';
const pathFor=(id:string)=>casePath+id+'/';
const ordering=[...featuredProjects,...projectEntries.filter(item=>!featuredProjects.includes(item))];
const lead=({attribution,role,...period}:CaseDetails)=>copy([attribution?.ru,role?.ru,projectPeriod(period)].filter(Boolean).join(' · '),
  [attribution?.en,role?.en,projectPeriod(period)].filter(Boolean).join(' · '));
export const caseTemplate:Page={
  title:copy('Кейсы','Work'),lead:copy('Кейсы и свои разработки','Work and studio products'),
  group:copy('Каталог','Catalogue'),
  rows:ordering.map(entry=>{
    const {project}=entry;
    const work=originalDetails(entry);
    return {title:project.title,description:project.description,lead:lead(work),work,path:pathFor(project.id),
      ...(project.founderOnly?{hidden:true}:{}),...(featuredProjects.includes(entry)?{layout:'highlight' as const}:{})};
  }),
};
const originals=new Map(caseTemplate.rows.map(row=>[row.path,row]));
const media=(src:string)=>typeof src==='string' && /^\/media\/[a-f0-9]{64}\.webp$/.test(src);
const dimension=(n:number)=>Number.isInteger(n)&&n>0&&n<=16384;
function localized(value:Page['title']|undefined,max:number,required=false) {
  for (const l of ['ru','en'] as const) {
    if (typeof value?.[l]!=='string' || value[l].length>max || (required && !value[l].trim())) throw Error('Проверьте текст на обоих языках.');
  }
  return copy(value!.ru.trim(),value!.en.trim());
}
function validateDetails(id:string,work:CaseDetails,hidden:boolean,publish:boolean):CaseDetails {
  const {year,endYear,kind,icon,author,links,technologies,shots,product,productTitle,productLead}=work;
  const original=originals.get(pathFor(id))?.work;
  if(kind!=='studio'&&kind!=='client') throw Error('Выберите тип проекта.');
  if(!Number.isInteger(year)||year<1900||year>2100) throw Error('Проверьте год выпуска.');
  if(endYear!==undefined && (!Number.isInteger(endYear)||endYear<year||endYear>2100)) throw Error('Проверьте год окончания проекта.');
  if((product&&(kind!=='studio'||hidden)) || (requiredProduct(id)&&!product)) throw Error('Публичный продукт должен остаться в каталоге своих разработок.');
  if(author!==undefined && (typeof author!=='string'||!/^team\/[a-z0-9]+(?:-[a-z0-9]+)*\/$/.test(author)||author.length>100)) throw Error('Выберите автора из команды.');
  if((productTitle!==undefined||productLead!==undefined) && !product) throw Error('Название и описание продукта заполняются только для отдельных страниц продукта.');
  if(icon!==undefined && icon!==original?.icon && !media(icon)) throw Error('Выберите иконку из медиатеки.');
  const result:CaseDetails={kind,year,...(endYear?{endYear}:{}),...(product?{product:true}:{}),...(author?{author}:{}),...(icon?{icon}:{})};
  for(const key of ['attribution','role','detailedDescription','technicalChallenges','problemSolved'] as const){
    if(work[key]===undefined) continue;
    const text=localized(work[key],key==='attribution'||key==='role'?180:6000);
    if(!text.ru&&!text.en) continue;
    if(publish&&(!text.ru||!text.en)) throw Error('Заполните оба перевода или оставьте оба поля пустыми.');
    result[key]=text;
  }
  if(technologies!==undefined){
    if(!Array.isArray(technologies)||technologies.length>50||technologies.some(t=>typeof t!=='string'||t.length>80)) throw Error('Проверьте список технологий.');
    result.technologies=[...new Set(technologies.map(t=>t.trim()).filter(Boolean))];
  }
  if(productTitle!==undefined){
    const text=localized(productTitle,120);
    if(text.ru||text.en) result.productTitle=text;
  }
  if(productLead!==undefined){
    const text=localized(productLead,800);
    if(text.ru||text.en) result.productLead=text;
  }
  if(links!==undefined){
    if(!Array.isArray(links)||links.length>15) throw Error('Укажите не более 15 ссылок.');
    result.links=links.map(link=>{
      const url=link?.url;
      const target=typeof url==='string'&&url.length<=2048&&/^https:\/\/[^\s/\\][^\s\\]*$/.test(url)?URL.parse(url):null;
      if((!target||target.username||target.password) && (publish||url!=='')) throw Error('Укажите ссылку HTTPS без логина и пароля.');
      return {url,label:localized(link.label,120,publish)};
    });
  }
  if(shots!==undefined){
    if(!Array.isArray(shots)||shots.length>20||new Set(shots.map(shot=>shot?.src)).size!==shots.length) throw Error('Выберите до 20 разных снимков.');
    result.shots=shots.map(({src,width,height,alt,caption})=>{
      if(!media(src)&&!original?.shots?.some(shot=>shot.src===src)) throw Error('Выберите снимок из медиатеки.');
      if(!dimension(width)||!dimension(height)) throw Error('Проверьте размеры снимка.');
      return {src,width,height,caption:localized(caption,400),alt:localized(alt,400)};
    });
  }
  return result;
}
export function caseSettings(value:Page,publish:boolean):Page {
  if(!Array.isArray(value?.rows)||value.rows.length>150) throw Error('Добавьте до 150 кейсов.');
  const paths=new Set(value.rows.map(r=>r?.path));
  if(paths.size!==value.rows.length||caseTemplate.rows.some(r=>!paths.has(r.path))) throw Error('Проверьте список кейсов и повторяющиеся адреса.');
  const rows=value.rows.map((row):Row=>{
    const path=row?.path;
    const id=typeof path==='string'?path.split('/')[1]:'';
    if(!id||!validCaseId(id)||path!==pathFor(id)) throw Error('Проверьте адрес кейса.');
    const original=originals.get(path);
    const details=row.work??original?.work;
    if(!details) throw Error('Укажите данные нового проекта.');
    try {
      const title=localized(row.title,120,publish);
      const description=localized(row.description??original?.description,800,publish);
      const work=validateDetails(id,details,!!row.hidden,publish);
      return {title,description,work,lead:lead(work),path,...(row.hidden?{hidden:true}:row.layout==='highlight'?{layout:'highlight' as const}:{})};
    } catch(error) {
      throw Error(id+' — '+(error instanceof Error ? error.message : 'Проверьте данные кейса.'));
    }
  });
  const count=rows.filter(row=>row.layout==='highlight').length;
  if(publish && (count<3||count>5)) throw Error('Выберите от трёх до пяти избранных кейсов.');
  return {...caseTemplate,rows};
}

function details(row:Row) { return row.work??originals.get(row.path)!.work!; }
export function caseShots(id:string,settings?:Page) {
  const row=settings?.rows.find(r=>r.path===pathFor(id))??originals.get(pathFor(id));
  return row?details(row).shots??[]:[];
}
function asEntry(row:Row,base?:ProjectEntry):ProjectEntry {
  const {kind,role,attribution,year,endYear,icon,links,detailedDescription,problemSolved,technicalChallenges,technologies}=details(row);
  return {kind,role,attribution:attribution??copy('QUSAD.prod','QUSAD.prod'),project:{
    id:row.path!.split('/')[1],title:row.title,description:row.description??base!.project.description,
    year,endYear,icon,links,detailedDescription,problemSolved,technicalChallenges,technologies,badges:base?.project.badges,
    ...(row.hidden?{founderOnly:true}:{}),
  }};
}
export function resolvedEntries(settings?:Page):ProjectEntry[] {
  if(!settings) return projectEntries;
  const rows=new Map(settings.rows.map(row=>[row.path,row]));
  const entries=projectEntries.map(entry=>{
    const row=rows.get(pathFor(entry.project.id));
    return row?asEntry(row,entry):entry;
  });
  for(const row of settings.rows) if(!originals.has(row.path)) entries.push(asEntry(row));
  return entries.sort((a,b)=>b.project.year-a.project.year);
}
export function visibleCases(settings?:Page) {
  return resolvedEntries(settings).filter(({project})=>!project.founderOnly);
}
export function productEntries(settings:Page=caseTemplate):ProjectEntry[] {
  const products=new Set(settings.rows.filter(row=>details(row).product).map(row=>row.path));
  return visibleCases(settings).filter(entry=>entry.kind==='studio' && products.has(pathFor(entry.project.id)));
}

function card(entry:ProjectEntry):PublishedCard {
  const {kind,attribution,role,project:{title,description,year,endYear,icon,technologies}}=entry;
  return {title,description,kind,attribution,role,year,endYear,icon,technologies};
}
const originalCards=new Map(projectEntries.map(entry=>[entry.project.id,JSON.stringify(card(entry))]));
export function withPlacement(html:string,settings?:Page) {
  if(!settings)return html;
  const ids=(rows:Page['rows'])=>rows.map(row=>row.path!.split('/')[1]).filter(validCaseId);
  const featured=ids(settings.rows.filter(r=>!r.hidden&&r.layout==='highlight'));
  const excluded=ids(settings.rows.filter(r=>r.hidden));
  const edited:Record<string,PublishedCard>={};
  for(const entry of visibleCases(settings)) {
    const id=entry.project.id;
    const data=card(entry);
    if(featured.includes(id)) {
      const shots=caseShots(id,settings).slice(0,3);
      if(JSON.stringify(shots)!==JSON.stringify(caseShots(id).slice(0,3))) data.shots=shots;
    }
    if(JSON.stringify(data)!==originalCards.get(id)) edited[id]=data;
  }
  if(Object.keys(edited).length) {
    const payload=encodeURIComponent(JSON.stringify(edited));
    html=html.replace('<html ',()=>'<html data-cards="'+payload+'" ');
  }
  return html.replace('<html ','<html data-featured="'+featured.join(',')+'" data-founder-only="'+excluded.join(',')+'" ');
}

// Older service pages contain a static list, while CMS pages use structured rows.
export function excludedCases(settings:Page=caseTemplate) {
  return new Set(settings.rows.filter(row=>row.hidden).map(row=>row.path));
}

export function filterServiceCases(html:string, excluded:Set<string|undefined>) {
  if(!excluded.size) return html;
  return html.replace(/<section class="services-section service-cases">[^]*?<\/section>/g, section=>{
    const filtered=section.replace(/<li>[^]*?<\/li>/g,item=>{
      const path=item.match(/href="\/(?:ru\/|en\/)?(projects\/[a-z0-9-]+\/)"/)?.[1];
      return path && excluded.has(path)?'':item;
    });
    return filtered.includes('<li>')?filtered:'';
  });
}
