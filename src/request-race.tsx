import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { RequestRace } from './components/RequestRace';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App>
      <RequestRace />
    </App>
  </StrictMode>,
);
