import { studioCases as cases, featuredProjects as defaults, type ProjectEntry } from './derived';
import { reelMedia as staticMedia } from './reelMedia';
import type { PublishedCard } from './caseDetails';

const { founderOnly, featured, cards } = document.documentElement.dataset;
const excluded = new Set(founderOnly?.split(','));
const overrides:Record<string, PublishedCard> = cards ? JSON.parse(decodeURIComponent(cards)) : {};
const catalogue=new Map(cases.map(entry=>[entry.project.id,entry]));
export const reelMedia={...staticMedia};
for(const [id,card] of Object.entries(overrides)) {
  const base=catalogue.get(id);
  // Previously published overrides contained only a title and summary.
  if(!card.kind && base){
    catalogue.set(id,{...base,project:{...base.project,title:card.title,description:card.description}});
    continue;
  }
  const {kind,role,attribution,shots,...summary}=card;
  catalogue.set(id,{kind,role,attribution,project:{id,...summary,badges:base?.project.badges}});
  if(shots) reelMedia[id]=shots.length?shots:undefined;
}
export const studioCases:ProjectEntry[]=Array.from(catalogue.values()).filter(({project})=>!excluded.has(project.id))
  .sort((a,b)=>b.project.year-a.project.year);

// Published pages can carry a stale data-featured list after a case is
// renamed, removed, or hidden. Keep the reel populated with the canonical
// selection in that situation instead of rendering an empty, spinning track.
const configuredFeatured = Array.from(new Set(featured?.split(',')))
  .map(id => studioCases.find(({project}) => project.id === id))
  .filter((entry): entry is (typeof studioCases)[number] => entry !== undefined);

const visibleDefaults = defaults.map(({project})=>studioCases.find(entry=>entry.project.id===project.id)).filter(entry=>entry!==undefined);
export const featuredProjects = configuredFeatured.length >= 3
  ? configuredFeatured.slice(0, 5)
  : [...new Set([...configuredFeatured, ...visibleDefaults])].slice(0, 5);
