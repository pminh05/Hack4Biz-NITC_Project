import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { LANG } from './copy/index.ts';

document.documentElement.lang = LANG;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
