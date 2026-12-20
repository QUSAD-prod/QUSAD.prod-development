export type Language = 'ru' | 'en';

export type Localized<T = string> = Record<Language, T>;

/** Месяц в формате `YYYY-MM`. */
export type YearMonth = `${number}-${number}`;

export type ProjectBadge = 'favorite' | 'first-flutter' | 'first-freelance' | 'most-complex';

export interface ProjectLink {
  label: string | Localized;
  url: string;
}

export interface Project {
  /** Keep the detail URL and founder profile, omit the studio listing. */
  founderOnly?: boolean;
  id: string;
  title: Localized;
  description: Localized;
  detailedDescription?: Localized;
  problemSolved?: Localized;
  technicalChallenges?: Localized;
  technologies?: string[];
  badges?: ProjectBadge[];
  links?: ProjectLink[];
  year: number;
  endYear?: number;
  icon?: string;
}

export interface WorkExperience {
  id: string;
  position: Localized;
  company: Localized;
  start: YearMonth;
  /** Не указан — работа продолжается. */
  end?: YearMonth;
  description: Localized;
  responsibilities?: Localized<string[]>;
  techStack?: string[];
  projects?: Project[];
}

export interface Education {
  id: string;
  institution: Localized;
  specialization: Localized;
  period: string;
  location: Localized;
  url?: string;
  certificateNumber?: string;
  type?: 'education' | 'hackathon';
  award?: Localized;
  description?: Localized;
}

export interface Highlight {
  projectId: string;
  value: string;
  label: Localized;
}

export interface Advantage {
  id: 'architecture' | 'interfaces' | 'release';
  title: Localized;
  description: Localized;
}

export interface SkillGroup {
  id: string;
  title: Localized;
  items: string[];
}

export interface PersonalInfo {
  nickname: string;
  fullName: Localized;
  position: Localized;
  tagline: Localized;
  avatar?: string;
  email: string;
  telegram: string;
  github: string;
  linkedin: string;
  resumeUrl?: string;
  /** `YYYY-MM-DD` */
  birthDate: string;
  /** `YYYY-MM-DD` — начало коммерческой разработки, от него считается стаж. */
  careerStart: string;
  country: Localized;
  city: Localized;
  summary: Localized;
}

export interface SiteData {
  personalInfo: PersonalInfo;
  highlights: Highlight[];
  advantages: Advantage[];
  skills: SkillGroup[];
  workExperience: WorkExperience[];
  education: Education[];
}
