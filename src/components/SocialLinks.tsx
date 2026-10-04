import type { ComponentType, SVGProps } from 'react';
import { siteData } from '../data/data';
import { telegramUrl } from '../utils/format';
import { IconGitHub, IconLinkedIn, IconMail, IconTelegram } from './icons';

type SocialId = 'telegram' | 'github' | 'linkedin' | 'email';

interface Social {
  id: SocialId;
  label: string;
  href: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
}

const { telegram, github, linkedin, email } = siteData.personalInfo;

const SOCIALS: Social[] = [
  { id: 'telegram', label: 'Telegram', href: telegramUrl(telegram), Icon: IconTelegram },
  { id: 'github', label: 'GitHub', href: github, Icon: IconGitHub },
  { id: 'linkedin', label: 'LinkedIn', href: linkedin, Icon: IconLinkedIn },
  { id: 'email', label: 'Email', href: `mailto:${email}`, Icon: IconMail },
];

interface SocialLinksProps {
  className?: string;
  exclude?: SocialId[];
  /** Показывать подписи рядом с иконками */
  labeled?: boolean;
  onNavigate?: () => void;
}

export function SocialLinks({ className = '', exclude = [], labeled = false, onNavigate }: SocialLinksProps) {
  return (
    <ul className={`socials ${className}`}>
      {SOCIALS.filter(({ id }) => !exclude.includes(id)).map(({ id, label, href, Icon }) => {
        const external = !href.startsWith('mailto:');
        return (
          <li key={id}>
            <a
              href={href}
              className={labeled ? 'btn btn--secondary' : 'icon-btn icon-btn--lg'}
              aria-label={labeled ? undefined : label}
              title={labeled ? undefined : label}
              target={external ? '_blank' : undefined}
              rel={external ? 'noopener noreferrer' : undefined}
              onClick={onNavigate}
            >
              <Icon />
              {labeled && label}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
