import { StrictMode } from 'react';
import { revealCases } from './utils/serviceMotion';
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

if ('IntersectionObserver' in window) {
  const cases = document.querySelector('.service-cases, .studio-chapter#team');
  if (cases) revealCases(cases);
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
