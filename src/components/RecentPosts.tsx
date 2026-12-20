import { useLanguage, useT } from '../context/language';
import { Section } from './Section';
import { ARTICLES_URL } from './navigation';

// Read the localized static links once, before React replaces the opening markup.
const posts=Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-post-links] a'),link=>({
  title:link.textContent, href:link.getAttribute('href')!, date:link.dataset.date,
}));

export function RecentPosts({personal=false}:{personal?:boolean}) {
  const {language}=useLanguage();
  const t=useT();
  if(!posts.length)return null;
  const ru=language==='ru';
  const heading=personal?(ru?'Публикации Дмитрия':'Posts by Dmitry'):t('home.blog');
  return <Section id="articles" title={heading}>
    {posts.map(post=><a key={post.href} className="studio-row post-teaser" href={post.href}>
      <small><time dateTime={post.date}>{post.date}</time></small>
      <span>{post.title}</span><span aria-hidden="true">↗</span>
    </a>)}
    <div className="studio-links"><a href={ARTICLES_URL}>{t('home.allPosts')} ↗</a></div>
  </Section>;
}
