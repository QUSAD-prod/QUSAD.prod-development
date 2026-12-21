import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '../context/language';
import { consentKey, consentLifetime, readChoice, type Analytics } from '../domain/analytics';
import { readStorage, writeStorage } from '../utils/storage';
import './AnalyticsConsent.scss';

export function AnalyticsConsent({service}: {service: Analytics}) {
  const {language} = useLanguage();
  const ru = language === 'ru';
  const [choice, setChoice] = useState(() => readChoice(readStorage(consentKey),service.version));
  const [editing, setEditing] = useState(false);
  const allowed = choice?.allowed === true;

  useEffect(() => {
    if (allowed) return service.start();
  }, [allowed, service]);

  useEffect(() => {
    const sync = () => setChoice(readChoice(readStorage(consentKey),service.version));
    const storage = (e: StorageEvent) => {
      if (e.key === consentKey || e.key === null) sync();
    };
    window.addEventListener('storage',storage);
    window.addEventListener('pageshow',sync);
    // Browser timers cannot represent the whole 180-day interval.
    let timer = 0;
    function expire() {
      if (!choice) return;
      const left = choice.time + consentLifetime - Date.now();
      if (left <= 0) setChoice(null);
      else timer = window.setTimeout(expire, Math.min(left,86400000));
    }
    expire();
    return () => {
      clearTimeout(timer);
      window.removeEventListener('storage',storage);
      window.removeEventListener('pageshow',sync);
    };
  },[choice,service]);

  function choose(allowed: boolean) {
    const next = {allowed,time:Date.now(),version:service.version};
    writeStorage(consentKey,JSON.stringify(next));
    setChoice(next);
    setEditing(false);
  }

  return <>
    <button className="analytics-settings" type="button" onClick={()=>setEditing(true)}>
      {ru?'Настройки аналитики':'Analytics settings'}
    </button>
    {(!choice || editing) && createPortal(
      <aside className="analytics-choice" aria-labelledby="analytics-title">
        <h2 id="analytics-title">{ru?'Аналитика сайта':'Site analytics'}</h2>
        <p>{service.provider} — {service.purpose[language]} {ru?'Сайт работает и без аналитики.':'The site works without analytics.'}</p>
        <p><a href={'/'+language+'/cookies/'}>{ru?'Файлы cookie':'Cookies'}</a> · <a href={'/'+language+'/privacy/'}>{ru?'Политика конфиденциальности':'Privacy policy'}</a></p>
        <div>
          <button type="button" className="btn btn--secondary" onClick={()=>choose(false)}>
            {allowed ? (ru?'Отозвать согласие':'Withdraw consent') : (ru?'Отказаться':'Decline')}
          </button>
          <button type="button" className="btn btn--secondary" onClick={()=>choose(true)}>
            {ru?'Разрешить аналитику':'Allow analytics'}
          </button>
        </div>
      </aside>,document.body)}
  </>;
}
