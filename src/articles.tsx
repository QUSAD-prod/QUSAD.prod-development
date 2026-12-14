import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { Articles } from './components/Articles';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App>
      <Articles />
    </App>
  </StrictMode>,
);
