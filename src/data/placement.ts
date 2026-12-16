import { studioCases as cases, featuredProjects as defaults } from './derived';

const { founderOnly, featured } = document.documentElement.dataset;
const excluded = new Set(founderOnly?.split(','));
export const studioCases = cases.filter(({project}) => !excluded.has(project.id));
export const featuredProjects = featured ? featured.split(',')
  .map(id => studioCases.find(({project}) => project.id===id))
  .filter(entry => entry!==undefined) : defaults;
