import { useEffect, useState } from 'react';
import { useT } from '../context/language';
import { siteData } from '../data/data';
import { telegramUrl } from '../utils/format';
import { IconCheck, IconCopy, IconMail, IconTelegram } from './icons';
import { SocialLinks } from './SocialLinks';
import './Contact.css';

export function Contact() {
  const t = useT();
  const { telegram, email } = siteData.personalInfo;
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
    <section id="contact" className="section" aria-labelledby="contact-title">
      <div className="container">
        <div className="contact-card reveal">
          <span className="section-eyebrow" aria-hidden="true">
            06
          </span>
          <h2 id="contact-title" className="contact-card__title">
            {t('contact.title')}
          </h2>
          <p className="contact-card__text">{t('contact.text')}</p>

          <div className="contact-card__actions">
            <a className="btn btn--primary" href={telegramUrl(telegram)} target="_blank" rel="noopener noreferrer">
              <IconTelegram />
              {telegram}
            </a>
            <div className="contact-card__email">
              <a className="btn btn--secondary" href={`mailto:${email}`}>
                <IconMail />
                {email}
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

          <SocialLinks exclude={['telegram', 'email']} labeled className="contact-card__socials" />

          <p className="visually-hidden" role="status">
            {copied ? t('contact.copied') : ''}
          </p>
        </div>
      </div>
    </section>
  );
}
