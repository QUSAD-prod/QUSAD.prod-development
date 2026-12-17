import { useEffect, useState } from 'react';
import { useLanguage, useT } from '../context/language';
import { studio } from '../domain/studio';
import { telegramUrl } from '../utils/format';
import { IconCheck, IconCopy, IconMail, IconTelegram } from './icons';
import { SocialLinks } from './SocialLinks';
import { Section } from './Section';
import './Contact.scss';

export function Contact() {
  const t = useT();
  const {language}=useLanguage();
  const { telegram, email } = studio;
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
    } catch {
      // Clipboard API недоступен (http, старый браузер) — открываем почтовый клиент
      window.location.href = `mailto:${email}`;
    }
  };

  return (
    <Section id="contact" depthScene="contact">
      <svg className="contact-depth" viewBox="0 0 520 380" aria-hidden="true"
        focusable="false" fill="none" stroke="currentColor">
        <path d="M2 91h186l135-73h152l41 36v209l-198 102H53L2 320Z" />
        <path d="M17 106h179l130-71h142l31 26v187l-188 99H59l-42-34" opacity=".52" />
        <path d="M10 166v-12m0 36v-14m0 40v-14m0 38v-14" opacity=".65" />
      </svg>
      <div className="contact-card">
        <h2 id="contact-title" data-reveal="lines" className="contact-card__title">
          <span className="motion-line"><span>{t('contact.title')}</span></span>{' '}
          <span className="motion-line contact-card__invite"><span>{t('contact.invite')}</span></span>
        </h2>
        <p data-reveal="from-left" className="contact-card__text">{t('contact.text')}</p>

        {!document.documentElement.dataset.page && <div className="studio-links contact-card__forms">
          <a className="btn btn--primary" href={'/'+language+'/brief/'}>{t('nav.brief')} ↗</a>
          <a className="btn btn--secondary" href={'/'+language+'/contact/'}>{t('nav.short')} ↗</a>
        </div>}
        <div data-reveal="fade" className="contact-card__actions">
          <a className="btn btn--primary" href={telegramUrl(telegram)} target="_blank" rel="noopener noreferrer">
            <IconTelegram />
            {telegram}
          </a>
          <div className="contact-card__email">
            <a className="btn btn--secondary" href={`mailto:${email}`}>
              <IconMail />
              <span>{email}</span>
            </a>
            <button
              type="button"
              className="icon-btn icon-btn--lg"
              onClick={copyEmail}
              aria-label={t('contact.copy')}
              title={t('contact.copy')}
            >
              {copied ? <IconCheck /> : <IconCopy />}
            </button>
          </div>
        </div>


        {document.documentElement.dataset.page === 'founder' && <SocialLinks exclude={['telegram', 'email']} labeled className="contact-card__socials" />}

        <p className="visually-hidden" role="status">
          {copied ? t('contact.copied') : ''}
        </p>
      </div>
    </Section>
  );
}
