import { completeHead } from './seo.ts';
import { studio } from '../src/domain/studio.ts';
import { productPath } from '../src/data/independent.ts';
import { casePath, productEntries, resolvedEntries } from './caseSettings.ts';
import { inquiryPaths } from './inquiry.ts';
import type { Locale, Publication } from './model.ts';
import type { PageRecord } from './pageContent.ts';
import { page } from './pages.ts';
import { mapPath, searchPath, type SearchItem } from './search.ts';
import { liveCopy } from './siteCopy.ts';
import { studioPaths } from './studioPages.ts';
import { teamPaths, teamSettings, teamTemplate } from './team.ts';

const index = '/articles/';
export function templatePath(path: string) {
  if (path === '/'+studio.founder) return path;
  if (path===mapPath || inquiryPaths.includes(path) || path===searchPath || studioPaths.includes(path) ||
      path.startsWith('/products/') || path.startsWith('/team/')) return '/studio/';
  return path.startsWith('/projects/') ? '/projects/' : path.startsWith(index) ? index : path;
}

// Each build, local page and search index must see the same approved versions.
export function publication(base:string[], posts:Publication[], records:Record<string,PageRecord>) {
  const placement = records[casePath]?.live?.value;
  const members = records['team/']?.live?.value;
  const founderName = records[studio.founder]?.live?.value.rows.find(row=>row.path==='profile.name')?.title;
  let team = members && teamSettings(members,true);
  if (founderName) {
    const source = team ?? teamTemplate;
    team = {...source,rows:source.rows.map(row=>row.person==='founder'?{...row,title:founderName}:row)};
  }
  const paths = [...new Set([...base, ...studioPaths, ...inquiryPaths, searchPath,
    ...teamPaths(team), ...resolvedEntries(placement).map(({project})=>'/projects/'+project.id+'/'),
    ...productEntries(placement).map(({project})=>'/'+productPath(project.id)),
    ...posts.map(post=>index+post.slug+'/'), mapPath])];
  function render(template:string, path:string, lang:Locale, entries:SearchItem[]=[]) {
    const override = path==='/'||path.startsWith('/projects/') ? placement : records[path.slice(1)]?.live?.value;
    const html = page(template,path,lang,posts,override,entries,placement,liveCopy(records,path),team,
      slug=>records['services/'+slug+'/']?.live?.value);
    return completeHead(html, path, lang);
  }
  return {paths,render};
}
