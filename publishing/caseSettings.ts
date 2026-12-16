import { featuredProjects, projectEntries } from '../src/data/derived.ts';
import { publicProducts } from '../src/data/independent.ts';
import { copy } from '../src/domain/studio.ts';
import type { Page } from './studioPages.ts';

export const casePath='projects/';
const ordering=[...featuredProjects,...projectEntries.filter(item=>!featuredProjects.includes(item))];
export const caseTemplate:Page={
  title:copy('Кейсы','Work'),lead:copy('Витрина студии и профиль основателя','Studio work and founder profile'),
  group:copy('Каталог','Catalogue'),
  rows:ordering.map(({project,attribution,role})=>({
    title:project.title,lead:copy([attribution.ru,role?.ru,project.year].filter(Boolean).join(' · '),
      [attribution.en,role?.en,project.year].filter(Boolean).join(' · ')),
    path:casePath+project.id+'/',
    ...(project.founderOnly?{hidden:true}:{}),
    ...(featuredProjects.some(item=>item.project===project)?{layout:'highlight' as const}:{}),
  })),
};
export function caseSettings(value:Page,publish:boolean):Page {
  if(!Array.isArray(value?.rows)||value.rows.length!==caseTemplate.rows.length||
      new Set(value.rows.map(r=>r.path)).size!==caseTemplate.rows.length) throw Error('Проверьте список кейсов.');
  const rows:Page['rows']=value.rows.map(row=>{
    const original=caseTemplate.rows.find(r=>r.path===row.path);
    if(!original) throw Error('Неизвестный кейс.');
    const {title,lead,path}=original;
    if(row.hidden && publicProducts.some(p=>path===casePath+p.id+'/')) throw Error('Сначала снимите продукт с витрины.');
    return {title,lead,path,...(row.hidden?{hidden:true}:row.layout==='highlight'?{layout:'highlight' as const}:{})};
  });
  const count=rows.filter(row=>row.layout==='highlight').length;
  if(publish && (count<3||count>5)) throw Error('Выберите от трёх до пяти избранных кейсов.');
  return {...caseTemplate,rows};
}

export function visibleCases(settings?:Page) {
  const hidden=new Set(settings?.rows.filter(row=>row.hidden).map(row=>row.path));
  return projectEntries.filter(({project})=>!project.founderOnly && !hidden.has(casePath+project.id+'/'));
}

export function withPlacement(html:string,settings?:Page) {
  if(!settings)return html;
  const ids=(rows:Page['rows'])=>rows.map(row=>row.path?.split('/')[1]).filter(id=>id&&/^[a-z0-9-]+$/.test(id)).join(',');
  const featured=ids(settings.rows.filter(r=>!r.hidden&&r.layout==='highlight'));
  const excluded=ids(settings.rows.filter(r=>r.hidden));
  return html.replace('<html ',`<html data-featured="${featured}" data-founder-only="${excluded}" `);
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
