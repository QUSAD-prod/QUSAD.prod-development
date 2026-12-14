import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Portfolio } from './Portfolio';
import './styles/parallax.scss';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Portfolio />
  </StrictMode>,
);
