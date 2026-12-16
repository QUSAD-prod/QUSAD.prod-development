import { studio } from '../src/domain/studio.ts';
import type { Locale } from './model.ts';

export const inquiryPaths=['/contact/','/brief/'];

export function inquiryPage(html:string,lang:Locale,short:boolean) {
  const ru=lang==='ru';
  const title=short?(ru?'Контакты':'Contact'):(ru?'Бриф на разработку':'Project brief');
  const lead=short?(ru?'Расскажите о задаче или свяжитесь со студией напрямую.':'Tell us about your project or contact the studio directly.'):
    (ru?'Опишите задачу, выберите платформы и подготовьте материалы для оценки проекта.':'Outline your goals, choose platforms and prepare a brief for an estimate.');
  const main=`<main id="main" class="container services-main inquiry" tabindex="-1">
    <div><h1>${title}</h1><p>${lead}</p>
      <div class="studio-links">
        <a href="mailto:${studio.email}">${studio.email} ↗</a>
        <a href="https://t.me/${studio.telegram.slice(1)}">Telegram ↗</a>
      </div>
      <a href="/${lang}/${short?'brief':'contact'}/">${short?(ru?'Подробный бриф':'Detailed brief'):(ru?'Короткая форма':'Short form')} →</a>
    </div>
    <div id="brief-form" data-mode="${short?'short':'full'}"></div>
  </main>`;
  return html.replaceAll('STUDIO_TITLE',title+' | QUSAD.prod Studio').replaceAll('STUDIO_LEAD',lead)
    .replace('<main></main>',()=>main);
}
