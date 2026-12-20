import type { PageRecord } from './pageContent.ts';
import type { Page } from './studioPages.ts';

export type LoadMedia = (id:string)=>Buffer | Promise<Buffer>;

// Text and links never authorize publication of a private library item.
export function pageImageIds(path:string, page?:Page) {
  const ids=new Set<string>();
  function add(url?:string) {
    const id=url?.match(/^\/media\/([a-f0-9]{64})\.webp$/)?.[1];
    if(id) ids.add(id);
  }
  for(const row of page?.rows??[]) {
    if(path==='team/' && !row.hidden && row.path && row.person!=='founder') add(row.profile?.avatar);
    if(path==='projects/') {
      add(row.work?.icon);
      for(const shot of row.work?.shots??[]) add(shot.src);
    }
  }
  return ids;
}

export function liveImageIds(records:Record<string,PageRecord>) {
  return new Set(['team/','projects/'].flatMap(path=>[...pageImageIds(path,records[path]?.live?.value)]));
}
