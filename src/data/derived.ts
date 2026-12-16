import { independentProjects } from './independent.ts';
import type { Localized, Project, WorkExperience } from '../types';
import { fullYearsSince } from '../utils/format.ts';
import { siteData } from './data.ts';

export const projectKinds = ['studio', 'client'] as const;
export type ProjectKind = typeof projectKinds[number];

export interface ProjectEntry {
  kind: ProjectKind;
  project: Project;
  attribution: Localized;
  role?: Localized;
}

export const projectEntries: ProjectEntry[] = [
  ...independentProjects.map((project) => ({ kind: 'studio' as const, project, attribution: project.attribution })),
  ...siteData.workExperience.flatMap(({ company, projects, position }) =>
    (projects ?? []).map((project) => ({ kind: 'client' as const, project, attribution: company, role: position })),
  ),
].sort((a, b) => b.project.year - a.project.year);

export const studioCases = projectEntries.filter(({project}) => !project.founderOnly);

export function findProjectEntry(id: string): ProjectEntry | undefined {
  return projectEntries.find(({ project }) => project.id === id);
}

// Порядок на главной независим от сортировки каталога.
export const featuredProjects = ['intellera-online', 'grand-mobile-game', 'sing-box', 'rsreu-schedule', 'magic-flipper']
  .map(id => studioCases.find(({project}) => project.id === id))
  .filter((entry) => entry !== undefined);

export const sortedExperience: WorkExperience[] = [...siteData.workExperience].sort((a, b) =>
  b.start.localeCompare(a.start),
);

const lastYear = (period: string): number => {
  const years = period.match(/\d{4}/g);
  return years ? Number(years[years.length - 1]) : 0;
};

export const sortedEducation = [...siteData.education].sort(
  (a, b) => lastYear(b.period) - lastYear(a.period),
);

export const age = fullYearsSince(siteData.personalInfo.birthDate);
export const experienceYears = fullYearsSince(siteData.personalInfo.careerStart);

// Учитываем каждую технологию один раз в пределах проекта.
export const ecosystem: { name: string; count: number }[] = (() => {
  const counts = new Map<string, number>();
  for (const { project } of projectEntries) {
    for (const tech of new Set(project.technologies ?? [])) {
      counts.set(tech, (counts.get(tech) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
})();

export function creditKey({ project, kind }: ProjectEntry) {
  if (project.id === 'rsreu-schedule') return 'projects.personal';
  if (project.id === 'qusad-prod') return 'projects.internal';
  return kind === 'client' ? 'projects.type.client' : 'projects.type.studio';
}
