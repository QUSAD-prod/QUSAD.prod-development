import type { Project } from '../types';

type Period = Pick<Project, 'year' | 'endYear'>;

export function projectPeriod({year, endYear}: Period) {
  return endYear && endYear > year ? `${year}–${endYear}` : String(year);
}

export function projectYears({year, endYear = year}: Period) {
  return Array.from({length: endYear - year + 1}, (_, offset) => year + offset);
}
