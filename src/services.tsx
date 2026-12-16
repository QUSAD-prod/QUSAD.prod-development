import { StrictMode } from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { ThemeProvider } from './context/ThemeProvider';
import { LanguageProvider } from './context/LanguageProvider';

const shell = document.getElementById('service-shell');
const footer = document.getElementById('service-footer');

// Keep the page content in the server HTML. Only the shared controls mount.
if (shell && footer) {
  footer.querySelector('footer')?.remove();
  createRoot(shell).render(
    <StrictMode>
      <ThemeProvider>
        <LanguageProvider>
          <Header />
          {createPortal(<Footer />, footer)}
        </LanguageProvider>
      </ThemeProvider>
    </StrictMode>,
  );
}

// The article and project shells share this entry. Load motion only near service examples.
if (document.documentElement.dataset.page === 'services' && 'IntersectionObserver' in window) {
  const cases = document.querySelector('.service-cases');
  if (cases) {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      if (document.documentElement.dataset.motion === 'reduce' ||
          entry.boundingClientRect.top < window.innerHeight * .65) return;
      void import('./utils/serviceMotion').then(({ revealCases }) => revealCases(cases)).catch(() => {
        // All links and artwork are visible by default if the optional chunk is unavailable.
      });
    }, { rootMargin: '220px' });
    observer.observe(cases);
  }
}

const searchPage = document.querySelector<HTMLElement>('#search-results')?.closest<HTMLElement>('.search-page');
if (searchPage) void import('./utils/siteSearch').then(({setupSearch})=>setupSearch(searchPage));

const form = document.getElementById('brief-form');
if (form) void import('./components/Brief').then(({Brief})=>{
  createRoot(form).render(<Brief short={form.dataset.mode==='short'} />);
});

const currency=document.querySelector<HTMLSelectElement>('[data-currency]');
if(currency) {
  const update=()=>{
    document.querySelectorAll<HTMLElement>('[data-amount]').forEach(node=>{
      node.hidden=node.dataset.amount!==currency.value;
    });
  };
  try {
    const saved=localStorage.getItem('brief-currency');
    if(saved && [...currency.options].some(option=>option.value===saved)) currency.value=saved;
  } catch { /* use language default */ }
  update();
  currency.onchange=()=>{
    update();
    try { localStorage.setItem('brief-currency',currency.value); } catch { /* session only */ }
  };
}
