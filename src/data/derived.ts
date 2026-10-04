import type { Project, WorkExperience } from '../types';
import { fullYearsSince } from '../utils/format';
import { siteData } from './data';

export interface ProjectEntry {
  project: Project;
  experience: WorkExperience;
}

/** Все проекты из опыта работы, новые сверху (внутри года — порядок как в data.ts). */
export const projectEntries: ProjectEntry[] = siteData.workExperience
  .flatMap((experience) => (experience.projects ?? []).map((project) => ({ project, experience })))
  .sort((a, b) => b.project.year - a.project.year);

export const projectYears: number[] = [...new Set(projectEntries.map(({ project }) => project.year))].sort(
  (a, b) => b - a,
);

export function findProjectEntry(id: string): ProjectEntry | undefined {
  return projectEntries.find(({ project }) => project.id === id);
}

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

// Flutter и Dart есть почти везде — в «экосистеме» они только шумят
const ECOSYSTEM_EXCLUDE = new Set(['Flutter', 'Dart']);

/** Библиотеки и сервисы из проектов, отсортированные по числу проектов, где они использовались. */
export const ecosystem: { name: string; count: number }[] = (() => {
  const counts = new Map<string, number>();
  for (const { project } of projectEntries) {
    for (const tech of new Set(project.technologies ?? [])) {
      if (!ECOSYSTEM_EXCLUDE.has(tech)) counts.set(tech, (counts.get(tech) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
})();
