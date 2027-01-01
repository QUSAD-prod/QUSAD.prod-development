import { discuss, offerRole, roleEmail } from '../src/domain/collaboration.ts';
import { site, structuredData } from './seo.ts';
import type { Page, Row } from './studioPages.ts';
import type { Locale } from './model.ts';
import { teamProfiles } from './teamProfiles.ts';
import { copy, directions, roles, studio } from '../src/domain/studio.ts';

type Text = Page['title'];
const profileFields = ['role','expertise','about','collaboration','approach','interests','tasks','deliverables','experience','skills','education','contacts','highlights'] as const;
export type TeamProfile = Partial<Record<typeof profileFields[number], Text>> & {avatar?: string};
const keys = ['founder','ml','qa'];
const noData = copy('Нет данных','No data');
export const teamTemplate: Page = {
  title:copy('Команда','Team'), group:copy('О студии','About us'),
  lead:copy('Работаем удалённо с заказчиками по всему миру. Состав команды согласуем до старта проекта.',
    'We work remotely with clients worldwide and agree on the team before kickoff.'),
  rows: roles.map(({detail,title,expertise,href,avatar},i)=>({
    title:detail, person:keys[i], path:href,
    lead:copy(title.ru+' · '+expertise.ru,title.en+' · '+expertise.en),
    profile:{role:title,expertise,...teamProfiles[keys[i]],...(avatar?{avatar}:{})},
  })),
};

function originalMember(row:Row) {
  return teamTemplate.rows.find(member=>row.path ? row.path===member.path : row.person ? row.person===member.person :
    row.title?.ru===member.title.ru || row.title?.en===member.title.en);
}

// Only the three original cards used to be stored without a profile or permanent URL.
function legacyProfile(row:Row, original?:Row):TeamProfile {
  if (!row.lead || (row.lead.ru===original?.lead?.ru && row.lead.en===original?.lead?.en)) return original?.profile??{};
  const [ru,...ruRest]=row.lead.ru.split(' · ');
  const [en,...enRest]=row.lead.en.split(' · ');
  return {role:copy(ru,en),expertise:copy(ruRest.join(' · '),enRest.join(' · '))};
}

export function teamSettings(value:Page,publish:boolean):Page {
  if(!Array.isArray(value?.rows)||!value.rows.length||value.rows.length>100) throw Error('В команде может быть от 1 до 100 участников.');
  function pair(text:Text,max:number,required=false) {
    for(const lang of ['ru','en'] as const) {
      if(typeof text?.[lang]!=='string'||text[lang].length>max||(publish&&required&&!text[lang].trim())) {
        throw Error('Проверьте длину и заполнение полей команды на обоих языках.');
      }
    }
    return copy(text.ru.trim(),text.en.trim());
  }
  const paths = new Set<string>();
  const rows = value.rows.map((row):Row=>{
    const original = originalMember(row);
    const path = row.path ?? original?.path;
    const title = pair(row.title,120,true);
    const layout = row.layout==='highlight'?{layout:'highlight' as const}:{};
    const hidden = row.hidden?{hidden:true}:{};
    // Older editions allowed ordinary information blocks within the directory.
    if(!path && !row.person && !row.profile) return {title,...layout,...hidden,...(row.lead?{lead:pair(row.lead,1200)}:{}),
      ...(row.layout==='faq'?{layout:'faq' as const}:{})};
    if(typeof path!=='string'||path.length>86||!/^team[/][a-z0-9]+(?:-[a-z0-9]+)*[/]$/.test(path)||paths.has(path)) {
      throw Error('Проверьте адрес и повторы в списке участников.');
    }
    paths.add(path);
    const person = original?.person ?? path.split('/')[1];
    if(!original && keys.includes(person)) throw Error('Этот адрес уже занят участником команды.');
    const details = row.profile??legacyProfile(row,original);
    const profile:TeamProfile={};
    for (const key of profileFields) {
      if(details[key]===undefined) continue;
      const text=pair(details[key],key==='role'?180:key==='expertise'?1200:5000);
      if(text.ru || text.en) profile[key]=text;
    }
    const avatar=details.avatar;
    if(avatar!==undefined && (typeof avatar!=='string'||(!/^[/]media[/][a-f0-9]{64}[.]webp$/.test(avatar)&&
        !(path===studio.founder&&avatar==='/avatar.webp')))) throw Error('Выберите фото участника из медиатеки.');
    if(avatar) profile.avatar=avatar;
    const intro=(lang:Locale)=>[profile.role?.[lang],profile.expertise?.[lang]].filter(Boolean).join(' · ') || noData[lang];
    return {title,person,path,profile,lead:copy(intro('ru'),intro('en')),...layout,...hidden};
  });
  if(publish && rows.every(row=>row.hidden)) throw Error('Все участники скрыты.');
  return {title:pair(value.title,120,true),lead:pair(value.lead,400,true),group:teamTemplate.group,rows,
    ...(value.seo?{seo:{title:pair(value.seo.title,120),description:pair(value.seo.description,320)}}:{})};
}

export function teamPaths(team:Page=teamTemplate) {
  return team.rows.flatMap(row=>row.path && !row.hidden && row.path!==studio.founder?['/'+row.path]:[]);
}

export function teamListing(path:string,current:Page,team?:Page):Page {
  // Rendering reuses the validated record; validation happens on save.
  if(path==='/team/') return team ?? current;
  if(path!=='/studio/') return current;
  const rows:Row[]=[];
  let included=false;
  for(const row of current.rows) {
    const member=originalMember(row);
    if(!member && !row.person){rows.push(row);continue;}
    if(!team) { rows.push({...member,...row,path:row.path??member?.path});continue; }
    if(!included) {
      included=true;
      for(const entry of team.rows) {
        if(!entry.path || entry.hidden) continue;
        const local=current.rows.find(item=>originalMember(item)?.path===entry.path);
        if(local?.hidden) continue;
        rows.push({...entry,layout:entry.layout??local?.layout});
      }
    }
  }
  if(team&&!included) rows.push(...team.rows.filter(row=>row.path&&!row.hidden));
  return {...current,rows};
}

// Keep the homepage payload to the visible card fields only.
export function withTeam(html:string,team?:Page) {
  if(!team)return html;
  const visible=team.rows.filter(row=>row.path&&!row.hidden).map(row=>({
    detail:row.title,href:row.path,avatar:row.profile?.avatar,
    title:row.profile?.role??noData,expertise:row.profile?.expertise??noData,
  }));
  const payload=encodeURIComponent(JSON.stringify(visible));
  return html.replace('<html ',()=>'<html data-team="'+payload+'" ');
}

export function teamPage(html:string,path:string,lang:Locale,escape:(text:string)=>string,team:Page=teamTemplate,placement?:Page) {
  const member=team.rows.find(row=>!row.hidden && row.path && '/'+row.path===path);
  if(!member||member.path===studio.founder) throw Error('Профиль участника не найден.');
  const profile=member.profile??{};
  const base='/'+lang+'/';
  const name=member.title[lang];
  const description=member.lead?.[lang]||profile.role?.[lang]||noData[lang];
  const initials=name.split(/ +/).slice(0,2).map(word=>word[0]).join('');
  const portrait=profile.avatar ? '<img class="about-portrait" width="192" height="192" alt="" src="'+escape(profile.avatar)+'">' :
    '<span class="about-portrait member-initials" aria-hidden="true">'+escape(initials)+'</span>';
  const detail=(text?:Text)=>text?.[lang]?'<p>'+escape(text[lang])+'</p>':'';
  const heading=(title:Text)=>`<div class="section-head"><h2 class="section-title">${title[lang]}</h2></div>`;
  const section=(title:Text,content:string)=>!content?'':`
    <section class="section"><div class="container">
      ${heading(title)}<div class="member-detail">${content}</div>
    </div></section>`;
  const work=placement?.rows.filter(row=>row.work?.author===member.path&&row.path).map(row=>
    '<a href="'+base+escape(row.path!)+'">'+escape(row.title[lang])+' ↗</a>').join('');
  const services = member.path===roles[1].href ? ['data','ai','api'] :
    member.path===roles[2].href ? ['devops','support','web'] : [];
  const links=directions.filter(service=>services.includes(service.id)).map(service=>
    '<a href="'+base+service.path+'">'+escape(service.title[lang])+' ↗</a>').join('');
  const content=`<main id="main" tabindex="-1" class="member-page">
    <div class="container person-header">
      <a href="${base}studio/#team">← ${escape(team.title[lang])}</a>
      <h1 class="section-title">${escape(name)}</h1>
      ${detail(profile.role)}
      ${profile.expertise?.[lang] ? detail(profile.expertise) : ''}
      <div class="studio-links">
        <a class="btn btn--primary" href="${base}brief/">${discuss[lang]} ↗</a>
        <a href="${escape(roleEmail(name,lang))}">${offerRole[lang]} ↗</a>
      </div>
    </div>
    <section class="section" id="about">
      <div class="container about-grid">
        <div class="about-profile">
          <span class="about-profile__mark" aria-hidden="true">QUSAD.prod</span>
          <div class="about-pass">
            ${portrait}
            <div class="about-pass__identity">
              <p class="about-pass__name">${escape(name)}</p>
              <p class="about-pass__role">${escape(profile.role?.[lang] || studio.name)}</p>
            </div>
          </div>
        </div>
        <div class="about-story">
          ${heading(profile.about?.[lang]?copy('Обо мне','About me'):team.title)}
          ${detail(profile.about) || detail(profile.expertise) || detail(team.lead)}
        </div>
      </div>
    </section>
    ${section(copy('С какими задачами ко мне обращаются','How I can help'),detail(profile.tasks))}
    ${section(copy('Разбор задачи','How I’d approach a problem'),detail(profile.approach))}
    ${section(copy('Что вы получите','What you get'),detail(profile.deliverables))}
    ${section(copy('Моя роль в вашей команде','My role on your team'),detail(profile.collaboration))}
    ${section(copy('Достижения','Highlights'),detail(profile.highlights))}
    ${section(copy('Опыт работы','Work experience'),detail(profile.experience))}
    ${section(copy('Навыки и технологии','Skills and tools'),detail(profile.skills))}
    ${section(copy('Профессиональные интересы','Engineering interests'),detail(profile.interests))}
    ${section(copy('Образование и достижения','Education & achievements'),detail(profile.education))}
    ${section(copy('Собственные разработки','Independent projects'),work||'')}
    ${section(copy('Услуги студии','Studio services'),links)}
    ${section(copy('Обсудить проект','Discuss a project'),detail(profile.contacts)+
      '<a href="'+base+'brief/">'+copy('Описать задачу','Send a project brief')[lang]+' ↗</a>'+
      '<a href="mailto:'+studio.email+'">'+studio.email+' ↗</a>')}
  </main>`;
  const url = site + base + member.path;
  const schema = structuredData({
    '@type': 'ProfilePage', url, inLanguage: lang,
    mainEntity: {
      '@type': 'Person', '@id': site + '/' + member.path + '#person', name, url,
      jobTitle: profile.role?.[lang] || undefined,
      knowsAbout: profile.skills?.[lang]?.split(' · ').filter(Boolean),
      image: profile.avatar ? site + profile.avatar : undefined,
      worksFor: { '@type': 'Organization', '@id': site + '/#studio', name: studio.name },
    },
  });
  const title = [name, profile.role?.[lang]].filter(Boolean).join(' — ') + ' | ' + studio.name;
  return html.replace(/STUDIO_TITLE|STUDIO_LEAD/g,key=>escape(key==='STUDIO_TITLE'?title:description))
    .replace('property="og:type" content="website"', 'property="og:type" content="profile"')
    .replace('</head>', () => schema + '</head>')
    .replace(/<meta property="og:image"[^>]*>/,()=>profile.avatar?'<meta property="og:image" content="https://qusad-prod.com'+escape(profile.avatar)+'" />':'<meta property="og:image" content="https://qusad-prod.com/reel-media/qusad-current-home.webp" />')
    .replace('<main></main>',()=>content);
}
