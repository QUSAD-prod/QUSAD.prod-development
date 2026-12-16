import { useLayoutEffect, type ReactNode } from 'react';
import { LanguageProvider } from './context/LanguageProvider';
import { ThemeProvider } from './context/ThemeProvider';
import { useReveals } from './hooks/useReveals';
import { useDepthScenes } from './hooks/useDepthScenes';
import { Footer } from './components/Footer';
import { Header } from './components/Header';

export default function App({ children, scrollStory = false, footerControls }: {
  children: ReactNode;
  scrollStory?: boolean;
  footerControls?: ReactNode;
}) {
  // При переходе между страницами браузер может искать якорь до монтирования React.
  useLayoutEffect(() => {
    const id = window.location.hash.slice(1);
    if (id && !window.scrollY) {
      document.getElementById(id)?.scrollIntoView({ behavior: 'instant' });
    }
  }, []);

  useReveals();
  useDepthScenes(scrollStory);

  return (
    <ThemeProvider>
      <LanguageProvider>
        <Header />
        <main id="main" tabIndex={-1} data-scroll-story={scrollStory ? "" : undefined}>
          {children}
        </main>
        <Footer extraControls={footerControls} />
      </LanguageProvider>
    </ThemeProvider>
  );
}
