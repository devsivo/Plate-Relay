import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';

function StartupScreenDismissal() {
  useEffect(() => {
    const splash = document.getElementById('pr-startup-screen');
    if (!splash) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fadeTimer = window.setTimeout(() => {
      splash.classList.add('is-hidden');
      const removeTimer = window.setTimeout(() => splash.remove(), reducedMotion ? 0 : 440);
      return () => window.clearTimeout(removeTimer);
    }, reducedMotion ? 0 : 240);

    return () => window.clearTimeout(fadeTimer);
  }, []);

  return null;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <>
      <App />
      <StartupScreenDismissal />
    </>
  </StrictMode>
);
