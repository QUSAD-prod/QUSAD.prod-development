import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { Projects } from './components/Projects';

export function mountCatalog(root:HTMLElement) {
  createRoot(root).render(
    <StrictMode>
      <App><Projects /></App>
    </StrictMode>,
  );
}
