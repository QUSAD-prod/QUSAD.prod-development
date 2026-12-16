type Entry = {path:string; title:string; body:string};
const normalize = (text:string) => text.toLowerCase().replaceAll('ё','е').replace(/[-_]/g,' ');

export function matches(entries: Entry[], query:string) {
  const terms=normalize(query.trim()).split(/\s+/);
  if (!terms[0]) return [];
  return entries.flatMap(entry=>{
    const title=normalize(entry.title);
    const text=normalize(entry.body+' '+entry.path);
    if (!terms.every(term=>title.includes(term)||text.includes(term))) return [];
    const score=terms.reduce((total,t)=>total+(title.startsWith(t)?3:title.includes(t)?2:0),0);
    const at=Math.max(0,text.indexOf(terms[0]));
    const start=at>60 && at<entry.body.length ? entry.body.lastIndexOf(' ',at-40)+1 : 0;
    const excerpt=entry.body.slice(start,start+156);
    return [{...entry,score,excerpt:(start?'…':'')+excerpt+(entry.body.length>start+156?'…':'')}];
  }).sort((a,b)=>b.score-a.score);
}

export async function setupSearch(main:HTMLElement) {
  const lang=document.documentElement.lang;
  const ru=lang==='ru';
  const labels:Record<string,string>=ru ?
    {services:'Услуги', projects:'Кейсы', products:'Продукты', industries:'Отрасли', articles:'Блог'} :
    {services:'Services', projects:'Work', products:'Products', industries:'Industries', articles:'Blog'};
  const input=main.querySelector('input')!;
  const status=main.querySelector<HTMLElement>('[role=status]')!;
  const results=main.querySelector<HTMLElement>('#search-results')!;
  const url=new URL(location.href);
  input.value=(url.searchParams.get('q')??'').slice(0,120);
  input.focus({preventScroll:true});
  status.textContent=ru?'Загружаем поиск…':'Loading search…';
  let entries:Entry[];
  try {
    const response=await fetch('/'+lang+'/search-index.json');
    if (!response.ok) throw Error();
    entries=await response.json();
    if (!Array.isArray(entries)) throw Error();
  } catch {
    status.textContent=ru?'Поиск недоступен. Обновите страницу.':'Search unavailable. Reload the page.';
    return;
  }
  function render() {
    const query=input.value.trim();
    const found=matches(entries,query);
    results.replaceChildren();
    status.textContent=!query ? '' : found.length ? (ru?'Найдено · ':'Results · ')+found.length :
      (ru?'Совпадений нет. Попробуйте другое название или технологию.':'No matches. Try a different name or technology.');
    const groups=new Map<string,HTMLElement>();
    for (const {title,path,excerpt} of found) {
      const group=labels[path.split('/')[1]]??(ru?'Студия':'Studio');
      let section=groups.get(group);
      if (!section) {
        section=document.createElement('section');
        const heading=document.createElement('h2');
        heading.textContent=group;
        section.append(heading);
        groups.set(group,section);
        results.append(section);
      }
      const link=document.createElement('a');
      link.href='/'+lang+path;
      const name=document.createElement('strong');
      name.textContent=title+' ↗';
      const text=document.createElement('p');
      text.textContent=excerpt;
      link.append(name,text);
      section.append(link);
    }
  }
  input.oninput=()=>{
    if(input.value.trim()) url.searchParams.set('q',input.value);
    else url.searchParams.delete('q');
    history.replaceState(null,'',url);
    render();
  };
  input.form!.onsubmit=event=>{
    event.preventDefault();
    results.querySelector('a')?.focus();
  };
  main.onkeydown=event=>{
    if(event.key==='Escape') { input.focus(); input.select(); return; }
    if(!['ArrowDown','ArrowUp'].includes(event.key)) return;
    const items=[input,...results.querySelectorAll('a')];
    const current=items.findIndex(el=>el===event.target);
    if(current===-1) return;
    event.preventDefault();
    items[current+(event.key==='ArrowDown'?1:-1)]?.focus();
  };
  render();
}
