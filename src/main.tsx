import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { applyTextSize, savedTextSize } from './lib/textSize';
import { initTheme } from './lib/theme';
import './styles.css';

initTheme();
applyTextSize(savedTextSize());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
