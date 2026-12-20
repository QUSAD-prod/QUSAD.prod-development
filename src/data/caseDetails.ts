import type { Localized, Project } from '../types';
import type { ProjectEntry, ProjectKind } from './derived.ts';
import { publicProducts } from './independent.ts';
import { reelMedia } from './reelMedia.ts';
import { copy, studio } from '../domain/studio.ts';

export type CaseShot = NonNullable<(typeof reelMedia)[string]>[number];
export type CaseDetails = Pick<Project, 'year'|'endYear'|'icon'|'technologies'|'detailedDescription'|'technicalChallenges'|'problemSolved'> & {
  kind:ProjectKind;
  product?:boolean;
  productTitle?:Localized;
  productLead?:Localized;
  author?:string;
  attribution?:Localized;
  role?:Localized;
  links?:{url:string;label:Localized}[];
  shots?:CaseShot[];
};
export type PublishedCard = Pick<Project,'title'|'description'|'year'|'endYear'|'icon'|'technologies'> & Pick<ProjectEntry,'attribution'|'role'|'kind'> & {shots?:CaseShot[]};
export const validCaseId=(id:string)=>id.length<=80 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) && !Object.hasOwn(Object.prototype,id);
export const requiredProduct=(id:string)=>publicProducts.some(project=>project.id===id);

// Shared by the editor and publisher when opening pre-CMS revisions.
export function originalDetails({project,kind,attribution,role}:ProjectEntry):CaseDetails {
  const {id,year,icon,technologies,detailedDescription,technicalChallenges,problemSolved,links}=project;
  return {year,...(project.endYear?{endYear:project.endYear}:{}),kind,attribution,author:studio.founder,
    ...(requiredProduct(id)?{product:true}:{}),...(role?{role}:{}),...(icon?{icon}:{}),
    ...(detailedDescription?{detailedDescription}:{}),...(technicalChallenges?{technicalChallenges}:{}),
    ...(problemSolved?{problemSolved}:{}),...(technologies?{technologies}:{}),
    ...(links?{links:links.map(({url,label})=>({url,label:typeof label==='string'?copy(label,label):label}))}:{}),
    ...(reelMedia[id]?{shots:reelMedia[id]}:{}),
  };
}
