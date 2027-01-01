import { analytics } from '../src/domain/analytics.ts';
import MarkdownIt from 'markdown-it';
import { studio } from '../src/domain/studio.ts';
import { privacyTerms } from '../src/domain/inquiries.ts';
import type { Locale } from './model.ts';

const { escapeHtml } = new MarkdownIt().utils;
export const policyPaths = ['/privacy/', '/cookies/'];
export const inquiryPaths = ['/contact/', '/brief/', ...policyPaths];
const privacyTitle = { ru: 'Политика конфиденциальности', en: 'Privacy policy' };
const cookiesTitle = { ru: 'Файлы cookie и настройки сайта', en: 'Cookies and site preferences' };

export function policyPage(html: string, lang: Locale, cookies: boolean) {
  const tr = (ru: string, en: string) => lang === 'ru' ? ru : en;
  const title = cookies ? cookiesTitle[lang] : privacyTitle[lang];
  const lead = cookies
    ? analytics ? tr('Аналитика включается только с вашего согласия.', 'Analytics is only enabled with your consent.')
    : tr('Публичные страницы работают без аналитических и рекламных файлов cookie.',
         'The public site uses no analytics or advertising cookies.')
    : tr('QUSAD.prod Studio использует данные заявки, чтобы оценить проект, ответить на вопросы и подготовить предложение.',
         'QUSAD.prod Studio uses your enquiry to estimate the work, answer your questions and prepare a proposal.');
  const email = `<a href="mailto:${studio.email}">${studio.email}</a>`;
  const sections = cookies ? [
    [tr('Настройки на устройстве', 'Preferences on your device'),
     tr('В localStorage браузер запоминает язык, тему, настройку анимации и выбранную валюту. Эти данные остаются на устройстве, пока вы их не измените или не очистите данные сайта.',
        'Your browser keeps your language, theme, motion preference and currency in localStorage until you change them or clear site data.')],
    [tr('В пределах вкладки', 'In this tab'),
     tr('При переходах между страницами и смене языка сайт использует sessionStorage, чтобы восстановить позицию прокрутки. Эти данные удаляются при закрытии вкладки. Мы не сохраняем текст брифа и контакты в хранилищах браузера.',
        'The site uses sessionStorage to restore your scroll position when you navigate or change languages. Closing the tab clears this data. We do not write your brief or contact details to browser storage.')],
    [tr('Служебные файлы cookie', 'Essential cookies'),
     tr('Для входа в закрытый редактор используются временные файлы cookie. Проверка входа действует до пяти минут, сеанс редактора — до восьми часов. Для просмотра сайта и отправки заявки вход не нужен.',
        'The private editor uses temporary cookies to verify a sign-in for up to five minutes and maintain a session for up to eight hours. You can browse the site and send an enquiry without signing in.')],
    [tr('Как сбросить настройки', 'How to reset your preferences'),
     tr('Удалите данные сайта qusad-prod.com в настройках браузера. Если запретить их хранение, при следующем посещении может понадобиться заново выбрать настройки.',
        'Clear site data for qusad-prod.com in your browser settings. If you block storage, you may need to choose your preferences again when you return.')],
  ] : [
    [tr('Что получает студия', 'What we receive'),
     tr('При отправке формы мы получаем описание задачи, способ связи и указанные вами имя, платформы, стадию проекта, бюджет, сроки и ссылки на материалы. Вместе с ними передаются язык, тип формы, направление, валюта и ссылка на выбранный кейс или отрасль. Не указывайте пароли и закрытые данные.',
        'When you send the form, we receive your project description, contact details and any name, platforms, project stage, budget, timeline and links you provide. The form also includes its language, type, service, currency and any related case study or industry page. Please leave out passwords and confidential information.')],
    [tr('Ваш выбор', 'Your choice'),
     tr('Мы отправляем данные формы в студию только с вашего согласия, после нажатия «Отправить заявку». Вы можете скачать бриф на устройство без отправки.',
        'We send the form to the studio only with your consent and after you select “Send enquiry”. You can download the brief to your device without submitting it.')],
    [tr('Хранение и доступ', 'Storage and access'),
     tr('Срок хранения заявки в Google Cloud Firestore — один календарный год с момента отправки. Мы сохраняем номер заявки, дату и версию условий согласия. Заявка доступна владельцу студии. В личный чат Telegram владельцу приходит только номер заявки и ссылка на закрытый редактор.',
        'We keep your enquiry in Google Cloud Firestore for one calendar year from submission. We record the enquiry number, date and version of the consent terms. The studio owner can access the enquiry. The owner receives a private Telegram message containing only the enquiry number and a link to the private editor.')],
    [tr('Как изменить или удалить данные', 'How to update or delete your data'),
     tr(`Чтобы получить копию данных, исправить их, отозвать согласие или запросить удаление заявки, напишите на ${email}. Если сохранился номер заявки, укажите его в письме.`,
        `To request a copy, correct your details, withdraw consent or ask us to delete your enquiry, email ${email}. Include the enquiry number if you have it.`)],
  ];
  const status = analytics
    ? escapeHtml(analytics.provider + ' — ' + analytics.purpose[lang] + ' ' + analytics.disclosure[lang]) + ' ' +
      tr('Аналитика отключена до вашего согласия. Выбор сохраняется в localStorage на 180 дней. Отозвать согласие можно в разделе «Настройки аналитики» внизу страницы.',
         'Analytics is off until you agree. Your choice is saved in localStorage for 180 days. Withdraw consent in Analytics settings at the bottom of the page.')
    : tr('Счётчики посещений и рекламные трекеры не подключены. Движения курсора для анимации обрабатываются на устройстве и не отправляются на сервер.',
         'There are no traffic counters or advertising trackers. Cursor movement for animations is processed on your device and is not sent to the server.');
  sections.push([tr('Аналитика сайта','Site analytics'),status+' '+tr('Согласие на обработку заявки не включает согласие на аналитику.',
    'Consent to process an enquiry does not include analytics consent.')]);
  const main = `<main id="main" tabindex="-1" class="container services-main policy-page"${cookies ? '' : ' data-terms="' + privacyTerms + '"'}>
    <h1>${title}</h1><p>${lead}</p>
    ${sections.map(([heading, text]) => `<section><h2>${heading}</h2><p>${text}</p></section>`).join('')}
    <div class="studio-links">
      <a href="/${lang}/${cookies ? 'privacy' : 'cookies'}/">${cookies ? privacyTitle[lang] : cookiesTitle[lang]} →</a>
      <a href="/${lang}/contact/">${tr('Контакты', 'Contact')} →</a>
    </div>
  </main>`;
  return html.replaceAll('STUDIO_TITLE', title + ' | ' + studio.name)
    .replaceAll('STUDIO_LEAD', lead).replace('<main></main>', () => main);
}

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
      <div class="inquiry-policies">
        <a href="/${lang}/privacy/" target="_blank" rel="noreferrer">${privacyTitle[lang]} ↗</a>
        <a href="/${lang}/cookies/" target="_blank" rel="noreferrer">${cookiesTitle[lang]} ↗</a>
      </div>
    </div>
    <div id="brief-form" data-mode="${short?'short':'full'}"></div>
  </main>`;
  const seoTitle = short ? (ru ? 'Контакты студии разработки' : 'Contact our development team')
    : (ru ? 'Бриф на разработку сайта или приложения' : 'Website and app development brief');
  const description = short
    ? (ru ? 'Обсудите разработку сайта, приложения или API с QUSAD.prod. Оставьте короткую заявку, напишите в Telegram или на электронную почту.'
      : 'Discuss a website, mobile app or API with QUSAD.prod. Send a short enquiry or reach us directly by email or Telegram.')
    : (ru ? 'Опишите задачу, платформы, бюджет и сроки. Подготовьте бриф для оценки стоимости разработки сайта, мобильного приложения или бизнес-системы.'
      : 'Outline your goals, platforms, budget and timeline so QUSAD.prod can estimate the work for your website, mobile app or business system.');
  return html.replaceAll('STUDIO_TITLE',seoTitle+' | QUSAD.prod Studio').replaceAll('STUDIO_LEAD',description)
    .replace('<main></main>',()=>main);
}
